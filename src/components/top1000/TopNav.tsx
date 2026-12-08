import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowRight, Menu, UserRound, X } from "lucide-react";
import { SHOW_TRAVEL_AND_STAY } from "@/lib/featureFlags";

const linkClass =
  "font-inter font-light text-sm md:text-base text-white/70 hover:text-white transition-colors whitespace-nowrap";
const mobileLinkClass =
  "block border-b border-white/10 py-5 font-display text-3xl font-semibold text-white";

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
    <nav aria-label="Main" className="fixed inset-x-0 top-0 z-40 flex items-center justify-end gap-5 px-4 md:px-10 pt-3 md:pt-5 pointer-events-none">
      {/* Desktop and tablet: pill of site links, with the Participant Hub set apart on the right. */}
      <div
        className={`pointer-events-auto hidden md:flex items-center gap-x-8 rounded-full border py-1.5 pl-7 pr-1.5 transition-all duration-300 ${
          scrolled
            ? "border-white/20 bg-[#0B1A3F]/70 backdrop-blur-xl"
            : "border-white/10 bg-transparent"
        }`}
      >
        <Link to={speakersLink} className={linkClass}>
          Speakers
        </Link>
        <Link to="/agenda" className={linkClass}>
          Agenda
        </Link>
        {SHOW_TRAVEL_AND_STAY && (
          <Link to="/hotels" className={linkClass}>
            Travel &amp; Stay
          </Link>
        )}
        <Link
          to="/tickets-2"
          className="rounded-full bg-white px-5 py-2 font-inter text-base font-semibold text-[#0B1026] transition-colors hover:bg-white/85 whitespace-nowrap"
        >
          Get a Ticket
        </Link>
      </div>
      <span aria-hidden="true" className="hidden h-7 w-px bg-white/20 md:block" />
      <Link
        to="/hub"
        className={`pointer-events-auto hidden md:inline-flex items-center gap-2 rounded-full px-3 py-2 font-inter text-base font-medium text-white transition-colors hover:text-white/75 whitespace-nowrap ${
          scrolled ? "bg-[#0B1A3F]/70 backdrop-blur-xl" : ""
        }`}
      >
        <UserRound className="h-5 w-5" aria-hidden="true" /> Participant Hub
      </Link>

      {/* Phones: one menu button that opens a full-screen menu. */}
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Trigger
          aria-label="Open menu"
          className={`pointer-events-auto flex h-11 w-11 items-center justify-center rounded-xl border text-white md:hidden ${
            scrolled ? "border-white/20 bg-[#0B1A3F]/70 backdrop-blur-xl" : "border-white/15 bg-[#0B1026]/40"
          }`}
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[#0D1230] px-5 pb-8 pt-4 font-inter text-white md:hidden"
          >
            <Dialog.Title className="sr-only">Menu</Dialog.Title>
            <div className="flex items-center justify-between">
              <img src="/assets/polsv-logo-color-dark-bg.svg" alt="PolSV" className="h-14 w-auto" />
              <Dialog.Close
                aria-label="Close menu"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 text-white"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </Dialog.Close>
            </div>

            <Link
              to="/hub"
              onClick={close}
              className="mt-6 flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.07] p-4"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1E2A78]">
                <UserRound className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-semibold leading-tight">Participant Hub</span>
                <span className="block text-sm text-white/65">Your agenda, group and updates</span>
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

            <Link
              to="/tickets-2"
              onClick={close}
              className="mt-6 flex h-14 items-center justify-center rounded-full bg-white text-base font-semibold text-[#0B1026]"
            >
              Get a Ticket
            </Link>

            <p className="mt-auto pt-10 text-center text-sm text-white/55">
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
