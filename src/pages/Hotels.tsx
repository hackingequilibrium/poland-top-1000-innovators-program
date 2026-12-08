import { Link } from "react-router-dom";
import {
  MapPin,
  Plane,
  Bus,
  CheckCircle2,
  ArrowUpRight,
} from "lucide-react";
import polsvLogo from "@/assets/polsv-logo-color-dark-bg.svg.asset.json";
import hotelPhoto from "@/assets/marriott-waterfront-hd.png.asset.json";

const rateItem = (label: string, value: string, note?: string) => (
  <div className="border border-white/12 bg-[#0a1230]/60 p-4 md:p-5">
    <p className="font-inter text-[10px] uppercase tracking-[0.18em] text-white/55">
      {label}
    </p>
    <p className="mt-1.5 font-inter font-medium text-base md:text-lg">{value}</p>
    {note ? (
      <p className="font-inter font-extralight text-[11px] text-white/60">{note}</p>
    ) : null}
  </div>
);

const hotelOption = (o: {
  badge: string;
  badgeClass: string;
  name: string;
  place: string;
  text: string;
  cta: string;
  href: string;
  primary: boolean;
}) => (
  <div className="rounded-xl border border-white/15 bg-[#0a1230]/60 p-6 md:p-8">
    <span className={`inline-block rounded-full border px-3 py-1 font-inter text-[10px] uppercase tracking-[0.15em] ${o.badgeClass}`}>
      {o.badge}
    </span>
    <h2 className="mt-3 font-inter font-bold text-lg md:text-xl tracking-tight">{o.name}</h2>
    <p className="mt-2 flex items-start gap-2 font-inter font-extralight text-sm text-white/60">
      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-summit-accent" />
      <span>{o.place}</span>
    </p>
    <p className="mt-3 font-inter font-extralight text-sm md:text-base leading-relaxed text-white/70">
      {o.text}
    </p>
    <a
      href={o.href}
      target="_blank"
      rel="noopener noreferrer"
      className={`group mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-full transition-colors duration-300 ${
        o.primary
          ? "bg-white text-[#0B1A3F] hover:bg-white/85"
          : "border border-white/30 text-white hover:bg-white/10"
      }`}
    >
      <span className="font-inter text-base font-medium tracking-wide">{o.cta}</span>
      <ArrowUpRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
    </a>
  </div>
);

