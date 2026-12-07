import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { SHOW_TRAVEL_AND_STAY } from "@/lib/featureFlags";

const linkClass =
  "font-inter font-light text-sm md:text-base text-white/70 hover:text-white transition-colors whitespace-nowrap";

const TopNav = () => {
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <nav className="fixed inset-x-0 top-0 z-40 flex justify-end px-4 md:px-10 pt-3 md:pt-5 pointer-events-none">
      <div
        className={`pointer-events-auto flex items-center gap-x-5 md:gap-x-8 rounded-full border px-5 py-2 md:px-7 md:py-2.5 transition-all duration-300 ${
          scrolled
            ? "border-white/20 bg-[#0B1A3F]/70 backdrop-blur-xl"
            : "border-white/10 bg-transparent"
        }`}
      >
        <Link to={pathname === "/" ? "#speakers" : "/#speakers"} className={linkClass}>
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
        <Link to="/tickets-2" className={linkClass}>
          Get a Ticket
        </Link>
      </div>
    </nav>
  );
};

export default TopNav;
