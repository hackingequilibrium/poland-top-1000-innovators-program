import { useEffect } from "react";
import { useLocation } from "react-router-dom";

type Meta = { title: string; description: string };

const SITE = "TOP 1000 Innovators of Poland in Silicon Valley";

const ROUTE_META: Record<string, Meta> = {
  "/hub": {
    title: "Summit Hub — TOP 1000 Innovators Summit II",
    description: "Private participant agenda, workshop assignments, directory and organizer updates for TOP 1000 Summit II.",
  },
  "/speaker-card": {
    title: "Speaker Image Generator | TOP 1000 Summit II",
    description: "Personalized speaker graphics for TOP 1000 Summit II.",
  },
  "/speaker-card-2": {
    title: "Speaker Image Generator | TOP 1000 Summit II",
    description: "Personalized speaker graphics for TOP 1000 Summit II.",
  },
  "/my-card": {
    title: "Make your Summit card | TOP 1000 Summit II",
    description: "Create your personalized TOP 1000 Summit II card as a speaker, participant, volunteer or organizer.",
  },
  "/": {
    title: `${SITE} — Summit II, 14–17 December 2026`,
    description:
      "Summit II brings Poland's leading researchers, innovators and entrepreneurs to Stanford, UC Berkeley, UC San Francisco and Silicon Valley.",
  },
  "/2025": {
    title: `2025 Inaugural Summit — ${SITE}`,
    description:
      "The 2025 inaugural summit: the largest Polish tech and science delegation ever in Silicon Valley.",
  },
  "/2025/program": {
    title: "2025 Summit Program — TOP 1000 Innovators",
    description: "Full day-by-day program of the 2025 inaugural summit.",
  },
  "/2025/workshops": {
    title: "2025 Summit Workshops — TOP 1000 Innovators",
    description: "Workshop tracks, schedules and preparation materials for the 2025 summit.",
  },
  "/2025/lead-session": {
    title: "Lead a Session — TOP 1000 Innovators",
    description: "Propose and lead a session at the TOP 1000 Innovators summit.",
  },
  "/2025/eventify-app": {
    title: "Eventify App — TOP 1000 Innovators",
    description: "Get the Eventify app for the TOP 1000 Innovators summit.",
  },
  "/program": {
    title: "Program — TOP 1000 Innovators",
    description: "Day-by-day summit program.",
  },
  "/workshops": {
    title: "Workshops — TOP 1000 Innovators",
    description: "Workshop tracks, schedules and preparation materials.",
  },
  "/lead-session": {
    title: "Lead a Session — TOP 1000 Innovators",
    description: "Propose and lead a session at the summit.",
  },
  "/eventify-app": {
    title: "Eventify App — TOP 1000 Innovators",
    description: "Get the Eventify app for the summit.",
  },
  "/tickets": {
    title: "Tickets — TOP 1000 Innovators Summit II",
    description: "Purchase your ticket for Summit II, 14–17 December 2026 in Silicon Valley.",
  },
  "/tickets-2": {
    title: "Register for a Ticket — TOP 1000 Innovators Summit II",
    description: "Register for Summit II, 14–17 December 2026: University and Business tickets, invoice sent by email.",
  },
  "/business-ticket-registration": {
    title: "Business Ticket Registration — TOP 1000 Innovators Summit II",
    description:
      "Business ticket registration for Summit II, 14–17 December 2026: bank transfer details and participant information.",
  },
  "/agenda": {
    title: "Agenda — TOP 1000 Innovators Summit II",
    description:
      "Explore the initial Summit II agenda: four days of sessions, speakers and workshops in Silicon Valley, 14–17 December 2026.",
  },
  "/2025/agenda": {
    title: "2025 Summit Agenda — TOP 1000 Innovators",
    description: "Full day-by-day agenda of the 2025 inaugural summit.",
  },
  "/hotels": {
    title: "Accommodation & Travel — TOP 1000 Innovators",
    description:
      "Official Summit hotel, group rates, and transportation details for Summit II, 14–17 December 2026.",
  },
  "/suggest-speaker": {
    title: "Suggest a Speaker — TOP 1000 Innovators",
    description: "Nominate a speaker or workshop leader for Summit II.",
  },
  "/ip-workshop": {
    title: "IP Workshop Sign-Up — TOP 1000 Innovators Summit II",
    description:
      "Sign up for the Intellectual Property workshop with Soody Tronson, Tuesday, December 15, 2026 at Stanford University.",
  },
  "/consent": {
    title: "Media and Poster Publication Consent Form — TOP 1000 Innovators Summit II",
    description:
      "Consent preferences for photography, video, and poster publication at Summit II, December 14–17, 2026.",
  },
  "/partner": {
    title: "Partner With Us — TOP 1000 Innovators",
    description: "Partnership and sponsorship opportunities for Summit II.",
  },
  "/contact": {
    title: "Contact Us — TOP 1000 Innovators",
    description: "Get in touch with the TOP 1000 Innovators summit team.",
  },
  "/sectors": {
    title: "Sectors — TOP 1000 Innovators",
    description: "Impact sectors represented at the summit.",
  },
  "/experts": {
    title: "Experts — TOP 1000 Innovators",
    description: "Experts and mentors supporting the summit.",
  },
  "/rsvp": {
    title: "RSVP — TOP 1000 Innovators",
    description: "Confirm your attendance at the summit.",
  },
  "/guest_rsvp": {
    title: "Guest RSVP — TOP 1000 Innovators",
    description: "Guest attendance confirmation for the summit.",
  },
  "/gala-rsvp": {
    title: "Gala Dinner RSVP — TOP 1000 Innovators Summit II",
    description: "Confirm your attendance at the Summit Gala Dinner on December 15, 2026 at the Stanford Faculty Club.",
  },
  "/unsubscribe": {
    title: "Unsubscribe — TOP 1000 Innovators",
    description: "Manage your email preferences.",
  },
  "/auth": {
    title: "Sign In — TOP 1000 Innovators",
    description: "Sign in to the TOP 1000 Innovators administration area.",
  },
  "/admin": {
    title: "Admin — TOP 1000 Innovators",
    description: "Administration area for the TOP 1000 Innovators summit.",
  },
};

