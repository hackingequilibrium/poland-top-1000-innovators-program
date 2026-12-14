import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { z } from 'npm:zod@3'

// Emails a published Hub update to its audience. Admin only, once per update.
const BodySchema = z.object({ announcementId: z.string().uuid() })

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
      .select('id, title, message, link_url, link_label, is_draft, archived_at, publish_at, emailed_at')
      .eq('id', parsed.data.announcementId).maybeSingle()
    if (!announcement) return json({ error: 'Announcement not found' }, 404)
    if (announcement.is_draft || announcement.archived_at || new Date(announcement.publish_at).getTime() > Date.now()) {
      return json({ error: 'Only a published update can be emailed' }, 400)
    }

    // Claim the update first so a double click or retry can never email people twice.
    const { data: claimed } = await admin.from('hub_announcements').update({ emailed_at: new Date().toISOString() })
      .eq('id', announcement.id).is('emailed_at', null).select('id')
    if (!claimed?.length) return json({ success: true, sent: 0, failed: 0, alreadySent: true })

    const { data: targets, error: targetError } = await admin.rpc('hub_email_targets', { p_announcement_id: announcement.id })
    if (targetError) {
      await admin.from('hub_announcements').update({ emailed_at: null }).eq('id', announcement.id)
      return json({ error: 'Recipients could not be loaded' }, 500)
    }
    const people = (targets ?? []) as { person_id: string; email: string; first_name: string }[]
    let sent = 0
    let failed = 0
    for (let i = 0; i < people.length; i += 8) {
      await Promise.all(people.slice(i, i + 8).map(async (person) => {
        const { data: result, error } = await admin.functions.invoke('send-transactional-email', {
          body: {
            templateName: 'hub-update', recipientEmail: person.email,
            idempotencyKey: `hub-update-${announcement.id}-${person.person_id}`,
            templateData: { title: announcement.title, message: announcement.message, linkUrl: announcement.link_url, linkLabel: announcement.link_label },
          },
        })
        if (error || result?.success === false) failed += 1
        else sent += 1
      }))
    }
    // Nothing went out: release the claim so the organizer can try again.
    if (sent === 0) await admin.from('hub_announcements').update({ emailed_at: null }).eq('id', announcement.id)
    return json({ success: sent > 0 || failed === 0, sent, failed })
  } catch {
    return json({ error: 'Update emails could not be processed' }, 500)
  }
})
