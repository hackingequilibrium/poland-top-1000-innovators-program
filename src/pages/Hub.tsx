import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, Loader2, RefreshCw, WifiOff } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { updatesForParticipant } from "@/lib/hubUpdates";
import { buildMyAgenda, HUB_EVENT_ID, HUB_EVENT_SLUG, HUB_TIMEZONE, type HubAnnouncement, type HubAssignment, type HubMembership, type HubPerson, type HubProfile as HubProfileData, type HubWorkshopBlock, type HubWorkshopGroup } from "@/lib/hub";
import type { HubEventDates } from "@/lib/hubHome";
import { loadLocations2026, type SummitLocation2026 } from "@/lib/locations2026";
import { HubShell, type HubView } from "@/components/hub/HubShell";
import { HubLogin } from "@/components/hub/HubLogin";
import { HubOnboarding } from "@/components/hub/HubOnboarding";
import { HubHome } from "@/components/hub/HubHome";
import { HubAgenda } from "@/components/hub/HubAgenda";
import { HubPeople } from "@/components/hub/HubPeople";
import { HubUpdates } from "@/components/hub/HubUpdates";
import { HubStartups } from "@/components/hub/HubStartups";
import { HubProfile } from "@/components/hub/HubProfileHome";
import { HubLegal } from "@/components/hub/HubLegal";
import { Button } from "@/components/ui/button";
import polsvLogo from "@/assets/polsv-logo-color-dark-bg.svg.asset.json";
import { useHubUnsavedChanges } from "@/hooks/useHubUnsavedChanges";
import { hubPhotoCache } from "@/lib/hubPhotoCache";
import { incomingRequests, type MeetRow } from "@/lib/hubMeet";
import { disablePush, startPushByDefault } from "@/lib/hubPushDevice";

