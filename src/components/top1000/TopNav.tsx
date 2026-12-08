import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowRight, Menu, UserRound, X } from "lucide-react";
import { SHOW_TRAVEL_AND_STAY } from "@/lib/featureFlags";
import { Button } from "@/components/ui/button";

const linkClass =
  "font-inter font-medium text-sm text-summit-nav-muted hover:text-summit-foreground transition-colors whitespace-nowrap";
const mobileLinkClass =
  "block border-b border-summit-foreground/10 py-5 font-display text-3xl font-semibold text-summit-foreground";

const TopNav = () => {
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const speakersLink = pathname === "/" ? "#speakers" : "/#speakers";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <nav aria-label="Main" className="fixed inset-x-0 top-0 z-40 flex items-center justify-end gap-4 px-4 pt-3 md:px-8 md:pt-5 pointer-events-none">
      {/* Desktop and tablet: pill of site links, with the Participant Hub set apart on the right. */}
      <div
        className={`pointer-events-auto hidden md:flex h-11 items-center gap-x-6 rounded-full border px-5 transition-all duration-300 motion-reduce:transition-none ${
          scrolled
            ? "border-summit-nav-border bg-summit-nav-surface/90 backdrop-blur-xl"
            : "border-summit-nav-border/70 bg-transparent"
        }`}
      >
        <Link to={speakersLink} className={linkClass}>
          Speakers
        </Link>
        <Link to="/agenda" className={`${linkClass} ${pathname === "/agenda" ? "text-summit-foreground" : ""}`} aria-current={pathname === "/agenda" ? "page" : undefined}>
          Agenda
        </Link>
        {SHOW_TRAVEL_AND_STAY && (
          <Link to="/hotels" className={linkClass}>
            Travel &amp; Stay
          </Link>
        )}
      </div>
      <span aria-hidden="true" className="hidden h-6 w-px bg-summit-nav-border md:block" />
      <Link
        to="/hub"
        className={`pointer-events-auto hidden md:inline-flex items-center gap-2 rounded-full py-2 font-inter text-sm font-semibold text-summit-nav-muted transition-colors hover:text-summit-foreground whitespace-nowrap ${
          scrolled ? "bg-summit-nav-surface/90 backdrop-blur-xl" : ""
        }`}
      >
        <UserRound className="h-4 w-4" aria-hidden="true" /> Participant Hub
      </Link>

      {/* Phones: one menu button that opens a full-screen menu. */}
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Trigger asChild>
          <Button variant="ghost" size="icon" aria-label="Open menu" className="pointer-events-auto h-11 w-11 rounded-lg border border-summit-nav-border bg-summit-nav-surface/90 text-summit-foreground hover:bg-summit-nav-surface hover:text-summit-foreground md:hidden">
            <Menu className="h-5 w-5" aria-hidden="true" />
          </Button>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-summit-nav-surface px-5 pb-8 pt-4 font-inter text-summit-foreground md:hidden"
          >
            <Dialog.Title className="sr-only">Menu</Dialog.Title>
            <div className="flex items-center justify-between">
              <img src="/assets/polsv-logo-color-dark-bg.svg" alt="PolSV" className="h-14 w-auto" />
              <Dialog.Close asChild>
                <Button variant="ghost" size="icon" aria-label="Close menu" className="h-11 w-11 rounded-lg border border-summit-nav-border text-summit-foreground hover:bg-summit-foreground/10 hover:text-summit-foreground">
                  <X className="h-5 w-5" aria-hidden="true" />
                </Button>
              </Dialog.Close>
            </div>

            <Link
              to="/hub"
              onClick={close}
              className="mt-6 flex items-center gap-4 rounded-lg border border-summit-nav-border bg-summit-foreground/[0.07] p-4"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-summit-menu-icon">
                <UserRound className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-semibold leading-tight">Participant Hub</span>
                <span className="block text-sm text-summit-nav-muted">Your agenda, group and updates</span>
              </span>
              <ArrowRight className="h-5 w-5 shrink-0" aria-hidden="true" />
            </Link>

            <div className="mt-6">
              <Link to={speakersLink} onClick={close} className={mobileLinkClass}>
                Speakers
              </Link>
              <Link to="/agenda" onClick={close} className={mobileLinkClass}>
                Agenda
              </Link>
              {SHOW_TRAVEL_AND_STAY && (
                <Link to="/hotels" onClick={close} className={mobileLinkClass}>
                  Travel &amp; Stay
                </Link>
              )}
            </div>

            <p className="mt-auto pt-10 text-center text-sm text-summit-muted">
              Top 1000 Innovators of Poland in Silicon Valley
              <br />
              14–17 December 2026
            </p>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </nav>
  );
};

export default TopNav;
