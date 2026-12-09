import { ChevronLeft } from "lucide-react";
import { HUB_PRIVACY_CONTACT, HUB_PRIVACY_SECTIONS, HUB_PRIVACY_UPDATED, HUB_TERMS_SECTIONS } from "@/lib/hubPrivacy";
import privacyPolicy from "@/assets/Privacy_Policy.pdf.asset.json";

export type HubLegalDoc = "privacy" | "terms";

/** The Hub privacy notice or terms of use, as a full screen with a Back button. */
export function HubLegal({ doc, onBack, onOpen }: { doc: HubLegalDoc; onBack: () => void; onOpen: (doc: HubLegalDoc) => void }) {
  const privacy = doc === "privacy";
  const sections = privacy ? HUB_PRIVACY_SECTIONS : HUB_TERMS_SECTIONS;
  const link = "hub-focus rounded-sm font-bold text-[#1E2B6E] underline underline-offset-4";
  return (
    <div className="hub-light fixed inset-0 z-[80] overflow-y-auto bg-hub-surface text-hub-foreground">
      <header className="sticky top-0 border-b border-hub-border bg-hub-surface pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-16 max-w-2xl items-center gap-2 px-3 sm:px-6">
          <button type="button" onClick={onBack} aria-label="Back" className="hub-focus flex h-11 w-11 items-center justify-center rounded-full hover:bg-hub-raised"><ChevronLeft className="h-6 w-6" /></button>
          <h1 className="font-display text-lg font-extrabold">{privacy ? "Hub privacy notice" : "Hub terms of use"}</h1>
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-5 pb-16 pt-5 sm:px-8">
        <p className="text-sm text-hub-muted">Last updated {HUB_PRIVACY_UPDATED} · The short version</p>
        {sections.map((section) => <section key={section.title} className="mt-5">
          <h2 className="text-base font-bold">{section.title}</h2>
          <p className="mt-1 leading-relaxed text-hub-foreground/85">{section.body}</p>
        </section>)}
        <div className="mt-7 rounded-2xl bg-hub px-5 py-4 leading-relaxed">
          <p>Questions? <a href={`mailto:${HUB_PRIVACY_CONTACT}`} className={link}>{HUB_PRIVACY_CONTACT}</a></p>
          {privacy
            ? <p><a href={privacyPolicy.url} target="_blank" rel="noreferrer" className={link}>Read the full notice</a> · <button type="button" onClick={() => onOpen("terms")} className={link}>Terms of use</button></p>
            : <p><button type="button" onClick={() => onOpen("privacy")} className={link}>Hub privacy notice</button></p>}
        </div>
      </main>
    </div>
  );
}