export default function Hub() {
  const [status, setStatus] = useState<"loading" | "login" | "ready" | "error">("loading");
  const [error, setError] = useState("");
  const [profile, setProfile] = useState<HubProfileData | null>(null);
  const [view, setView] = useState<HubView>("home");
  const [profileDirty, setProfileDirty] = useState(false);
  const [profileEditing, setProfileEditing] = useState(false);
  const confirmLeave = useHubUnsavedChanges(profileDirty);
  const [assignments, setAssignments] = useState<HubAssignment[]>([]);
  const [blocks, setBlocks] = useState<HubWorkshopBlock[]>([]);
  const [groups, setGroups] = useState<HubWorkshopGroup[]>([]);
  const [announcements, setAnnouncements] = useState<HubAnnouncement[]>([]);
  const [meet, setMeet] = useState<MeetRow[]>([]);
  const loadMeet = useCallback(async () => {
    const { data, error } = await supabase.rpc("hub_meet_overview", { p_event_slug: HUB_EVENT_SLUG });
    if (!error) setMeet(data ?? []);
  }, []);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  // Fallback only until the event record has loaded; the record is the source of truth.
  const [eventDates, setEventDates] = useState<HubEventDates>({ start_date: "2026-12-14", end_date: "2026-12-17", timezone: HUB_TIMEZONE });
  const [locations, setLocations] = useState<SummitLocation2026[]>([]);
  const [online, setOnline] = useState(navigator.onLine);
  const location = useLocation();
  const navigate = useNavigate();
  const peopleMatch = location.pathname.match(/^\/hub\/people(?:\/([^/]+))?\/?$/);
  const activeView: HubView = peopleMatch ? "people" : view;
  const profileSlug = peopleMatch?.[1] ? decodeURIComponent(peopleMatch[1]) : null;
  // Links such as /hub/agenda (used in updates and emails) open the matching screen.
  const linkedView = location.pathname.match(/^\/hub\/(agenda|startups|updates|profile)\/?$/)?.[1] as HubView | undefined;
  useEffect(() => {
    if (!linkedView) return;
    setView(linkedView);
    navigate("/hub", { replace: true });
  }, [linkedView, navigate]);
  // /hub/privacy and /hub/terms are readable without signing in, so sign-in and request screens can link to them.
  const legalDoc = location.pathname.match(/^\/hub\/(privacy|terms)\/?$/)?.[1] as "privacy" | "terms" | undefined;
  const changeView = (next: HubView, editProfile = false) => {
    if (next === activeView && !(next === "profile" && editProfile !== profileEditing)) return;
    if (!confirmLeave()) return;
    setProfileDirty(false);
    setProfileEditing(next === "profile" && editProfile);
    if (next === "people") { navigate("/hub/people"); return; }
    setView(next);
    if (peopleMatch) navigate("/hub");
  };

  const load = useCallback(async (showLoading = true) => {
    if (showLoading) setStatus("loading");
    setError("");
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) { setProfile(null); setStatus("login"); return; }
      const { data: personId, error: activationError } = await supabase.rpc("hub_activate_current_user", { p_event_slug: HUB_EVENT_SLUG });
      if (activationError || !personId) throw new Error(activationError?.message || "Hub access is unavailable.");
      const [personResult, membershipResult, assignmentResult, blockResult, groupResult, announcementResult, readsResult, eventResult] = await Promise.all([
        supabase.from("hub_people").select("*").eq("id", personId).single(),
        supabase.from("hub_memberships").select("*").eq("event_id", HUB_EVENT_ID).eq("person_id", personId).single(),
        supabase.from("hub_assignments").select("*").eq("event_id", HUB_EVENT_ID),
        supabase.from("hub_workshop_blocks").select("*").eq("event_id", HUB_EVENT_ID),
        supabase.from("hub_workshop_groups").select("*"),
        supabase.from("hub_announcements").select("*").eq("event_id", HUB_EVENT_ID).eq("is_draft", false).is("archived_at", null).lte("publish_at", new Date().toISOString()).or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`).order("publish_at", { ascending: false }),
        supabase.from("hub_announcement_reads").select("announcement_id").eq("person_id", personId),
        supabase.from("hub_events").select("start_date,end_date,timezone").eq("id", HUB_EVENT_ID).maybeSingle(),
      ]);
      const firstError = personResult.error || membershipResult.error || assignmentResult.error || blockResult.error || groupResult.error || announcementResult.error || readsResult.error;
      if (firstError) throw firstError;
      if (!personResult.data || !membershipResult.data) throw new Error("Your Hub profile could not be loaded.");
      if (membershipResult.data.account_status === "deactivated") throw new Error("This Hub account has been deactivated. Contact the summit team.");
      setProfile({ person: personResult.data as HubPerson, membership: membershipResult.data as HubMembership });
      // Organizers can read every assignment; their own agenda shows only theirs.
      setAssignments(((assignmentResult.data ?? []) as HubAssignment[]).filter((assignment) => assignment.person_id === personId));
      setBlocks((blockResult.data ?? []) as HubWorkshopBlock[]);
      setGroups((groupResult.data ?? []) as HubWorkshopGroup[]);
      // Organizers can read every update; their own Hub still shows only what is addressed to them.
      setAnnouncements(updatesForParticipant((announcementResult.data ?? []) as HubAnnouncement[], {
        personId, roles: membershipResult.data.roles, accessDays: membershipResult.data.access_days, workshopGroup: membershipResult.data.workshop_group,
        groupIds: (assignmentResult.data ?? []).filter((assignment) => assignment.person_id === personId).map((assignment) => assignment.group_id),
      }));
      setReadIds(new Set((readsResult.data ?? []).map((row) => row.announcement_id)));
      if (eventResult.data) setEventDates(eventResult.data);
      setStatus("ready");
      void loadMeet();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The Hub could not be loaded. Please try again.");
      setStatus("error");
    }
    try { setLocations(await loadLocations2026()); } catch { /* Venue fallbacks are supplied by the shared agenda. */ }
  }, [loadMeet]);

  useEffect(() => {
    void load();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") { hubPhotoCache.clear(); setProfile(null); setStatus("login"); }
      if (event === "SIGNED_IN") window.setTimeout(() => void load(), 0);
    });
    return () => subscription.unsubscribe();
  }, [load]);

  useEffect(() => {
    const becameOnline = () => { setOnline(true); void load(false); };
    const becameOffline = () => setOnline(false);
    window.addEventListener("online", becameOnline);
    window.addEventListener("offline", becameOffline);
    return () => { window.removeEventListener("online", becameOnline); window.removeEventListener("offline", becameOffline); };
  }, [load]);

  // Home-screen details belong to the Hub only, so adding the public site to a phone is unchanged.
  useEffect(() => {
    const added = [["manifest", "/hub.webmanifest"], ["apple-touch-icon", "/hub-icon-180.png"]].map(([rel, href]) => {
      const link = document.createElement("link");
      link.rel = rel; link.href = href;
      document.head.appendChild(link);
      return link;
    });
    return () => added.forEach((link) => link.remove());
  }, []);
  // Notifications are on by default once someone is inside the Hub; Profile re-reads the switch when this changes.
  const [pushVersion, setPushVersion] = useState(0);
  const insideHub = status === "ready" && Boolean(profile?.membership.terms_accepted_at);
  useEffect(() => {
    if (!insideHub) return;
    let cancelled = false;
    let stop = () => {};
    void startPushByDefault(() => setPushVersion((version) => version + 1)).then((cleanup) => { if (cancelled) cleanup(); else stop = cleanup; }).catch(() => undefined);
    return () => { cancelled = true; stop(); };
  }, [insideHub]);
  // A tapped notification asks the open Hub to show its screen.
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const onMessage = (event: MessageEvent) => {
      const path = event.data?.type === "hub-push-open" ? event.data.path : null;
      if (typeof path === "string" && path.startsWith("/hub")) navigate(path);
    };
    navigator.serviceWorker.addEventListener("message", onMessage);
    return () => navigator.serviceWorker.removeEventListener("message", onMessage);
  }, [navigate]);

  const myItems = useMemo(() => profile ? buildMyAgenda(profile, assignments, groups, blocks) : [], [profile, assignments, groups, blocks]);
  const unread = announcements.filter((announcement) => !readIds.has(announcement.id)).length;
  const signOut = async () => { if (!confirmLeave()) return; await disablePush(false).catch(() => undefined); await supabase.auth.signOut(); setProfileDirty(false); setProfile(null); setStatus("login"); };

  if (legalDoc) return <HubLegal doc={legalDoc} onBack={() => navigate("/hub")} onOpen={(doc) => navigate(`/hub/${doc}`)} />;
  if (status === "loading") return <main className="flex min-h-screen items-center justify-center bg-hub text-hub-foreground"><div className="text-center" role="status"><img src={polsvLogo.url} alt="PolSV" className="mx-auto h-20 w-20" /><Loader2 className="mx-auto mt-6 h-6 w-6 animate-spin text-hub-accent" /><p className="mt-3 text-sm text-hub-muted">Preparing your Hub…</p></div></main>;
  if (status === "login") return <HubLogin />;
  if (status === "error") return <main className="flex min-h-screen items-center justify-center bg-hub px-5 text-hub-foreground"><div className="w-full max-w-md rounded-3xl border border-hub-border bg-hub-surface p-8 text-center"><AlertCircle className="mx-auto h-8 w-8 text-hub-accent" /><h1 className="mt-5 font-display text-2xl font-semibold">Hub access unavailable</h1><p className="mt-3 text-sm leading-relaxed text-hub-muted">{error}</p><div className="mt-6 flex flex-col gap-3"><Button onClick={() => void load()} className="bg-hub-accent text-hub-foreground hover:bg-hub-accent-deep"><RefreshCw className="mr-2 h-4 w-4" /> Try again</Button><Button variant="outline" onClick={() => void signOut()} className="border-hub-border bg-transparent text-hub-foreground hover:bg-hub-raised hover:text-hub-foreground">Sign out</Button><Link to="/contact" className="mt-2 text-sm text-hub-muted underline underline-offset-4">Contact the organizers</Link></div></div></main>;
  if (!profile) return null;
  if (!profile.membership.terms_accepted_at) return <HubOnboarding profile={profile} onComplete={() => load(false)} />;

  return (
    <>
      {!online && <div className="fixed inset-x-0 top-0 z-[70] flex items-center justify-center gap-2 bg-hub-accent-deep px-4 py-2 text-xs font-medium text-hub-foreground" role="status"><WifiOff className="h-4 w-4" /> You’re offline. Reconnect to refresh your Hub.</div>}
      <HubShell active={activeView} onChange={changeView} unread={unread} requests={incomingRequests(meet).length} name={`${profile.person.first_name} ${profile.person.last_name}`} photoUrl={profile.person.photo_url} onSignOut={() => void signOut()}>
        {activeView === "home" && <HubHome profile={profile} items={myItems} announcements={announcements} readIds={readIds} meet={meet} locations={locations} event={eventDates} onNavigate={changeView} onEditProfile={() => changeView("profile", true)} />}
        {activeView === "agenda" && <HubAgenda profile={profile} myItems={myItems} locations={locations} />}
        {activeView === "people" && <HubPeople me={profile} slug={profileSlug} meet={meet} onMeetChange={loadMeet} onClose={() => { if ((location.state as { fromList?: boolean } | null)?.fromList) navigate(-1); else navigate("/hub/people", { replace: true }); }} onCompleteProfile={() => changeView("profile", true)} onOpenPrivacy={() => changeView("profile")} />}
        {activeView === "startups" && <HubStartups personId={profile.person.id} />}
        {activeView === "updates" && <HubUpdates announcements={announcements} readIds={readIds} event={eventDates} onNavigate={changeView} onRead={(id) => setReadIds((current) => new Set([...current, id]))} />}
        {activeView === "profile" && <HubProfile profile={profile} editing={profileEditing} onEditingChange={setProfileEditing} onSaved={() => load(false)} onDirtyChange={setProfileDirty} onSignOut={() => void signOut()} pushVersion={pushVersion} />}
      </HubShell>
    </>
  );
}