const Hotels = () => {
  return (
    <div className="min-h-screen flex flex-col bg-[#0B1A3F] text-white font-sans">
      <header className="px-6 md:px-12 lg:px-[100px] pt-8 pb-6">
        <div className="max-w-[900px] mx-auto flex flex-col items-center text-center gap-4">
          <Link to="/">
            <img src={polsvLogo.url} alt="PolSV" className="h-20 md:h-28 w-auto" />
          </Link>
          <Link
            to="/"
            className="group inline-flex items-center gap-2 font-inter font-light text-sm text-white/60 hover:text-white transition-colors"
          >
            <span className="transition-transform group-hover:-translate-x-1">←</span>
            Back to main site
          </Link>
        </div>
      </header>

      <main className="flex-1 px-4 md:px-12 lg:px-[100px] pb-16">
        <div className="max-w-[720px] mx-auto">
          {/* ============ Hotel card ============ */}
          <section className="overflow-hidden rounded-2xl border border-white/15 bg-[#0d1b45] shadow-[0_30px_80px_-40px_rgba(0,0,0,0.9)]">
            {/* Photo */}
            <img
              src={hotelPhoto.url}
              alt="Hotels near San Francisco International Airport"
              className="h-60 w-full object-cover md:h-80"
            />

            {/* Header */}
            <div className="px-6 md:px-10 pt-8 pb-8">
              <p className="font-inter text-[11px] uppercase tracking-[0.2em] text-white/60">
                Top 1000 Innovators of Poland in Silicon Valley
              </p>
              <h1 className="mt-3 font-inter font-extrabold text-2xl md:text-3xl uppercase tracking-tight">
                Accommodation &amp; Travel
              </h1>
              <p className="mt-4 max-w-[640px] font-inter font-extralight text-sm md:text-base leading-relaxed text-white/70">
                The TOP 1000 group rate at the San Francisco Airport Marriott Waterfront is now
                fully booked. Here are two easy options for staying near fellow attendees.
              </p>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {rateItem("Summit dates", "December 14–17, 2026")}
                {rateItem(
                  "Location",
                  "Near SFO",
                  "Transportation to the venues departs from the Marriott Waterfront",
                )}
              </div>

              <hr className="my-8 border-white/10" />

              {hotelOption({
                badge: "Recommended alternative",
                badgeClass: "border-[#3661F6]/40 bg-[#3661F6]/15 text-summit-accent",
                name: "The Westin San Francisco Airport",
                place: "Millbrae, California · A short walk from the Marriott Waterfront",
                text: "Please check availability and rates directly with the hotel. Summit transportation departs from the Marriott Waterfront, a short walk from the Westin.",
                cta: "View the Westin",
                href: "https://www.marriott.com/en-us/hotels/sfowi-the-westin-san-francisco-airport/overview/",
                primary: true,
              })}

              <div className="mt-6">
                {hotelOption({
                  badge: "Group rate fully booked",
                  badgeClass: "border-white/20 bg-white/5 text-white/60",
                  name: "San Francisco Airport Marriott Waterfront",
                  place: "Burlingame, California · Near San Francisco International Airport (SFO)",
                  text: "Rooms may still be available at Marriott's standard rates (without the TOP 1000 discount).",
                  cta: "Book at the Marriott",
                  href: "https://www.marriott.com/en-us/hotels/sfoap-san-francisco-airport-marriott-waterfront/overview/",
                  primary: false,
                })}
              </div>
              <p className="mt-4 text-center font-inter font-extralight text-xs text-white/60">
                Reservations are managed directly by each hotel.
              </p>
            </div>
          </section>

          {/* ============ Transportation ============ */}
          <section className="mt-14 px-2 md:px-6">
            <h2 className="font-inter font-extrabold text-xl md:text-2xl uppercase tracking-tight">
              Transportation
            </h2>

            <div className="mt-6 flex items-start gap-4">
              <Plane className="mt-1 h-5 w-5 shrink-0 text-summit-accent" />
              <div>
                <h3 className="font-inter font-semibold text-sm md:text-base uppercase tracking-tight">
                  Airport → Hotel
                </h3>
                <p className="mt-2 font-inter font-extralight text-sm leading-relaxed text-white/70">
                  Both hotels are near San Francisco International Airport (SFO). The San
                  Francisco Airport Marriott Waterfront operates an airport shuttle; please
                  check directly with the hotel for availability and operating hours. For the
                  Westin San Francisco Airport, please check with that hotel.
                </p>
              </div>
            </div>

            <hr className="my-6 border-white/10" />

            <div className="flex items-start gap-4">
              <Bus className="mt-1 h-5 w-5 shrink-0 text-summit-accent" />
              <div>
                <h3 className="font-inter font-semibold text-sm md:text-base uppercase tracking-tight">
                  Hotel → Summit Venues
                </h3>
                <p className="mt-2 font-inter font-extralight text-sm leading-relaxed text-white/70">
                  <span className="font-semibold text-summit-foreground">
                    Transportation to the Summit venues departs from the San Francisco Airport
                    Marriott Waterfront.
                  </span>{" "}
                  The Summit takes place across multiple locations:
                </p>
                <ul className="mt-2 space-y-1.5 font-inter font-extralight text-sm text-white/70">
                  {[
                    "December 14: UC San Francisco",
                    "December 15: Stanford University",
                    "December 16: UC Berkeley",
                    "December 17: Computer History Museum, Mountain View",
                  ].map((line) => (
                    <li key={line} className="flex gap-2">
                      <span className="shrink-0">·</span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 font-inter font-extralight text-sm leading-relaxed text-white/70">
                  If you are staying at the Westin San Francisco Airport, please allow time to
                  walk to the Marriott Waterfront for pickup. The two hotels are a short walk
                  apart.
                </p>
                <p className="mt-2 font-inter font-extralight text-sm leading-relaxed text-white/70">
                  Transportation arrangements between the Marriott Waterfront and the Summit
                  venues will be communicated to registered participants.
                </p>
              </div>
            </div>
          </section>

          {/* ============ Why stay ============ */}
          <section className="mt-14 px-2 md:px-6">
            <h2 className="font-inter font-extrabold text-xl md:text-2xl uppercase tracking-tight">
              Why Stay Near SFO?
            </h2>
            <ul className="mt-6 space-y-4">
              {[
                "Stay alongside fellow participants, speakers, and organizers",
                "Both hotels are a short walk apart, close to fellow attendees",
                "Summit transportation departs from the Marriott Waterfront",
                "Convenient location near SFO",
                "Make the most of informal networking opportunities",
              ].map((text) => (
                <li
                  key={text}
                  className="flex items-start gap-3 font-inter font-extralight text-sm md:text-base text-white/80"
                >
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-summit-accent" />
                  <span>{text}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>

      <footer className="px-6 md:px-12 lg:px-[100px] pb-10 text-[11px] text-white/30 tracking-wide">
        <Link to="/" className="hover:text-white transition-colors">
          Back to home
        </Link>
        <span className="mx-2">|</span>
        <Link to="/tickets-2" className="hover:text-white transition-colors">
          Tickets
        </Link>
        <span className="mx-2">|</span>
        <Link to="/contact" className="hover:text-white transition-colors">
          Contact us
        </Link>
      </footer>
    </div>
  );
};

export default Hotels;
