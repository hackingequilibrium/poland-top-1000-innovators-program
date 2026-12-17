import "@fontsource/manrope/700.css";
import "@fontsource/manrope/800.css";
import { useEffect, useRef, type ReactNode } from "react";
import { Bell, CalendarDays, Home, LogOut, Rocket, UserRound, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { HubPhoto } from "@/components/hub/HubPhoto";
import polsvLogo from "@/assets/polsv-logo-color-dark-bg.svg.asset.json";

export type HubView = "home" | "agenda" | "people" | "startups" | "updates" | "profile";
const NAVIGATION = [
  { id: "home" as const, label: "Home", icon: Home },
  { id: "agenda" as const, label: "Agenda", icon: CalendarDays },
  { id: "people" as const, label: "People", icon: Users },
  { id: "startups" as const, label: "Startups", icon: Rocket },
  { id: "updates" as const, label: "Updates", icon: Bell },
  { id: "profile" as const, label: "Profile", icon: UserRound },
];
export function HubShell({ active, onChange, unread, requests = 0, name, photoUrl = "", onSignOut, children }: {
  active: HubView; onChange: (view: HubView) => void; unread: number; requests?: number; name: string; photoUrl?: string; onSignOut: () => void; children: ReactNode;
}) {
  const shell = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!shell.current) return;
    const existing = document.head.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const theme = existing ?? document.createElement("meta");
    const previous = existing?.getAttribute("content");
    theme.name = "theme-color";
    theme.content = getComputedStyle(shell.current).backgroundColor;
    if (!existing) document.head.appendChild(theme);
    return () => {
      if (!existing) theme.remove();
      else if (previous === null || previous === undefined) theme.removeAttribute("content");
      else theme.content = previous;
    };
  }, []);
  const badge = (id: HubView) => id === "updates" ? unread : id === "people" ? requests : 0;
  const badgeLabel = (id: HubView) => `${badge(id)} ${id === "people" ? "waiting meeting requests" : "unread"}`;
  const initials = name.trim().split(/\s+/).map((part) => part[0]).filter(Boolean).slice(0, 2).join("");
  return <div ref={shell} className={`hub-light min-h-screen text-hub-foreground bg-hub`}>
    <header className={`z-40 border-hub-border lg:sticky lg:top-0 lg:border-b lg:bg-hub-surface ${active === "home" ? "bg-hub" : "hidden lg:block"}`}>
      <div className="mx-auto flex h-24 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8 lg:h-16">
        <Link to="/hub" onClick={(event) => { if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) { event.preventDefault(); onChange("home"); } }} className="flex shrink-0 items-center gap-2.5" aria-label="Top 1000 Hub homepage"><img src={polsvLogo.url} alt="PolSV" className="h-10 w-10 object-contain lg:h-8 lg:w-8" /><span className="font-display text-xl font-extrabold lg:text-base">Top 1000 <span className="text-hub-accent">Hub</span></span></Link>
        <nav aria-label="Desktop Hub navigation" className="ml-5 hidden flex-1 items-center gap-1 lg:flex">{NAVIGATION.filter((item) => item.id !== "profile").map(({id,label}) => <Button key={id} variant="ghost" onClick={() => onChange(id)} aria-current={active === id ? "page" : undefined} className={`h-9 rounded-full px-4 text-sm hover:bg-hub-raised hover:text-hub-foreground ${active === id ? "bg-hub-raised text-hub-foreground" : "text-hub-muted"}`}>{label}{badge(id) > 0 && <span className="ml-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-hub-accent px-1.5 text-[11px] font-bold leading-none text-white" aria-label={badgeLabel(id)}>{badge(id) > 99 ? "99+" : badge(id)}</span>}</Button>)}</nav>
        <Button variant="ghost" onClick={() => onChange("profile")} aria-label="Open profile" className="h-auto gap-2 rounded-full p-0 hover:bg-transparent hover:text-hub-foreground"><span className="hub-primary flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full font-bold lg:h-8 lg:w-8 lg:text-xs"><HubPhoto source={photoUrl} className="h-full w-full object-cover" fallback={initials} /></span><span className="hidden text-xs font-semibold lg:inline">{name}</span></Button>
        <Button variant="ghost" size="icon" onClick={onSignOut} aria-label="Sign out" title="Sign out" className="hidden text-hub-muted hover:bg-hub-raised hover:text-hub-foreground lg:flex"><LogOut className="h-4 w-4" /></Button>
      </div>
    </header>
    <main className={`mx-auto w-full max-w-6xl px-5 pb-28 sm:px-8 lg:pb-16 lg:pt-9 ${active === "home" ? "pt-2" : "pt-6"} ${active === "people" ? "hub-people-main" : ""}`}>{children}</main>
    <nav aria-label="Mobile Hub navigation" className="hub-tabbar fixed inset-x-0 bottom-0 z-50 grid grid-cols-6 border-t border-hub-border bg-hub-surface pb-[calc(0.5rem+env(safe-area-inset-bottom))] pt-2 lg:hidden">{NAVIGATION.map(({id,label,icon:Icon}) => <Button key={id} variant="ghost" onClick={() => onChange(id)} aria-current={active === id ? "page" : undefined} className={`relative h-14 flex-col gap-1 rounded-none px-0 text-[11px] ${active === id ? "text-hub-accent" : "text-hub-muted"}`}><span className="relative"><Icon className="!h-6 !w-6" />{badge(id) > 0 && <span className="absolute -right-2.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-hub-accent px-1 text-[10px] font-bold leading-none text-white" aria-label={badgeLabel(id)}>{badge(id) > 99 ? "99+" : badge(id)}</span>}</span>{label}</Button>)}</nav>
  </div>;
}
