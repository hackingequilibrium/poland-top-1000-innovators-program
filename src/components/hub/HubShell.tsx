import type { ReactNode } from "react";
import { Bell, CalendarDays, Home, LogOut, UserRound, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import polsvLogo from "@/assets/polsv-logo-color-dark-bg.svg.asset.json";

export type HubView = "home" | "agenda" | "people" | "updates" | "profile";

const NAVIGATION = [
  { id: "home" as const, label: "Home", icon: Home },
  { id: "agenda" as const, label: "Agenda", icon: CalendarDays },
  { id: "people" as const, label: "People", icon: Users },
  { id: "updates" as const, label: "Updates", icon: Bell },
  { id: "profile" as const, label: "Profile", icon: UserRound },
];

export function HubShell({ active, onChange, unread, name, onSignOut, children }: {
  active: HubView;
  onChange: (view: HubView) => void;
  unread: number;
  name: string;
  onSignOut: () => void;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-hub text-hub-foreground" style={{ backgroundImage: "var(--gradient-hub)" }}>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-hub-border bg-hub/95 p-5 backdrop-blur-xl lg:flex">
        <Link to="/" className="flex items-center gap-3 rounded-lg px-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hub-accent">
          <img src={polsvLogo.url} alt="PolSV" className="h-14 w-14 object-contain" />
          <span><span className="block text-xs font-semibold tracking-[0.16em]">TOP 1000</span><span className="mt-1 block text-[11px] uppercase tracking-[0.18em] text-hub-muted">Summit Hub</span></span>
        </Link>
        <nav aria-label="Hub navigation" className="mt-12 space-y-2">
          {NAVIGATION.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" onClick={() => onChange(id)} aria-current={active === id ? "page" : undefined} className={`relative flex min-h-12 w-full items-center gap-3 rounded-xl px-4 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hub-accent ${active === id ? "bg-hub-raised text-hub-foreground" : "text-hub-muted hover:bg-hub-surface hover:text-hub-foreground"}`}>
              <Icon className={`h-[18px] w-[18px] ${active === id ? "text-hub-accent" : ""}`} />
              {label}
              {id === "updates" && unread > 0 && <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-hub-accent px-1 text-[10px] font-bold text-hub-foreground" aria-label={`${unread} unread updates`}>{unread}</span>}
            </button>
          ))}
        </nav>
        <div className="mt-auto border-t border-hub-border pt-5">
          <p className="truncate px-2 text-sm font-medium">{name}</p>
          <p className="mt-1 px-2 text-xs text-hub-muted">Summit II · 2026</p>
          <Button type="button" variant="ghost" onClick={onSignOut} className="mt-4 w-full justify-start rounded-xl px-2 text-hub-muted hover:bg-hub-surface hover:text-hub-foreground"><LogOut className="mr-3 h-4 w-4" /> Sign out</Button>
        </div>
      </aside>

      <header className="sticky top-0 z-40 flex h-20 items-center justify-between border-b border-hub-border bg-hub/90 px-5 backdrop-blur-xl lg:hidden">
        <Link to="/" className="flex items-center gap-2" aria-label="Summit homepage"><img src={polsvLogo.url} alt="PolSV" className="h-12 w-12 object-contain" /><span className="text-xs font-semibold uppercase tracking-[0.16em]">Summit Hub</span></Link>
        <Button type="button" variant="ghost" size="icon" aria-label="Sign out" onClick={onSignOut} className="min-h-11 min-w-11 text-hub-muted hover:bg-hub-surface hover:text-hub-foreground"><LogOut className="h-5 w-5" /></Button>
      </header>

      <main className="mx-auto w-full max-w-6xl px-5 pb-32 pt-8 sm:px-8 lg:ml-60 lg:max-w-[calc(100%-15rem)] lg:px-12 lg:pb-16 lg:pt-12 xl:px-16">
        {children}
      </main>

      <nav aria-label="Hub navigation" className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-5 border-t border-hub-border bg-hub/95 px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-xl lg:hidden">
        {NAVIGATION.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" onClick={() => onChange(id)} aria-current={active === id ? "page" : undefined} className={`relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hub-accent ${active === id ? "bg-hub-surface text-hub-foreground" : "text-hub-muted"}`}>
            <span className="relative"><Icon className={`h-5 w-5 ${active === id ? "text-hub-accent" : ""}`} />{id === "updates" && unread > 0 && <span className="absolute -right-2 -top-2 h-2.5 w-2.5 rounded-full bg-hub-accent" aria-hidden="true" />}</span>
            {label}
            {id === "updates" && unread > 0 && <span className="sr-only">{unread} unread</span>}
          </button>
        ))}
      </nav>
    </div>
  );
}
