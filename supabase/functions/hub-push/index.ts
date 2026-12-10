import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { z } from 'npm:zod@3'
import webpush from 'npm:web-push@3.6.7'
import { createECDH, createHash } from 'node:crypto'
import { Buffer } from 'node:buffer'

// Lock-screen notifications for the Hub: hands out the public key, and sends an organizer's update,
// a meeting request, an agreed meeting or a test. Each update and each meeting step is claimed first, so it is sent once.
const BodySchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('key') }),
  z.object({ action: z.literal('test') }),
  z.object({ action: z.literal('announcement'), announcementId: z.string().uuid() }),
  z.object({ action: z.literal('meet'), personId: z.string().uuid() }),
])
const SITE = 'https://top1000.polsv.org'
const CONTACT = 'mailto:info@polsv.org'

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

// The key pair is derived from one stored secret, so the public half never has to be saved anywhere.
function keyPair() {
  const seed = Deno.env.get('HUB_PUSH_VAPID_SEED')
  if (!seed) throw new Error('Push is not configured')
  const privateKey = createHash('sha256').update(`top1000-hub-push:${seed}`).digest()
  const curve = createECDH('prime256v1')
  curve.setPrivateKey(privateKey)
  return { publicKey: Buffer.from(curve.getPublicKey()).toString('base64url'), privateKey: Buffer.from(privateKey).toString('base64url') }
}

type Device = { id: string; endpoint: string; p256dh: string; auth: string }
type Notice = { title: string; body: string; url: string; tag: string }
type Person = { id: string; first_name: string; last_name: string; title: string; affiliation: string }

const fullName = (p: Person) => `${p.first_name} ${p.last_name}`.trim()
const titleLine = (p: Person) => [p.title, p.affiliation].map((v) => (v ?? '').trim()).filter(Boolean).join(', ')
// Same rule as nameSlug in src/lib/hubContacts.ts; the id suffix form always resolves.
const profilePath = (p: Person) => {
  const base = fullName(p).replace(/ł/g, 'l').replace(/Ł/g, 'L').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'participant'
  return `/hub/people/${base}-${p.id.slice(0, 4)}`
}
const short = (text: string, max: number) => { const clean = text.replace(/\*\*/g, '').replace(/\s+/g, ' ').trim(); return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean }

