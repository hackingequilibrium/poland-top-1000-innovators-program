import { useEffect, useMemo, useState } from "react";
import { Copy, Mail, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { confirmedSpeakers, type ConfirmedSpeaker } from "@/data/agenda2026";
import { speakerAffiliations } from "@/components/top1000/Sections";
import { loadLocations2026, type SummitLocation2026 } from "@/lib/locations2026";
import {
  defaultSpeakerEmailTracking,
  emailFilterCounts,
  emailFilters,
  filterSpeakersByEmail,
  loadSpeakerEmailTracking,
  saveSpeakerEmailTracking,
  type EmailFilter,
  type SpeakerEmailTracking,
} from "@/lib/speakerEmailTracking";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SpeakerEmailDialog } from "@/components/admin/SpeakerEmailDialog";
import { galaRsvpUrl, galaResponseStatus, loadGalaInvitations, type GalaInvitation } from "@/lib/galaRsvp";

export function ConfirmedSpeakers() {
  const speakers = useMemo(() => confirmedSpeakers(), []);
  const [tracking, setTracking] = useState<Record<string, SpeakerEmailTracking>>({});
  const [locations, setLocations] = useState<SummitLocation2026[]>([]);
  const [loadingTracking, setLoadingTracking] = useState(true);
  const [savingSpeaker, setSavingSpeaker] = useState<string | null>(null);
  const [selectedSpeaker, setSelectedSpeaker] = useState<ConfirmedSpeaker | null>(null);
  const [emailFilter, setEmailFilter] = useState<EmailFilter>("all");
  const [galaInvitations, setGalaInvitations] = useState<Record<string, GalaInvitation>>({});
  const [loadingGala, setLoadingGala] = useState(true);

  const refreshGala = async () => {
    setLoadingGala(true);
    try {
      const rows = await loadGalaInvitations(speakers.map((speaker) => speaker.name));
      setGalaInvitations(Object.fromEntries(rows.map((row) => [row.speaker_name, row])));
    } catch {
      toast.error("Couldn't load Gala Dinner invitations. Please refresh and try again.");
    } finally { setLoadingGala(false); }
  };

  const copyRsvpLink = async (invitation: GalaInvitation) => {
    try {
      await navigator.clipboard.writeText(galaRsvpUrl(invitation.invitation_token));
      toast.success("Personal RSVP link copied");
    } catch { toast.error("Couldn't copy the RSVP link. Please try again."); }
  };

  useEffect(() => {
    let active = true;
    loadGalaInvitations(speakers.map((speaker) => speaker.name)).then((rows) => {
      if (active) setGalaInvitations(Object.fromEntries(rows.map((row) => [row.speaker_name, row])));
    }).catch(() => { if (active) toast.error("Couldn't load Gala Dinner invitations. Please refresh and try again."); })
      .finally(() => { if (active) setLoadingGala(false); });
    return () => { active = false; };
  }, [speakers]);

  useEffect(() => {
    let active = true;
    loadSpeakerEmailTracking()
      .then((rows) => {
        if (!active) return;
        setTracking(Object.fromEntries(rows.map((row) => [row.speaker_name, row])));
      })
      .catch((error) => {
        console.error("Failed to load speaker email tracking:", error);
        toast.error("Failed to load speaker email tracking");
      })
      .finally(() => {
        if (active) setLoadingTracking(false);
      });
    loadLocations2026()
      .then((rows) => { if (active) setLocations(rows); })
      .catch((error) => {
        console.error("Failed to load venues for speaker emails:", error);
        toast.error("Using the default venue details for generated emails");
      });
    return () => { active = false; };
  }, []);

  const speakerNames = useMemo(() => speakers.map((speaker) => speaker.name), [speakers]);
  const emailCounts = useMemo(() => emailFilterCounts(speakerNames, tracking), [speakerNames, tracking]);
  const visibleSpeakers = useMemo(
    () => filterSpeakersByEmail(speakers, tracking, emailFilter),
    [speakers, tracking, emailFilter],
  );

  const moderators = useMemo(() => new Set(
    Object.values(tracking).filter((row) => row.moderator).map((row) => row.speaker_name),
  ), [tracking]);

  const updateTracking = async (speakerName: string, patch: Partial<Pick<SpeakerEmailTracking, "moderator" | "email_sent" | "gala_invitation">>) => {
    const previous = tracking[speakerName] ?? defaultSpeakerEmailTracking(speakerName);
    const next = { ...previous, ...patch };
    setTracking((current) => ({ ...current, [speakerName]: next }));
    setSavingSpeaker(speakerName);
    try {
      const saved = await saveSpeakerEmailTracking(next);
      setTracking((current) => ({ ...current, [speakerName]: saved }));
    } catch (error) {
      console.error("Failed to save speaker email tracking:", error);
      setTracking((current) => ({ ...current, [speakerName]: previous }));
      toast.error("Failed to save the checkbox. Please try again.");
    } finally {
      setSavingSpeaker(null);
    }
  };

  return (
    <>
      <Card className="bg-card">
        <CardHeader>
          <CardTitle>Confirmed Speakers 2026 ({speakers.length})</CardTitle>
          <p className="text-sm text-muted-foreground">
            Everyone named in the current agenda, sorted by surname. Checkboxes save automatically; Generate Email only opens an editable draft.
          </p>
        </CardHeader>
        <CardContent>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div className="w-full sm:w-56">
              <label className="mb-2 block text-sm text-muted-foreground" id="speaker-email-filter-label">Email status</label>
              <Select value={emailFilter} onValueChange={(value) => setEmailFilter(value as EmailFilter)}>
                <SelectTrigger aria-labelledby="speaker-email-filter-label" className="border-border bg-card"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {emailFilters.map((filter) => <SelectItem key={filter.value} value={filter.value}>{filter.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <Button type="button" variant="outline" size="sm" disabled={loadingGala} onClick={() => void refreshGala()}><RefreshCw className={loadingGala ? "animate-spin motion-reduce:animate-none" : ""} /> Refresh Gala RSVPs</Button>
            <dl aria-label="Email status summary" className="flex flex-wrap gap-x-8 gap-y-2">
              <div><dt className="text-sm text-muted-foreground">Emails sent</dt><dd className="mt-1 text-2xl font-semibold">{emailCounts.sent}</dd></div>
              <div><dt className="text-sm text-muted-foreground">Not yet sent</dt><dd className="mt-1 text-2xl font-semibold">{emailCounts.pending}</dd></div>
            </dl>
          </div>
          <ul className="divide-y divide-border">
            {visibleSpeakers.map((speaker, index) => {
              const state = tracking[speaker.name] ?? defaultSpeakerEmailTracking(speaker.name);
              const saving = savingSpeaker === speaker.name;
              const invitation = galaInvitations[speaker.name];
              return (
                <li key={speaker.name} className="grid gap-4 py-4 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-center">
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground">{speaker.name}</p>
                    <ul className="mt-1 space-y-0.5 text-sm text-muted-foreground">
                      {speaker.sessions.map((session) => (
                        <li key={`${session.dayId}-${session.time}-${session.title}`} className="pl-4 -indent-4">• {session.day} · {session.time} — {session.title}</li>
                      ))}
                    </ul>
                    <p className="mt-3 text-sm"><span className="text-muted-foreground">Gala RSVP: </span><span className="font-medium">{loadingGala ? "Loading…" : invitation ? galaResponseStatus(invitation) : "Unavailable"}</span></p>
                    {invitation?.dietary_requirements && <p className="mt-1 break-words text-sm text-muted-foreground">Dietary requirements or food allergies: {invitation.dietary_requirements}</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-3 xl:justify-end">
                    <div className="flex items-center gap-2">
                      <Checkbox id={`speaker-moderator-${index}`} checked={state.moderator} disabled={loadingTracking || saving} onCheckedChange={(checked) => void updateTracking(speaker.name, { moderator: checked === true })} />
                      <Label htmlFor={`speaker-moderator-${index}`}>Moderator</Label>
                    </div>
                    <div className="flex items-center gap-2">
                      <Checkbox id={`speaker-email-sent-${index}`} checked={state.email_sent} disabled={loadingTracking || saving} onCheckedChange={(checked) => void updateTracking(speaker.name, { email_sent: checked === true })} />
                      <Label htmlFor={`speaker-email-sent-${index}`}>Email Sent</Label>
                    </div>
                    <div className="flex items-center gap-2">
                      <Checkbox id={`speaker-gala-${index}`} checked={state.gala_invitation} disabled={loadingTracking || saving} onCheckedChange={(checked) => void updateTracking(speaker.name, { gala_invitation: checked === true })} />
                      <Label htmlFor={`speaker-gala-${index}`}>Gala Dinner</Label>
                    </div>
                    <Button type="button" size="sm" variant="outline" disabled={!invitation} aria-label={`Copy RSVP link for ${speaker.name}`} onClick={() => { if (invitation) void copyRsvpLink(invitation); }}><Copy aria-hidden="true" /> Copy RSVP link</Button>
                    <Button type="button" size="sm" variant="outline" disabled={!invitation} aria-label={`Generate email for ${speaker.name}`} onClick={() => setSelectedSpeaker(speaker)}>
                      <Mail aria-hidden="true" /> Generate Email
                    </Button>
                    {saving && <span className="text-xs text-muted-foreground" role="status">Saving…</span>}
                  </div>
                </li>
              );
            })}
          </ul>
          {visibleSpeakers.length === 0 && (
            <p className="py-12 text-center text-muted-foreground">
              {emailFilter === "pending"
                ? "Everyone has received an email."
                : emailFilter === "sent"
                  ? "No emails have been sent yet."
                  : "No speakers to show."}
            </p>
          )}
        </CardContent>
      </Card>
      {selectedSpeaker && galaInvitations[selectedSpeaker.name] && (
        <SpeakerEmailDialog
          speaker={selectedSpeaker}
          affiliations={speakerAffiliations}
          locations={locations}
          moderators={moderators}
          tracking={tracking[selectedSpeaker.name] ?? defaultSpeakerEmailTracking(selectedSpeaker.name)}
          galaRsvpUrl={galaRsvpUrl(galaInvitations[selectedSpeaker.name].invitation_token)}
          saving={savingSpeaker === selectedSpeaker.name}
          onGalaChange={(checked) => void updateTracking(selectedSpeaker.name, { gala_invitation: checked })}
          onClose={() => setSelectedSpeaker(null)}
        />
      )}
    </>
  );
}
