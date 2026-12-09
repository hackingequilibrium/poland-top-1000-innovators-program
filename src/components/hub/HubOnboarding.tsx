import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { HUB_EVENT_SLUG, onboardingPrivacy, type HubProfile } from "@/lib/hub";
import { onboardingProblem } from "@/lib/hubPrivacy";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { HubLegal, type HubLegalDoc } from "./HubLegal";

const SWITCH = "h-7 w-12 data-[state=checked]:bg-[#1E2B6E] data-[state=unchecked]:bg-hub-border [&>span]:h-6 [&>span]:w-6 [&>span]:bg-white";
const LINK = "hub-focus rounded-sm font-bold text-[#1E2B6E] underline underline-offset-4";

export function HubOnboarding({ profile, onComplete }: { profile: HubProfile; onComplete: () => Promise<void> }) {
  const [step, setStep] = useState<1 | 2>(1);
  const [firstName, setFirstName] = useState(profile.person.first_name);
  const [lastName, setLastName] = useState(profile.person.last_name);
  const [agreed, setAgreed] = useState(false);
  const [defaults] = useState(() => onboardingPrivacy(profile.membership));
  const [directory, setDirectory] = useState(defaults.directory);
  const [shareEmail, setShareEmail] = useState(defaults.shareEmail);
  const [sharePhone, setSharePhone] = useState(defaults.sharePhone);
  const [saving, setSaving] = useState(false);
  const [legal, setLegal] = useState<HubLegalDoc | null>(null);

  const next = (event: React.FormEvent) => {
    event.preventDefault();
    const problem = onboardingProblem(firstName, lastName, true);
    if (problem) { toast.error(problem); return; }
    setStep(2);
  };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const problem = onboardingProblem(firstName, lastName, agreed);
    if (problem) { toast.error(problem); return; }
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

  const rows = [
    { id: "onboard-directory", label: "Show me in People", hint: "Other participants can find your name, title, photo and goals.", checked: directory, set: setDirectory },
    { id: "onboard-email", label: "Share my email", hint: "Shown on your profile to participants.", checked: shareEmail, set: setShareEmail },
    { id: "onboard-phone", label: "Share my phone", hint: "Shown on your profile to participants.", checked: sharePhone, set: setSharePhone },
  ];
  const input = "h-12 rounded-xl border-hub-border bg-hub-surface text-base text-hub-foreground";

  if (legal) return <HubLegal doc={legal} onBack={() => setLegal(null)} onOpen={setLegal} />;
  return (
    <main className="hub-light flex min-h-[100dvh] flex-col bg-hub px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-[calc(3rem+env(safe-area-inset-top))] text-hub-foreground sm:px-8">
      {step === 1 ? (
        <form onSubmit={next} className="mx-auto flex w-full max-w-md flex-1 flex-col">
          <p className="text-sm font-bold text-hub-muted">Step 1 of 2</p>
          <h1 className="mt-2 font-display text-4xl font-extrabold">Check your details</h1>
          <p className="mt-3 text-lg text-hub-muted">This is how your name appears in the Hub.</p>
          <div className="mt-6 space-y-5 rounded-3xl border border-hub-border bg-hub-surface p-5">
            <div className="space-y-2"><Label htmlFor="onboard-first" className="font-bold">First name</Label><Input id="onboard-first" value={firstName} onChange={(event) => setFirstName(event.target.value)} maxLength={100} autoComplete="given-name" className={input} required /></div>
            <div className="space-y-2"><Label htmlFor="onboard-last" className="font-bold">Last name</Label><Input id="onboard-last" value={lastName} onChange={(event) => setLastName(event.target.value)} maxLength={100} autoComplete="family-name" className={input} required /></div>
            <div><p className="text-sm font-bold">Sign-in email</p><p className="mt-1 break-all text-hub-muted">{profile.person.email}</p></div>
          </div>
          <div className="mt-auto pt-8"><Button type="submit" className="hub-primary h-14 w-full rounded-2xl text-base font-bold">Continue</Button></div>
        </form>
      ) : (
        <form onSubmit={submit} className="mx-auto flex w-full max-w-md flex-1 flex-col">
          <p className="text-sm font-bold text-hub-muted">Step 2 of 2</p>
          <h1 className="mt-2 font-display text-4xl font-extrabold">Your privacy, your choice</h1>
          <p className="mt-3 text-lg text-hub-muted">You can change all of this later in Profile.</p>
          <div className="mt-6 divide-y divide-hub-border rounded-3xl border border-hub-border bg-hub-surface px-5">
            {rows.map((row) => <div key={row.id} className="flex items-center justify-between gap-4 py-4">
              <div><Label htmlFor={row.id} className="text-base font-bold">{row.label}</Label><p className="mt-0.5 text-sm leading-snug text-hub-muted">{row.hint}</p></div>
              <Switch id={row.id} checked={row.checked} onCheckedChange={row.set} className={SWITCH} />
            </div>)}
          </div>
          <p className="mt-5 px-1 text-sm leading-relaxed text-hub-muted">Email and phone start off. You can use the agenda and updates without being listed in People.</p>
          <div className="mt-auto pt-8">
            <div className="flex items-start gap-3 rounded-2xl border border-hub-border bg-hub-surface p-4">
              <Checkbox id="onboard-agree" checked={agreed} onCheckedChange={(checked) => setAgreed(checked === true)} className="mt-0.5 h-6 w-6 rounded-md border-hub-border data-[state=checked]:border-[#1E2B6E] data-[state=checked]:bg-[#1E2B6E] data-[state=checked]:text-white" />
              <p className="leading-relaxed"><label htmlFor="onboard-agree" className="cursor-pointer">I’ve read the </label><button type="button" onClick={() => setLegal("privacy")} className={LINK}>Hub privacy notice</button> and the <button type="button" onClick={() => setLegal("terms")} className={LINK}>terms of use</button>.</p>
            </div>
            <Button type="submit" disabled={saving} className="hub-primary mt-4 h-14 w-full rounded-2xl text-base font-bold">{saving ? "Saving your choices…" : "Enter the Hub"}</Button>
            <button type="button" onClick={() => setStep(1)} className="hub-focus mx-auto mt-3 block rounded-md px-3 py-2 text-sm font-bold text-hub-muted hover:text-hub-foreground">Back</button>
          </div>
        </form>
      )}
    </main>
  );
}
