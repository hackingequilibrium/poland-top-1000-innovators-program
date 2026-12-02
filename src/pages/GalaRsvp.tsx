import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { checkSharedGalaLink, galaInviteFromHash, sharedGalaConfirmation, submitSharedGalaRsvp, validateSharedGalaRsvp, confirmGalaResponse, galaTokenFromHash, getGalaResponse, validateGalaResponse, type GalaResponse } from "@/lib/galaRsvp";
import { loadLocations2026, locationsByDay, type SummitLocation2026 } from "@/lib/locations2026";

function PersonalGalaRsvp({ hash }: { hash: string }) {
  const token = galaTokenFromHash(hash);
  const [invitation, setInvitation] = useState<GalaResponse | null>(null);
  const [locations, setLocations] = useState<SummitLocation2026[]>([]);
  const [attending, setAttending] = useState<boolean | null>(null);
  const [dietary, setDietary] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setInvitation(null);
    setConfirmed(false);
    if (!token) {
      setError("This invitation link is invalid. Please use the personal link from your invitation email.");
      setLoading(false);
      return;
    }
    getGalaResponse(token).then((response) => {
      if (!active) return;
      if (!response) {
        setError("This invitation link is invalid. Please use the personal link from your invitation email.");
        return;
      }
      setInvitation(response);
      setAttending(response.attending);
      setDietary(response.dietary_requirements);
    }).catch(() => {
      if (active) setError("We couldn't open your invitation. Please refresh the page and try again.");
    }).finally(() => { if (active) setLoading(false); });
    loadLocations2026().then((rows) => { if (active) setLocations(rows); }).catch(() => {});
    return () => { active = false; };
  }, [token]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validateGalaResponse(attending, dietary);
    if (validation) { setError(validation); return; }
    if (!token || attending === null) return;
    setError("");
    setSaving(true);
    try {
      setInvitation(await confirmGalaResponse(token, attending, dietary));
      setConfirmed(true);
    } catch {
      setError("Your RSVP couldn't be saved. Please try again.");
    } finally { setSaving(false); }
  };

  const venue = locationsByDay(locations)[2];
  const firstName = invitation?.speaker_name.trim().split(/\s+/)[0] ?? "";

  return (
    <div className="flex min-h-screen flex-col bg-summit font-sans text-summit-foreground">
      <header className="mx-auto w-full max-w-2xl px-6 pt-8 sm:px-10">
        <Button asChild variant="link" className="h-auto p-0"><Link to="/" aria-label="TOP 1000 Summit home"><img src="/assets/polsv-logo-color-dark-bg.svg" alt="PolSV" className="h-16 w-auto" /></Link></Button>
      </header>
      <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-10 sm:px-10 sm:py-14">
        <h1 className="mb-8 text-3xl font-semibold sm:text-4xl">Summit Gala Dinner</h1>
        {loading ? <p role="status" className="flex items-center gap-2 text-summit-muted"><Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" /> Opening your invitation…</p> : invitation ? (
          <>
            <p className="mb-5 text-lg">Dear {firstName},</p>
            <p className="mb-8 leading-relaxed text-summit-muted">We would be delighted to have you join us for the Summit Gala Dinner on {venue.event_date} at 6:45 PM at the {venue.venue.replace(", Stanford University", "")}.</p>
            {confirmed ? (
              <div className="border-t border-summit-foreground/20 pt-8" role="status">
                <h2 className="mb-3 flex items-center gap-2 text-2xl font-semibold"><Check className="h-6 w-6 text-summit-accent" /> RSVP confirmed</h2>
                <p className="text-summit-muted">{invitation.attending ? "Thank you! We look forward to seeing you at the Gala Dinner." : "Thank you for letting us know that you won't be attending."}</p>
                {invitation.dietary_requirements && <p className="mt-4 break-words text-summit-muted">Dietary requirements or food allergies: {invitation.dietary_requirements}</p>}
                <Button variant="summit" className="mt-6" onClick={() => setConfirmed(false)}>Update RSVP</Button>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-8">
                <fieldset disabled={saving} className="space-y-4">
                  <legend className="mb-4 text-lg font-medium">Will you be attending?</legend>
                  <RadioGroup value={attending === null ? "" : attending ? "yes" : "no"} onValueChange={(value) => { setAttending(value === "yes"); setError(""); }} aria-label="Will you be attending?" className="gap-5">
                    <div className="flex items-start gap-3"><RadioGroupItem id="gala-attending" value="yes" className="mt-0.5 shrink-0" /><Label htmlFor="gala-attending" className="text-base font-normal leading-snug">Yes, I will be attending.</Label></div>
                    <div className="flex items-start gap-3"><RadioGroupItem id="gala-not-attending" value="no" className="mt-0.5 shrink-0" /><Label htmlFor="gala-not-attending" className="text-base font-normal leading-snug">Unfortunately, I will not be able to attend.</Label></div>
                  </RadioGroup>
                </fieldset>
                <div className="space-y-3">
                  <Label htmlFor="gala-dietary" className="text-sm font-normal">Dietary requirements or food allergies (optional)</Label>
                  <Textarea id="gala-dietary" value={dietary} onChange={(event) => setDietary(event.target.value)} maxLength={2000} disabled={saving} rows={3} className="rounded-md border-summit-foreground/25 bg-summit-surface text-summit-foreground focus-visible:ring-summit-accent" />
                </div>
                {invitation.responded_at && <p className="text-sm text-summit-muted">Your previous RSVP is shown above. You can confirm any changes.</p>}
                {error && <p role="alert" className="text-summit-accent">{error}</p>}
                <Button type="submit" variant="summit" disabled={saving} className="h-12 w-full sm:w-auto sm:px-8">{saving && <Loader2 className="animate-spin motion-reduce:animate-none" />}{saving ? "Confirming…" : "Confirm RSVP"}</Button>
              </form>
            )}
          </>
        ) : <p role="alert" className="leading-relaxed text-summit-muted">{error}</p>}
      </main>
      <footer className="mx-auto flex w-full max-w-2xl gap-6 px-6 pb-8 sm:px-10">
        <Button asChild variant="link" className="h-auto p-0 text-summit-muted"><Link to="/agenda">Full agenda</Link></Button>
        <Button asChild variant="link" className="h-auto p-0 text-summit-muted"><Link to="/contact">Contact us</Link></Button>
      </footer>
    </div>
  );
}

