import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { z } from 'npm:zod@3'

// Emails both people of an agreed meeting, once per match. Called by either of the two after the match is recorded.
const BodySchema = z.object({ personId: z.string().uuid() })
const SITE = 'https://top1000.polsv.org'

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

type Person = { id: string; email: string | null; first_name: string; last_name: string; title: string; affiliation: string }
const fullName = (p: Person) => `${p.first_name} ${p.last_name}`.trim()
const titleLine = (p: Person) => [p.title, p.affiliation].map((v) => (v ?? '').trim()).filter(Boolean).join(', ')
// Same rule as nameSlug in src/lib/hubContacts.ts; the id suffix form always resolves.
const profileUrl = (p: Person) => {
  const base = fullName(p).replace(/ł/g, 'l').replace(/Ł/g, 'L').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'participant'
  return `${SITE}/hub/people/${base}-${p.id.slice(0, 4)}`
}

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

    const { data: me } = await admin.from('hub_people').select('id').eq('user_id', user.id).maybeSingle()
    if (!me || me.id === parsed.data.personId) return json({ error: 'Not available' }, 403)
    const other = parsed.data.personId

    // Only a recorded match between the caller and that person sends anything.
    const { data: match } = await admin.from('hub_meet_requests').select('id, event_id, from_person_id, to_person_id')
      .eq('status', 'matched')
      .or(`and(from_person_id.eq.${me.id},to_person_id.eq.${other}),and(from_person_id.eq.${other},to_person_id.eq.${me.id})`)
      .maybeSingle()
    if (!match) return json({ error: 'No agreed meeting found' }, 404)

    // Claim first so a retry or both people calling can never email twice.
    const { data: claimed } = await admin.from('hub_meet_requests').update({ match_emailed_at: new Date().toISOString() })
      .eq('id', match.id).eq('status', 'matched').is('match_emailed_at', null).select('id')
    if (!claimed?.length) return json({ success: true, sent: 0, alreadySent: true })

    const { data: memberships } = await admin.from('hub_memberships')
      .select('account_status, person:hub_people(id,email,first_name,last_name,title,affiliation)')
      .eq('event_id', match.event_id).in('person_id', [match.from_person_id, match.to_person_id])
    const people = (memberships ?? []).flatMap((m: any) => {
      const person: Person | null = Array.isArray(m.person) ? m.person[0] : m.person
      return person && m.account_status !== 'deactivated' ? [person] : []
    })
    if (people.length !== 2) return json({ success: true, sent: 0 })

    let sent = 0
    for (const person of people) {
      const partner = people.find((p) => p.id !== person.id)!
      if (!person.email) continue
      const { data: result, error } = await admin.functions.invoke('send-transactional-email', {
        body: {
          templateName: 'hub-meet-match', recipientEmail: String(person.email).toLowerCase(),
          idempotencyKey: `hub-meet-match-${match.id}-${person.id}`,
          templateData: { firstName: person.first_name || '', otherName: fullName(partner), otherLine: titleLine(partner), profileUrl: profileUrl(partner) },
        },
      })
      if (!error && result?.success !== false) sent += 1
    }
    if (sent === 0) await admin.from('hub_meet_requests').update({ match_emailed_at: null }).eq('id', match.id)
    return json({ success: true, sent })
  } catch {
    return json({ error: 'Match emails could not be processed' }, 500)
  }
})