const FALLBACK: Meta = {
  title: `Page Not Found — ${SITE}`,
  description: "The page you are looking for could not be found.",
};

function setMeta(selector: string, attr: "name" | "property", key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

const RouteMeta = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const path = pathname !== "/" && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
    const isHub = path === "/hub" || path.startsWith("/hub/");
    const meta = ROUTE_META[isHub ? "/hub" : path] ?? FALLBACK;

    document.title = meta.title;
    setMeta('meta[name="description"]', "name", "description", meta.description);
    setMeta('meta[property="og:title"]', "property", "og:title", meta.title);
    setMeta('meta[property="og:description"]', "property", "og:description", meta.description);
    setMeta('meta[name="twitter:title"]', "name", "twitter:title", meta.title);
    setMeta('meta[name="twitter:description"]', "name", "twitter:description", meta.description);
    if (isHub || path === "/gala-rsvp" || path === "/speaker-card" || path === "/speaker-card-2" || path === "/my-card") {
      setMeta('meta[name="robots"]', "name", "robots", "noindex, nofollow");
    } else {
      const robots = document.head.querySelector('meta[name="robots"]');
      if (robots?.getAttribute("content") === "noindex, nofollow") robots.remove();
    }

    const url = `${window.location.origin}${path}`;
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = url;
    setMeta('meta[property="og:url"]', "property", "og:url", url);

    const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag;
    if (typeof gtag === "function") {
      gtag("event", "page_view", {
        page_path: path,
        page_location: path === "/gala-rsvp" ? url : window.location.href,
        page_title: meta.title,
      });
    }
  }, [pathname]);

  return null;
};

export default RouteMeta;
