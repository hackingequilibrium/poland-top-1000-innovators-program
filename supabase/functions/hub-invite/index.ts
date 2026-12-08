import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { z } from 'npm:zod@3'

const BodySchema = z.object({
  membershipIds: z.array(z.string().uuid()).min(1).max(200),
  redirectTo: z.string().url().max(500),
  customMessage: z.string().max(1500).optional().default(''),
})

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  try {
    const parsed = BodySchema.safeParse(await req.json())
    if (!parsed.success) return json({ error: 'Invalid invitation request' }, 400)
    const redirect = new URL(parsed.data.redirectTo)
    const requestOrigin = req.headers.get('Origin')
    if (redirect.pathname !== '/hub' || !['https:', 'http:'].includes(redirect.protocol) || (requestOrigin && redirect.origin !== requestOrigin)) return json({ error: 'Invalid return address' }, 400)

    const admin = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '')
    const token = req.headers.get('Authorization')?.replace(/^Bearer /, '')
    if (!token) return json({ error: 'Unauthorized' }, 401)
    const { data: { user }, error: userError } = await admin.auth.getUser(token)
    if (userError || !user) return json({ error: 'Unauthorized' }, 401)
    const { data: role } = await admin.from('user_roles').select('role').eq('user_id', user.id).eq('role', 'admin').maybeSingle()
    if (!role) return json({ error: 'Admin access required' }, 403)

    const hourAgo = new Date(Date.now() - 3600000).toISOString()
    const { count } = await admin.from('hub_invitations').select('id', { count: 'exact', head: true }).eq('invited_by', user.id).gte('created_at', hourAgo)
    if ((count ?? 0) + parsed.data.membershipIds.length > 500) return json({ error: 'Invitation limit reached. Please try again later.' }, 429)

    const { data: memberships, error: loadError } = await admin.from('hub_memberships').select('id, invitation_status, account_status, person:hub_people(id,email,first_name,user_id)').in('id', parsed.data.membershipIds)
    if (loadError) return json({ error: 'Could not load participants' }, 500)
    let sent = 0
    let failed = 0

    for (const membership of memberships ?? []) {
      const person = Array.isArray(membership.person) ? membership.person[0] : membership.person
      if (!person?.email || membership.account_status === 'deactivated') { failed += 1; continue }
      const email = String(person.email).toLowerCase()
      let linkData: any = null
      let linkError: any = null
      const inviteType = person.user_id ? 'magiclink' : 'invite'
      const firstAttempt = await admin.auth.admin.generateLink({ type: inviteType, email, options: { redirectTo: parsed.data.redirectTo } })
      linkData = firstAttempt.data
      linkError = firstAttempt.error
      if (linkError && inviteType === 'invite') {
        const retry = await admin.auth.admin.generateLink({ type: 'magiclink', email, options: { redirectTo: parsed.data.redirectTo } })
        linkData = retry.data
        linkError = retry.error
      }
      const actionLink = linkData?.properties?.action_link
      if (linkError || !actionLink) {
        failed += 1
        await admin.from('hub_memberships').update({ invitation_status: 'failed' }).eq('id', membership.id)
        await admin.from('hub_invitations').insert({ membership_id: membership.id, email, status: 'failed', error_message: 'Could not create a secure sign-in link', invited_by: user.id })
        continue
      }
      if (linkData?.user?.id && !person.user_id) await admin.from('hub_people').update({ user_id: linkData.user.id }).eq('id', person.id)
      const { data: emailResult, error: emailError } = await admin.functions.invoke('send-transactional-email', {
        body: {
          templateName: 'hub-invitation', recipientEmail: email,
          idempotencyKey: `hub-invitation-${membership.id}-${Date.now()}`,
          templateData: { firstName: person.first_name || '', actionLink, customMessage: parsed.data.customMessage },
        },
      })
      const deliveryFailed = Boolean(emailError) || emailResult?.success === false
      await admin.from('hub_invitations').insert({ membership_id: membership.id, email, status: deliveryFailed ? 'failed' : 'sent', error_message: deliveryFailed ? 'Email delivery could not be queued' : null, invited_by: user.id })
      await admin.from('hub_memberships').update({ invitation_status: deliveryFailed ? 'failed' : 'sent', invited_at: new Date().toISOString() }).eq('id', membership.id)
      if (deliveryFailed) failed += 1
      else sent += 1
    }
    return json({ success: true, sent, failed })
  } catch {
    return json({ error: 'Invitations could not be processed' }, 500)
  }
})
