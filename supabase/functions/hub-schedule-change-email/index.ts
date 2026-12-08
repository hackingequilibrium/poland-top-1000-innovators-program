import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { z } from 'npm:zod@3'

// Emails the speakers of the session a published Schedule change is about. Admin only, once per announcement.
const BodySchema = z.object({
  announcementId: z.string().uuid(),
  personIds: z.array(z.string().uuid()).min(1).max(50),
  sessionLabel: z.string().max(300).optional().default(''),
})

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  try {
    const parsed = BodySchema.safeParse(await req.json())
    if (!parsed.success) return json({ error: 'Invalid request' }, 400)

    const admin = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '')
    const token = req.headers.get('Authorization')?.replace(/^Bearer /, '')
    if (!token) return json({ error: 'Unauthorized' }, 401)
    const { data: { user }, error: userError } = await admin.auth.getUser(token)
    if (userError || !user) return json({ error: 'Unauthorized' }, 401)
    const { data: role } = await admin.from('user_roles').select('role').eq('user_id', user.id).eq('role', 'admin').maybeSingle()
    if (!role) return json({ error: 'Admin access required' }, 403)

    const { data: announcement } = await admin.from('hub_announcements')
      .select('id, event_id, title, message, category, is_draft, archived_at, publish_at, session_key, speakers_emailed_at')
      .eq('id', parsed.data.announcementId).maybeSingle()
    if (!announcement) return json({ error: 'Announcement not found' }, 404)
    if (announcement.category !== 'schedule_change' || !announcement.session_key || announcement.is_draft || announcement.archived_at || new Date(announcement.publish_at).getTime() > Date.now() + 60_000) {
      return json({ error: 'Only a published schedule change about a session emails its speakers' }, 400)
    }

    // Claim the announcement first so a double click or retry can never email the speakers twice.
    const { data: claimed } = await admin.from('hub_announcements').update({ speakers_emailed_at: new Date().toISOString() })
      .eq('id', announcement.id).is('speakers_emailed_at', null).select('id')
    if (!claimed?.length) return json({ success: true, sent: 0, failed: 0, alreadySent: true })

    const { data: memberships } = await admin.from('hub_memberships')
      .select('account_status, person:hub_people(id,email,first_name)')
      .eq('event_id', announcement.event_id).in('person_id', parsed.data.personIds)
    let sent = 0
    let failed = 0
    for (const membership of memberships ?? []) {
      const person: any = Array.isArray(membership.person) ? membership.person[0] : membership.person
      if (!person?.email || membership.account_status === 'deactivated') continue
      const { data: result, error } = await admin.functions.invoke('send-transactional-email', {
        body: {
          templateName: 'hub-schedule-change', recipientEmail: String(person.email).toLowerCase(),
          idempotencyKey: `hub-schedule-change-${announcement.id}-${person.id}`,
          templateData: { firstName: person.first_name || '', title: announcement.title, message: String(announcement.message).replace(/\*\*([^*\n]+)\*\*/g, '$1'), sessionLabel: parsed.data.sessionLabel },
        },
      })
      if (error || result?.success === false) failed += 1
      else sent += 1
    }
    if (sent === 0) await admin.from('hub_announcements').update({ speakers_emailed_at: null }).eq('id', announcement.id)
    return json({ success: sent > 0 || failed === 0, sent, failed })
  } catch {
    return json({ error: 'Speaker emails could not be processed' }, 500)
  }
})
