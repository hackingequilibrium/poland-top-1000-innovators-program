import { useState } from "react";
import { ArrowLeft, ArrowRight, Bell, CalendarDays, Layers, Mail, Users } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { HUB_EVENT_SLUG } from "@/lib/hub";
import { HUB_CODE_ERROR, HUB_CODE_LENGTH, HUB_JOIN_REQUEST_NOTIFY, HUB_LINK_LIFETIME, HUB_PARTICIPATION_OPTIONS, HUB_REVIEW_TIME, HUB_SUPPORT_EMAIL, hubCodeSchema, hubEmailSchema, joinRequestSchema, participationLabel } from "@/lib/hubAccess";
import polsvMark from "@/assets/polsv-logo.png";

const inputClass = "h-12 rounded-xl border-hub-border bg-hub text-base text-hub-foreground placeholder:text-hub-muted/70 focus-visible:ring-hub-accent";
const primaryButton = "h-12 w-full rounded-xl bg-hub-accent text-base font-semibold text-hub-foreground hover:bg-hub-accent-deep";
const outlineButton = "h-12 w-full rounded-xl border border-hub-border bg-transparent text-base font-semibold text-hub-foreground hover:bg-hub-raised hover:text-hub-foreground";
const linkClass = "font-medium text-hub-accent underline underline-offset-4 hover:text-hub-foreground";

const HelpLink = () => <a href={`mailto:${HUB_SUPPORT_EMAIL}`} className={linkClass}>{HUB_SUPPORT_EMAIL}</a>;

const HostedBy = () => (
  <Link to="/" aria-label="TOP 1000 Summit homepage" className="flex w-fit items-center gap-3 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hub-accent">
    <img src={polsvMark} alt="" className="h-10 w-auto lg:h-12" />
    <span className="text-sm leading-tight"><span className="block text-hub-muted">Hosted by</span><span className="block font-semibold">Poland in Silicon Valley Center</span></span>
  </Link>
);

type View = "signin" | "sent" | "request" | "requested";