export default function GalaRsvp() {
  const { hash } = useLocation();
  const invite = galaInviteFromHash(hash);
  return invite ? <SharedGalaRsvp token={invite} /> : <PersonalGalaRsvp hash={hash} />;
}

function SharedGalaRsvp({ token }: { token: string }) {
  const [valid, setValid] = useState<boolean | null>(null);
  const [locations, setLocations] = useState<SummitLocation2026[]>([]);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [attending, setAttending] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    checkSharedGalaLink(token).then((ok) => { if (active) setValid(ok); }).catch(() => { if (active) { setValid(false); } });
    loadLocations2026().then((rows) => { if (active) setLocations(rows); }).catch(() => {});
    return () => { active = false; };
  }, [token]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validateSharedGalaRsvp(fullName, email, attending);
    if (validation || attending === null) { setError(validation ?? ""); return; }
    setError(""); setSaving(true);
    try { await submitSharedGalaRsvp(token, fullName, email, attending); setDone(attending); }
    catch { setError("Your RSVP couldn't be saved. Please check your details and try again."); }
    finally { setSaving(false); }
  };

  const venue = locationsByDay(locations)[2];
  const inputClass = "h-11 rounded-md border-summit-foreground/25 bg-summit-surface text-summit-foreground input-autofill-dark focus-visible:ring-summit-accent";

  return (
    <div className="flex min-h-screen flex-col bg-summit font-sans text-summit-foreground">
      <header className="mx-auto w-full max-w-2xl px-6 pt-8 sm:px-10">
        <Button asChild variant="link" className="h-auto p-0"><Link to="/" aria-label="TOP 1000 Summit home"><img src="/assets/polsv-logo-color-dark-bg.svg" alt="PolSV" className="h-16 w-auto" /></Link></Button>
      </header>
      <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-10 sm:px-10 sm:py-14">
        <h1 className="mb-8 text-3xl font-semibold sm:text-4xl">Summit Gala Dinner</h1>
        {valid === null ? <p role="status" className="flex items-center gap-2 text-summit-muted"><Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" /> Opening your invitation…</p> : !valid ? (
          <p role="alert" className="leading-relaxed text-summit-muted">This invitation link is invalid. Please use the link from your invitation email.</p>
        ) : (
          <>
            <p className="mb-8 leading-relaxed text-summit-muted">TOP 1000 Innovators of Poland in Silicon Valley - Gala Dinner on {venue?.event_date ?? "Tuesday, December 15, 2026"} at 6:45 PM at the {(venue?.venue ?? "Stanford Faculty Club").replace(", Stanford University", "")}.</p>
            {done !== null ? (
              <div className="border-t border-summit-foreground/20 pt-8" role="status">
                <h2 className="mb-3 flex items-center gap-2 text-2xl font-semibold"><Check className="h-6 w-6 text-summit-accent" /> RSVP received</h2>
                <p className="text-summit-muted">{sharedGalaConfirmation(done)}</p>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-8" noValidate>
                <div className="space-y-5">
                  <div className="space-y-2"><Label htmlFor="shared-gala-name">Full name</Label><Input id="shared-gala-name" value={fullName} onChange={(e) => setFullName(e.target.value)} maxLength={200} autoComplete="name" required disabled={saving} className={inputClass} /></div>
                  <div className="space-y-2"><Label htmlFor="shared-gala-email">Email address</Label><Input id="shared-gala-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={255} autoComplete="email" required disabled={saving} className={inputClass} /></div>
                </div>
                <fieldset disabled={saving} className="space-y-4">
                  <legend className="mb-4 text-lg font-medium">Will you be joining us for the Gala Dinner?</legend>
                  <RadioGroup value={attending === null ? "" : attending ? "yes" : "no"} onValueChange={(v) => { setAttending(v === "yes"); setError(""); }} aria-label="Will you be joining us for the Gala Dinner?" className="gap-5">
                    <div className="flex items-start gap-3"><RadioGroupItem id="shared-gala-yes" value="yes" className="mt-0.5 shrink-0" /><Label htmlFor="shared-gala-yes" className="text-base font-normal leading-snug">Yes, I will be attending.</Label></div>
                    <div className="flex items-start gap-3"><RadioGroupItem id="shared-gala-no" value="no" className="mt-0.5 shrink-0" /><Label htmlFor="shared-gala-no" className="text-base font-normal leading-snug">Unfortunately, I will not be able to attend.</Label></div>
                  </RadioGroup>
                </fieldset>
                {error && <p role="alert" className="text-summit-accent">{error}</p>}
                <Button type="submit" variant="summit" disabled={saving} className="h-12 w-full sm:w-auto sm:px-8">{saving && <Loader2 className="animate-spin motion-reduce:animate-none" />}{saving ? "Submitting…" : "Submit RSVP"}</Button>
              </form>
            )}
          </>
        )}
      </main>
      <footer className="mx-auto flex w-full max-w-2xl gap-6 px-6 pb-8 sm:px-10">
        <Button asChild variant="link" className="h-auto p-0 text-summit-muted"><Link to="/agenda">Full agenda</Link></Button>
        <Button asChild variant="link" className="h-auto p-0 text-summit-muted"><Link to="/contact">Contact us</Link></Button>
      </footer>
    </div>
  );
}
