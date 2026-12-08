import { useState } from "react";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { HUB_EVENT_SLUG, onboardingPrivacy, type HubProfile } from "@/lib/hub";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import polsvLogo from "@/assets/polsv-logo-color-dark-bg.svg.asset.json";

export function HubOnboarding({ profile, onComplete }: { profile: HubProfile; onComplete: () => Promise<void> }) {
  const [firstName, setFirstName] = useState(profile.person.first_name);
  const [lastName, setLastName] = useState(profile.person.last_name);
  const [acknowledged, setAcknowledged] = useState(false);
  const [defaults] = useState(() => onboardingPrivacy(profile.membership));
  const [directory, setDirectory] = useState(defaults.directory);
  const [shareEmail, setShareEmail] = useState(defaults.shareEmail);
  const [sharePhone, setSharePhone] = useState(defaults.sharePhone);
  const [saving, setSaving] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!firstName.trim() || !lastName.trim()) { toast.error("Enter your first and last name."); return; }
    if (!acknowledged) { toast.error("Please acknowledge the privacy and participation notice."); return; }
    setSaving(true);
    const { error } = await supabase.rpc("hub_complete_onboarding", {
      p_event_slug: HUB_EVENT_SLUG,
      p_first_name: firstName,
      p_last_name: lastName,
      p_directory_visible: directory,
      p_share_email: shareEmail,
      p_share_phone: sharePhone,
    });
    if (error) { toast.error(error.message); setSaving(false); return; }
    await onComplete();
    toast.success("Your Hub is ready.");
  };

  return (
    <main className="min-h-screen bg-hub px-5 py-8 text-hub-foreground sm:px-8" style={{ backgroundImage: "var(--gradient-hub)" }}>
      <div className="mx-auto max-w-2xl">
        <img src={polsvLogo.url} alt="PolSV" className="h-16 w-16 object-contain" />
        <p className="mt-10 text-xs font-semibold uppercase tracking-[0.22em] text-hub-accent">One last step</p>
        <h1 className="mt-3 font-display text-4xl font-bold tracking-tight sm:text-5xl">Make the Hub yours</h1>
        <p className="mt-4 leading-relaxed text-hub-muted">Review your details and choose what other participants can see. Networking is optional and never affects access to your agenda.</p>
        <form onSubmit={submit} className="mt-9 space-y-8 rounded-3xl border border-hub-border bg-hub-surface p-6 sm:p-8">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="onboard-first">First name</Label><Input id="onboard-first" value={firstName} onChange={(event) => setFirstName(event.target.value)} maxLength={100} autoComplete="given-name" className="h-12 border-hub-border bg-hub text-hub-foreground" required /></div>
            <div className="space-y-2"><Label htmlFor="onboard-last">Last name</Label><Input id="onboard-last" value={lastName} onChange={(event) => setLastName(event.target.value)} maxLength={100} autoComplete="family-name" className="h-12 border-hub-border bg-hub text-hub-foreground" required /></div>
          </div>
          <div><Label>Verified sign-in email</Label><p className="mt-2 text-sm text-hub-muted">{profile.person.email}</p></div>
          <section className="space-y-4 rounded-2xl border border-hub-border bg-hub-raised p-5" aria-labelledby="privacy-title">
            <div className="flex items-center gap-3"><ShieldCheck className="h-5 w-5 text-hub-success" /><h2 id="privacy-title" className="font-display text-lg font-semibold">Your privacy choices</h2></div>
            <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed"><Checkbox checked={directory} onCheckedChange={(checked) => setDirectory(checked === true)} className="mt-0.5 border-hub-border data-[state=checked]:bg-hub-accent data-[state=checked]:text-hub-foreground" /><span><strong>Appear in the participant directory.</strong><span className="mt-1 block text-hub-muted">Other approved participants can find your professional profile, expertise and public sessions. Uncheck to stay hidden, or change this later in Profile.</span></span></label>
            <label className="flex cursor-pointer items-start gap-3 text-sm"><Checkbox checked={shareEmail} onCheckedChange={(checked) => setShareEmail(checked === true)} className="mt-0.5 border-hub-border data-[state=checked]:bg-hub-accent data-[state=checked]:text-hub-foreground" /><span>Share my email with visible participants</span></label>
            <label className="flex cursor-pointer items-start gap-3 text-sm"><Checkbox checked={sharePhone} onCheckedChange={(checked) => setSharePhone(checked === true)} className="mt-0.5 border-hub-border data-[state=checked]:bg-hub-accent data-[state=checked]:text-hub-foreground" /><span>Share my phone number with visible participants</span></label>
          </section>
          <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-hub-muted"><Checkbox checked={acknowledged} onCheckedChange={(checked) => setAcknowledged(checked === true)} className="mt-0.5 border-hub-border data-[state=checked]:bg-hub-accent data-[state=checked]:text-hub-foreground" required /><span>I acknowledge that PolSV will use my details to provide the Hub and summit services, and I agree to follow the organizers’ participation guidelines. I can change my visibility and contact-sharing choices at any time.</span></label>
          <Button type="submit" disabled={saving} className="h-12 w-full rounded-xl bg-hub-accent text-hub-foreground hover:bg-hub-accent-deep">{saving ? "Saving your choices…" : <>Enter the Hub <ArrowRight className="ml-2 h-4 w-4" /></>}</Button>
        </form>
      </div>
    </main>
  );
}
