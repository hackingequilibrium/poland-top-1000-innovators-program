import { Link } from "react-router-dom";
import { MapPin, CalendarDays } from "lucide-react";
import bokehVideo from "@/assets/hero-2026.mp4.asset.json";
import privacyPolicy from "@/assets/Privacy_Policy.pdf.asset.json";
import {
  AboutSection,
  FocusAreasSection,
  SpeakersSection,
  WhySection,
  VenuesSection,
  ProgramSection,
  CommunityDaySection,
  PreviousSummitSection,
  TicketsSection,
  TravelSection,
  PartnersSection,
  FinalCtaSection,
} from "@/components/top1000/Sections";
import TopNav from "@/components/top1000/TopNav";
import { SHOW_TRAVEL_AND_STAY } from "@/lib/featureFlags";


const Index2026 = () => {


  return (
    <div className="font-inter-page w-full font-sans text-white bg-[#0a0a1a]">
      {/* ---------- 1. HERO ---------- */}
      <div className="lg:min-h-[100svh] w-full flex flex-col lg:flex-row relative overflow-hidden bg-black">
        <video
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          ref={(el) => {
            if (el) el.playbackRate = 0.5;
          }}
          className="absolute inset-0 w-full h-full object-cover z-0"
        >
          <source src={bokehVideo.url} type="video/mp4" />
        </video>

        <div className="absolute inset-0 bg-[#0a0a1a]/35 z-10" />
        <div
          className="absolute inset-0 z-10 pointer-events-none"
          style={{ background: "radial-gradient(circle at 50% 40%, transparent 0%, #0a0a1a 85%)" }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-48 z-10 pointer-events-none"
          style={{ background: "linear-gradient(to bottom, transparent 0%, #0B1A3F 100%)" }}
        />

        <TopNav />

        {/* All hero content on the left */}

        <div className="relative z-20 w-full lg:w-3/5 flex flex-col justify-start lg:justify-center pt-24 md:pt-16 pb-12 px-10 md:p-16">
          <a href="https://www.polsv.org" className="relative z-10 flex items-center gap-4">
            <img
              src="/assets/polsv-logo-color-dark-bg.svg"
              alt="PolSV"
              className="h-28 md:h-32 lg:h-40 w-auto"
            />
          </a>

          <div className="relative z-10 mt-8">
            <h1 className="font-display text-white leading-[0.88] tracking-tight uppercase">
              <span className="block text-4xl md:text-5xl lg:text-6xl font-bold">TOP 1000</span>
              <span className="block text-4xl md:text-5xl lg:text-6xl font-bold">Innovators</span>
              <span className="block mt-2 text-xl md:text-2xl lg:text-3xl font-bold">
                Of Poland in <span className="whitespace-nowrap">Silicon Valley</span>
              </span>
            </h1>
            <div className="mt-5">
              <span className="inline-block rounded-none px-6 py-3 text-sm md:text-base uppercase tracking-[0.05em] bg-[#C70828] border border-[#C70828] text-white">
                Summit II
              </span>
            </div>

            {/* Venue / Date */}
            <div className="mt-6 space-y-2">
              <div className="flex items-center gap-2 text-white text-base md:text-lg lg:text-xl font-extralight">
                <MapPin className="h-5 w-5 shrink-0 text-white" />
                <span>Stanford University · UC San Francisco · UC&nbsp;Berkeley · Silicon Valley</span>
              </div>
              <div className="flex items-center gap-2 text-white text-base md:text-lg lg:text-xl font-extralight">
                <CalendarDays className="h-5 w-5 shrink-0 text-white" />
                <span>14-17 December 2026</span>
              </div>
            </div>
          </div>







          {/* CTAs */}
          <div className="relative z-10 mt-10 flex flex-col sm:flex-row gap-4">
            <Link
              to="/tickets-2"
              className="group flex items-center justify-between gap-10 h-14 px-6 border border-[#3661F6] bg-[#3661F6] transition-colors duration-300 hover:bg-[#2a4fd4] hover:border-[#2a4fd4]"
            >
              <span className="text-base font-medium tracking-wide text-white">
                Get a Ticket
              </span>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-white"
              >
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </Link>


            <a
              href="/partner"
              className="group flex items-center justify-between gap-10 h-14 px-6 border border-white/70 bg-transparent transition-colors duration-300 hover:bg-white"
            >
              <span className="text-base font-medium tracking-wide text-white transition-colors duration-300 group-hover:text-[#0A0A0A]">
                Partner With Us
              </span>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-white transition-colors duration-300 group-hover:text-[#0A0A0A]"
              >
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </a>
          </div>



        </div>

      </div>

      {/* ---------- 2-11 ---------- */}
      <AboutSection />
      <FocusAreasSection />
      <SpeakersSection />
      <WhySection />
      <VenuesSection />
      <ProgramSection />
      <CommunityDaySection />
      <PreviousSummitSection />
      <TicketsSection />
      {SHOW_TRAVEL_AND_STAY && <TravelSection />}

      <FinalCtaSection />
      <PartnersSection />

      <footer className="navy-band-footer px-6 md:px-12 lg:px-24 pt-24 pb-12 text-[11px] text-white/45 tracking-wide text-center">
        Organized by the Poland in Silicon Valley Center for Science, Innovation, and Entrepreneurship
        (PolSV).
        <div className="mt-2">
          <a
            href="https://www.polsv.org"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-white transition-colors"
          >
            www.polsv.org
          </a>
          <span className="mx-2">|</span>
          <Link to="/hub" className="font-medium text-white hover:underline">
            Participant Hub
          </Link>
          <span className="mx-2">|</span>
          <Link to="/contact" className="hover:text-white transition-colors">
            Contact us
          </Link>
          <span className="mx-2">|</span>
          <a
            href={privacyPolicy.url}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-white transition-colors"
          >
            Privacy Policy
          </a>
        </div>
      </footer>
    </div>
  );
};

export default Index2026;