// deno-lint-ignore no-explicit-any
async function deliver(admin: any, devices: Device[], notice: Notice) {
  const keys = keyPair()
  webpush.setVapidDetails(CONTACT, keys.publicKey, keys.privateKey)
  const delivered: string[] = []; const gone: string[] = []; let failed = 0
  for (let i = 0; i < devices.length; i += 25) {
    await Promise.all(devices.slice(i, i + 25).map(async (device) => {
      try {
        await webpush.sendNotification({ endpoint: device.endpoint, keys: { p256dh: device.p256dh, auth: device.auth } }, JSON.stringify(notice), { TTL: 6 * 3600, urgency: 'high' })
        delivered.push(device.id)
      } catch (caught) {
        const status = (caught as { statusCode?: number })?.statusCode
        // The browser dropped this subscription (notifications switched off or the app removed).
        if (status === 404 || status === 410) gone.push(device.id); else failed += 1
      }
    }))
  }
  if (gone.length) await admin.from('hub_push_subscriptions').delete().in('id', gone)
  if (delivered.length) await admin.from('hub_push_subscriptions').update({ last_sent_at: new Date().toISOString() }).in('id', delivered)
  return { sent: delivered.length, removed: gone.length, failed }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  try {
    const parsed = BodySchema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) return json({ error: 'Invalid request' }, 400)
    const body = parsed.data
    if (body.action === 'key') return json({ publicKey: keyPair().publicKey })

    const admin = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '')
    const token = req.headers.get('Authorization')?.replace(/^Bearer /, '')
    if (!token) return json({ error: 'Unauthorized' }, 401)
    const { data: { user }, error: userError } = await admin.auth.getUser(token)
    if (userError || !user) return json({ error: 'Unauthorized' }, 401)
    const devicesOf = async (personId: string, eventId?: string): Promise<Device[]> => {
      let query = admin.from('hub_push_subscriptions').select('id, endpoint, p256dh, auth').eq('person_id', personId)
      if (eventId) query = query.eq('event_id', eventId)
      return ((await query).data ?? []) as Device[]
    }

    if (body.action === 'announcement') {
      const { data: role } = await admin.from('user_roles').select('role').eq('user_id', user.id).eq('role', 'admin').maybeSingle()
      if (!role) return json({ error: 'Admin access required' }, 403)
      const { data: update } = await admin.from('hub_announcements').select('id, title, message, is_draft, archived_at, publish_at, expires_at, pushed_at').eq('id', body.announcementId).maybeSingle()
      if (!update) return json({ error: 'Update not found' }, 404)
      if (update.is_draft || update.archived_at || new Date(update.publish_at).getTime() > Date.now() + 60_000 || (update.expires_at && new Date(update.expires_at).getTime() <= Date.now())) {
        return json({ error: 'Only an update that is published now can be sent as a notification' }, 400)
      }
      const { data: claimed } = await admin.from('hub_announcements').update({ pushed_at: new Date().toISOString() }).eq('id', update.id).is('pushed_at', null).select('id')
      if (!claimed?.length) return json({ success: true, sent: 0, alreadySent: true })
      const { data: devices, error: targetError } = await admin.rpc('hub_push_targets', { p_announcement_id: update.id })
      const result = targetError ? { sent: 0, removed: 0, failed: 0 } : await deliver(admin, (devices ?? []) as Device[], { title: short(update.title, 90), body: short(update.message, 180), url: '/hub/updates', tag: `update-${update.id}` })
      // Nothing reached anyone: release the claim so it can be sent once people have notifications on.
      if (result.sent === 0) await admin.from('hub_announcements').update({ pushed_at: null }).eq('id', update.id)
      return json({ success: !targetError, ...result })
    }

    const { data: me } = await admin.from('hub_people').select('id, first_name, last_name, title, affiliation').eq('user_id', user.id).maybeSingle()
    if (!me) return json({ error: 'Not available' }, 403)

    if (body.action === 'test') {
      const result = await deliver(admin, await devicesOf(me.id), { title: 'Notifications are on', body: 'Important Hub updates and meeting requests will appear like this.', url: '/hub', tag: 'hub-test' })
      return json({ success: result.sent > 0, ...result })
    }

    // Meeting step: tells the other person, never the one who just acted. "Not now" sends nothing.
    if (me.id === body.personId) return json({ error: 'Not available' }, 403)
    const other = body.personId
    const { data: request } = await admin.from('hub_meet_requests').select('id, event_id, status, from_person_id, to_person_id, request_pushed_at, match_pushed_at')
      .or(`and(from_person_id.eq.${me.id},to_person_id.eq.${other}),and(from_person_id.eq.${other},to_person_id.eq.${me.id})`).maybeSingle()
    if (!request) return json({ error: 'No meeting request found' }, 404)
    const step = request.status === 'matched' ? 'match_pushed_at' : request.status === 'pending' && request.from_person_id === me.id ? 'request_pushed_at' : null
    if (!step) return json({ success: true, sent: 0 })
    const { data: claimed } = await admin.from('hub_meet_requests').update({ [step]: new Date().toISOString() }).eq('id', request.id).eq('status', request.status).is(step, null).select('id')
    if (!claimed?.length) return json({ success: true, sent: 0, alreadySent: true })
    const { data: membership } = await admin.from('hub_memberships').select('account_status, deletion_requested_at').eq('event_id', request.event_id).eq('person_id', other).maybeSingle()
    if (!membership || membership.account_status !== 'activated' || membership.deletion_requested_at) return json({ success: true, sent: 0 })
    const notice: Notice = step === 'match_pushed_at'
      ? { title: 'You’re both keen to meet', body: short([fullName(me), titleLine(me)].filter(Boolean).join(' · '), 180), url: profilePath(me), tag: `meet-${request.id}` }
      : { title: `${short(fullName(me), 60)} would like to meet you`, body: short(titleLine(me) || 'Open the Hub to answer.', 180), url: '/hub/people', tag: `meet-${request.id}` }
    return json({ success: true, ...(await deliver(admin, await devicesOf(other, request.event_id), notice)) })
  } catch {
    return json({ error: 'Notifications could not be processed' }, 500)
  }
})
