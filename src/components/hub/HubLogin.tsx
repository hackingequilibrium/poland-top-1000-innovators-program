import { useState } from "react";
import { ArrowRight, CalendarDays, LockKeyhole, Mail, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import polsvLogo from "@/assets/polsv-logo-color-dark-bg.svg.asset.json";

const emailSchema = z.string().trim().email().max(255);

export function HubLogin() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) {
      setError("Enter a valid email address.");
      return;
    }
    setSubmitting(true);
    const { error: authError } = await supabase.auth.signInWithOtp({
      email: parsed.data,
      options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/hub` },
    });
    setSubmitting(false);
    if (authError && (authError.status === 429 || (authError.status ?? 0) >= 500 || authError.name === "AuthRetryableFetchError")) {
      setError(authError.status === 429 ? "Too many sign-in attempts. Please wait before trying again." : "We couldn’t start sign-in. Please wait a moment and try again.");
      return;
    }
    setSubmitted(true);
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-hub text-hub-foreground" style={{ backgroundImage: "var(--gradient-hub)" }}>
      <div className="pointer-events-none absolute inset-0 opacity-30" aria-hidden="true" />
      <div className="mx-auto grid min-h-screen max-w-7xl lg:grid-cols-[1.05fr_0.95fr]">
        <section className="flex flex-col justify-between px-6 py-8 sm:px-12 lg:px-16 lg:py-12">
          <Link to="/" aria-label="TOP 1000 Summit homepage" className="w-fit rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hub-accent">
            <img src={polsvLogo.url} alt="PolSV" className="h-16 w-auto sm:h-20" />
          </Link>
          <div className="max-w-xl py-16 lg:py-8">
            <p className="mb-5 text-xs font-semibold uppercase tracking-[0.24em] text-hub-muted">14–17 December 2026 · Silicon Valley</p>
            <h1 className="font-display text-5xl font-bold leading-[1.03] tracking-[-0.04em] sm:text-6xl lg:text-7xl">Your summit.<br /><span className="text-hub-accent">One place.</span></h1>
            <p className="mt-7 max-w-lg text-lg leading-relaxed text-hub-muted">Your personal agenda, workshop groups, fellow participants and organizer updates—ready when you need them.</p>
            <div className="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-sm text-hub-muted">
              <span className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-hub-accent" /> Personal agenda</span>
              <span className="flex items-center gap-2"><Users className="h-4 w-4 text-hub-accent" /> People &amp; connections</span>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-hub-muted">TOP 1000 Innovators of Poland in Silicon Valley · Summit II</p>
        </section>

        <section className="flex items-center border-t border-hub-border bg-hub-surface/70 px-6 py-12 backdrop-blur-xl sm:px-12 lg:border-l lg:border-t-0 lg:px-16">
          <div className="mx-auto w-full max-w-md">
            <div className="mb-8 flex h-12 w-12 items-center justify-center rounded-2xl border border-hub-border bg-hub-raised"><LockKeyhole className="h-5 w-5 text-hub-accent" /></div>
            <h2 className="font-display text-3xl font-bold tracking-tight">Welcome to the Hub</h2>
            <p className="mt-3 leading-relaxed text-hub-muted">Use the email address approved by the summit team. We’ll send you a secure sign-in link—no password needed.</p>
            {submitted ? (
              <div className="mt-8 rounded-2xl border border-hub-border bg-hub-raised p-6" role="status">
                <Mail className="h-6 w-6 text-hub-success" />
                <h3 className="mt-4 font-display text-xl font-semibold">Check your inbox</h3>
                <p className="mt-2 text-sm leading-relaxed text-hub-muted">If <strong className="text-hub-foreground">{email}</strong> is approved for the Hub, a fresh sign-in link is on its way. The link expires and can be used once.</p>
                <p className="mt-4 text-sm text-hub-muted">Not registered? <Link to="/contact" className="font-medium text-hub-foreground underline underline-offset-4">Contact the organizers</Link>.</p>
                <Button variant="ghost" className="mt-5 px-0 text-hub-muted hover:bg-transparent hover:text-hub-foreground" onClick={() => setSubmitted(false)}>Use another email</Button>
              </div>
            ) : (
              <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
                <div className="space-y-2">
                  <Label htmlFor="hub-email">Approved email address</Label>
                  <Input id="hub-email" type="email" autoComplete="email" inputMode="email" placeholder="you@organization.com" value={email} onChange={(event) => setEmail(event.target.value)} className="h-12 rounded-xl border-hub-border bg-hub text-hub-foreground placeholder:text-hub-muted focus-visible:ring-hub-accent" aria-describedby={error ? "hub-email-error" : undefined} required />
                  {error && <p id="hub-email-error" className="text-sm text-hub-accent" role="alert">{error}</p>}
                </div>
                <Button type="submit" disabled={submitting} className="h-12 w-full rounded-xl bg-hub-accent text-hub-foreground hover:bg-hub-accent-deep">
                  {submitting ? "Preparing your link…" : <>Email me a sign-in link <ArrowRight className="ml-2 h-4 w-4" /></>}
                </Button>
              </form>
            )}
            <p className="mt-8 text-xs leading-relaxed text-hub-muted">Hub access is limited to approved participants. Requesting a link never creates a new public profile.</p>
          </div>
        </section>
      </div>
    </main>
  );
}