export function HubLogin() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [requestDone, setRequestDone] = useState(false);
  const [form, setForm] = useState({ fullName: "", email: "", organizationTitle: "", participation: "" });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const requesting = searchParams.get("view") === "request";
  const view: View = requesting ? (requestDone ? "requested" : "request") : sentTo ? "sent" : "signin";
  const setRequesting = (open: boolean) => {
    setError(""); setNotice("");
    if (open) { setRequestDone(false); setForm((current) => ({ ...current, email: current.email || sentTo || email.trim() })); }
    setSearchParams((previous) => { const next = new URLSearchParams(previous); if (open) next.set("view", "request"); else next.delete("view"); return next; });
  };

  // Every address gets the same answer, so the form never reveals who is on the list.
  const sendLink = async (address: string) => {
    setSubmitting(true);
    const { error: authError } = await supabase.auth.signInWithOtp({
      email: address,
      options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/hub` },
    });
    setSubmitting(false);
    if (authError && (authError.status === 429 || (authError.status ?? 0) >= 500 || authError.name === "AuthRetryableFetchError")) {
      setError(authError.status === 429 ? "Please wait a minute before asking for another link." : "We couldn’t start sign-in. Please wait a moment and try again.");
      return false;
    }
    return true;
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(""); setNotice("");
    const parsed = hubEmailSchema.safeParse(email);
    if (!parsed.success) { setError("Enter a valid email address."); return; }
    if (await sendLink(parsed.data)) { setCode(""); setSentTo(parsed.data); }
  };

  const resend = async () => {
    setError(""); setNotice("");
    if (await sendLink(sentTo)) { setCode(""); setNotice("If you’re on the list, a new code is on its way."); }
  };

  const verifyCode = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(""); setNotice("");
    const parsed = hubCodeSchema.safeParse(code);
    if (!parsed.success) { setError(HUB_CODE_ERROR); return; }
    setSubmitting(true);
    try {
      const { data, error: verifyError } = await supabase.auth.verifyOtp({ email: sentTo, token: parsed.data, type: "email" });
      if (verifyError || !data.session) {
        setError(verifyError?.status === 429 ? "Too many attempts. Please wait a minute before trying again." : "That code is invalid or expired. Try again or request a new code.");
      }
      // Hub's existing SIGNED_IN listener loads the approved participant's workspace.
    } catch {
      setError("We couldn’t verify your code. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const submitRequest = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    const parsed = joinRequestSchema.safeParse(form);
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      setFormErrors(Object.fromEntries(Object.entries(flat).map(([key, messages]) => [key, messages?.[0] ?? ""])));
      return;
    }
    setFormErrors({});
    setSubmitting(true);
    const { error: requestError } = await supabase.rpc("hub_submit_join_request", {
      p_event_slug: HUB_EVENT_SLUG, p_full_name: parsed.data.fullName, p_email: parsed.data.email,
      p_organization_title: parsed.data.organizationTitle, p_participation: parsed.data.participation,
    });
    setSubmitting(false);
    if (requestError) { setError("We couldn’t send your request. Please try again in a moment."); return; }
    // Tell the organizers; a failed notice must not make the visitor resubmit.
    const stamp = Date.now();
    HUB_JOIN_REQUEST_NOTIFY.forEach((recipientEmail, i) =>
      supabase.functions.invoke("send-transactional-email", {
        body: {
          templateName: "hub-join-request-admin", recipientEmail,
          idempotencyKey: `hub-join-request-${parsed.data.email}-${stamp}-${i}`,
          templateData: {
            fullName: parsed.data.fullName, email: parsed.data.email,
            organizationTitle: parsed.data.organizationTitle,
            participation: participationLabel(parsed.data.participation),
            adminUrl: `${window.location.origin}/admin`,
          },
        },
      }).catch((e) => console.error("Join request notice failed:", e)),
    );
    setRequestDone(true);
  };

  const field = (key: keyof typeof form, label: string, props: React.ComponentProps<typeof Input>) => (
    <div className="space-y-2">
      <Label htmlFor={`hub-request-${key}`} className="text-sm font-semibold">{label}</Label>
      <Input id={`hub-request-${key}`} value={form[key]} onChange={(event) => setForm((current) => ({ ...current, [key]: event.target.value }))} className={inputClass} aria-invalid={Boolean(formErrors[key])} aria-describedby={formErrors[key] ? `hub-request-${key}-error` : undefined} {...props} />
      {formErrors[key] && <p id={`hub-request-${key}-error`} className="text-sm text-hub-accent" role="alert">{formErrors[key]}</p>}
    </div>
  );

  const subHeader = (onBack: () => void) => (
    <div className="relative mb-8 flex h-11 items-center justify-center">
      <button type="button" onClick={onBack} aria-label="Back" className="absolute left-0 flex h-11 w-11 items-center justify-center rounded-xl border border-hub-border text-hub-foreground hover:bg-hub-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hub-accent"><ArrowLeft className="h-5 w-5" /></button>
      <span className="font-display text-lg font-bold lg:hidden">Top 1000 <span className="text-hub-accent">Hub</span></span>
    </div>
  );

  return (
    <main className="min-h-screen bg-hub text-hub-foreground" style={{ backgroundImage: "var(--gradient-hub)" }}>
      <div className="grid min-h-screen lg:grid-cols-[minmax(0,1.75fr)_minmax(26rem,1fr)]">
        <section className={`${view === "signin" ? "flex" : "hidden lg:flex"} flex-col px-6 pt-6 sm:px-12 lg:justify-between lg:px-16 lg:py-10 xl:px-24`}>
          <HostedBy />
          <div className="mt-6 lg:mt-0 lg:py-8">
            <p className="max-w-[19rem] text-[0.7rem] font-semibold uppercase leading-relaxed tracking-[0.2em] text-hub-muted sm:max-w-none lg:text-xs">TOP 1000 Innovators of Poland in Silicon Valley · Summit II</p>
            <h1 className="mt-2 whitespace-nowrap font-display text-[2.6rem] font-bold leading-[1.02] tracking-[-0.04em] sm:text-6xl lg:mt-5 lg:whitespace-normal lg:text-7xl xl:text-8xl 2xl:text-9xl">Top 1000 <span className="text-hub-accent lg:block">Hub.</span></h1>
            <p className="mt-2 text-base lg:hidden"><strong className="font-semibold">14–17 Dec 2026</strong><span className="text-hub-foreground/90"> · Silicon Valley</span></p>
            <p className="mt-6 hidden max-w-2xl text-lg leading-relaxed text-hub-foreground/85 lg:block xl:text-xl 2xl:text-2xl">Your summit in one place: your agenda, workshop groups, fellow participants and updates from the organizers.</p>
            <p className="mt-5 hidden flex-wrap gap-x-6 gap-y-1 text-base lg:flex"><strong className="font-semibold">14–17 December 2026</strong><span className="text-hub-muted">UCSF · Stanford · UC Berkeley · Computer History Museum</span></p>
          </div>
          <ul className="hidden max-w-xl grid-cols-2 gap-x-10 gap-y-3 text-base lg:grid">
            <li className="flex items-center gap-3"><CalendarDays className="h-5 w-5 text-hub-accent" /> Personal agenda</li>
            <li className="flex items-center gap-3"><Layers className="h-5 w-5 text-hub-accent" /> Workshop groups</li>
            <li className="flex items-center gap-3"><Users className="h-5 w-5 text-hub-accent" /> People &amp; connections</li>
            <li className="flex items-center gap-3"><Bell className="h-5 w-5 text-hub-accent" /> Organizer updates</li>
          </ul>
        </section>

        <section className="flex flex-col px-6 pb-6 pt-6 sm:px-12 lg:justify-center lg:border-l lg:border-hub-border lg:bg-hub-surface/70 lg:px-14 lg:py-10">
          <div className="mx-auto flex w-full max-w-md flex-1 flex-col lg:flex-none">
            {view === "signin" && <>
              <div className="rounded-3xl border border-hub-border bg-hub-surface p-5 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0">
                <h2 className="font-display text-3xl font-bold tracking-tight lg:text-4xl 2xl:text-5xl">Sign in</h2>
                <p className="mt-3 leading-relaxed text-hub-muted lg:mt-4 2xl:text-lg">
                  <strong className="font-semibold text-hub-foreground">Invited?</strong> Use your invitation link, or enter your email for a sign-in code.
                </p>
                <form onSubmit={submit} className="mt-4 space-y-4 lg:mt-6" noValidate>
                  <div className="space-y-2">
                    <Label htmlFor="hub-email" className="text-sm font-semibold">Email address</Label>
                    <Input id="hub-email" type="email" autoComplete="email" inputMode="email" placeholder="you@organization.com" value={email} onChange={(event) => setEmail(event.target.value)} className={inputClass} aria-describedby={error ? "hub-email-error" : undefined} required />
                    {error && <p id="hub-email-error" className="text-sm text-hub-accent" role="alert">{error}</p>}
                  </div>
                  <Button type="submit" disabled={submitting} className={primaryButton}>{submitting ? "Preparing your code…" : <>Email me a sign-in code <ArrowRight className="ml-2 h-4 w-4" /></>}</Button>
                </form>
                <p className="mt-4 hidden text-sm text-hub-muted lg:block">Use the email the summit team has for you. No password needed.</p>
              </div>
              <div className="mt-6 lg:mt-8 lg:border-t lg:border-hub-border lg:pt-8">
                <h3 className="hidden text-xl font-semibold lg:block">Not on the participant list yet?</h3>
                <p className="hidden leading-relaxed text-hub-muted lg:mt-3 lg:block">If you’re joining the summit but haven’t been invited to the Hub, ask for access. The summit team reviews every request.</p>
                <p className="leading-relaxed text-hub-muted lg:hidden"><strong className="font-semibold text-hub-foreground">Not on the participant list yet?</strong> The summit team reviews every request.</p>
                <Button type="button" variant="outline" className={`${outlineButton} mt-4`} onClick={() => setRequesting(true)}>Request to join</Button>
              </div>
              <p className="mt-auto pt-8 text-sm leading-relaxed text-hub-muted lg:mt-10 lg:pt-0">Your profile stays hidden until you choose to share it. Need help? <HelpLink /></p>
            </>}

            {view === "sent" && <>
              {subHeader(() => { setSentTo(""); setCode(""); setError(""); setNotice(""); })}
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-hub-border bg-hub-surface"><Mail className="h-7 w-7 text-hub-accent" /></div>
              <h2 className="mt-6 font-display text-4xl font-bold tracking-tight">Check your inbox</h2>
              <p className="mt-4 text-lg leading-relaxed text-hub-foreground/85" role="status">If <strong className="break-all font-semibold text-hub-foreground">{sentTo}</strong> is on the participant list, a sign-in code and link are on their way. They work once and expire in {HUB_LINK_LIFETIME}.</p>
              <form onSubmit={verifyCode} className="mt-6 space-y-4" noValidate>
                <div className="space-y-2">
                  <Label htmlFor="hub-code" className="text-sm font-semibold">{HUB_CODE_LENGTH}-digit sign-in code</Label>
                  <Input id="hub-code" type="text" inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={HUB_CODE_LENGTH} placeholder={"0".repeat(HUB_CODE_LENGTH)} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, HUB_CODE_LENGTH))} className={`${inputClass} text-center font-mono text-2xl`} aria-invalid={Boolean(error)} aria-describedby={error ? "hub-code-error" : undefined} disabled={submitting} required />
                  {error && <p id="hub-code-error" className="text-sm text-hub-accent" role="alert">{error}</p>}
                </div>
                <Button type="submit" disabled={submitting} className={primaryButton}>{submitting ? "Signing in…" : <>Sign in <ArrowRight className="ml-2 h-4 w-4" /></>}</Button>
              </form>
              <p className="mt-8 text-hub-muted">Nothing yet? Check spam or promotions, then:</p>
              <Button type="button" variant="outline" disabled={submitting} className={`${outlineButton} mt-3`} onClick={() => void resend()}>{submitting ? "Sending…" : "Resend code"}</Button>
              {notice && <p className="mt-3 text-sm text-hub-success" role="status">{notice}</p>}
              <p className="mt-4 text-hub-muted">Wrong address? <Button type="button" variant="link" className={`${linkClass} h-auto p-0`} onClick={() => { setSentTo(""); setCode(""); setError(""); setNotice(""); }}>Use a different email</Button></p>
              <div className="mt-8 rounded-3xl border border-hub-border bg-hub-surface p-5">
                <h3 className="text-lg font-semibold">Still no email?</h3>
                <p className="mt-2 leading-relaxed text-hub-muted">You may not be on the list yet. Ask for access and the summit team will review it.</p>
                <Button type="button" className={`${primaryButton} mt-4`} onClick={() => setRequesting(true)}>Request to join</Button>
              </div>
              <p className="mt-auto pt-8 text-sm text-hub-muted lg:mt-10 lg:pt-0">Need help? <HelpLink /></p>
            </>}

            {view === "request" && <>
              {subHeader(() => setRequesting(false))}
              <h2 className="font-display text-4xl font-bold tracking-tight">Request to join</h2>
              <p className="mt-3 text-lg leading-relaxed text-hub-foreground/85">Taking part in Summit II but not on the list? Tell us who you are and the summit team will review your request.</p>
              <form onSubmit={submitRequest} className="mt-6 space-y-4" noValidate>
                {field("fullName", "Full name", { autoComplete: "name", placeholder: "Anna Kowalska", maxLength: 200 })}
                {field("email", "Email address", { type: "email", autoComplete: "email", inputMode: "email", placeholder: "you@organization.com", maxLength: 255 })}
                {field("organizationTitle", "Organization and title", { autoComplete: "organization-title", placeholder: "e.g. Researcher, Jagiellonian University", maxLength: 300 })}
                <div className="space-y-2">
                  <Label htmlFor="hub-request-participation" className="text-sm font-semibold">How are you taking part?</Label>
                  <select id="hub-request-participation" value={form.participation} onChange={(event) => setForm((current) => ({ ...current, participation: event.target.value }))} className={`${inputClass} w-full border px-3 focus-visible:outline-none focus-visible:ring-2`} aria-invalid={Boolean(formErrors.participation)}>
                    <option value="" disabled>Choose one</option>
                    {HUB_PARTICIPATION_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </select>
                  {formErrors.participation && <p className="text-sm text-hub-accent" role="alert">{formErrors.participation}</p>}
                </div>
                {error && <p className="text-sm text-hub-accent" role="alert">{error}</p>}
                <Button type="submit" disabled={submitting} className={primaryButton}>{submitting ? "Sending…" : "Send request"}</Button>
              </form>
              <p className="mt-5 leading-relaxed text-hub-muted">We’ll email you within {HUB_REVIEW_TIME} either way. If you’re approved, that email has your sign-in link. Sending a request doesn’t create a public profile. See the <a href="/hub/privacy" target="_blank" rel="noreferrer" className={linkClass}>Hub privacy notice</a>.</p>
              <p className="mt-auto pt-8 text-sm text-hub-muted lg:mt-10 lg:pt-0">Already invited? <button type="button" className={linkClass} onClick={() => setRequesting(false)}>Sign in</button> · Need help? <HelpLink /></p>
            </>}

            {view === "requested" && <>
              {subHeader(() => setRequesting(false))}
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-hub-border bg-hub-surface"><Mail className="h-7 w-7 text-hub-accent" /></div>
              <h2 className="mt-6 font-display text-4xl font-bold tracking-tight">Request sent</h2>
              <p className="mt-4 text-lg leading-relaxed text-hub-foreground/85" role="status">Thank you. The summit team will review your request and email <strong className="break-all font-semibold text-hub-foreground">{form.email.trim().toLowerCase()}</strong> within {HUB_REVIEW_TIME} either way. If you’re approved, that email has your sign-in link.</p>
              <Button type="button" variant="outline" className={`${outlineButton} mt-8`} onClick={() => setRequesting(false)}>Back to sign in</Button>
              <p className="mt-auto pt-8 text-sm text-hub-muted lg:mt-10 lg:pt-0">Need help? <HelpLink /></p>
            </>}
          </div>
        </section>
      </div>
    </main>
  );
}
