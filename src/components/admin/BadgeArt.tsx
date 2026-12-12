import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { QRCodeSVG } from "qrcode.react";
import logo from "@/assets/polsv-badge-logo-clean.svg.asset.json";
import backLogos from "@/assets/summit-badge-back-logos.png.asset.json";
import katowiceLogo from "@/assets/katowice-badge-english.png.asset.json";
import { BADGE_HEIGHT, BADGE_WIDTH, HUB_URL, SITE_URL, badgeBand, badgeGroupNumber } from "@/lib/badgeDesign";
import type { SummitBadge } from "@/lib/summitBadges";

export { BADGE_HEIGHT, BADGE_WIDTH };

/** A badge is 4.3 × 6 in: 412.8 × 576 CSS px. The approved 384 px artwork stays centered, without stretching. */
const ART_WIDTH = 384;
const ART_OFFSET = (BADGE_WIDTH - ART_WIDTH) / 2;
const centered = (left: number) => left + ART_OFFSET;

const NAVY = "#0B1B3F";
const RED = "#DA2F35";
const DISPLAY = '"Exo 2", Inter, sans-serif';
const card: CSSProperties = { position: "relative", width: BADGE_WIDTH, height: BADGE_HEIGHT, overflow: "hidden", background: "#fff", color: NAVY, fontFamily: "Inter, sans-serif", textAlign: "left", lineHeight: 1.2 };
const at = (left: number, top: number, extra: CSSProperties = {}): CSSProperties => ({ position: "absolute", left, top, ...extra });
/** The logo and the "Summit II" tag share this width, so the title and the date line start at the same point. */
const MARK = 78;

/** One line that shrinks until it fits the badge width, so long names are never cut off. */
function FitLine({ text, size, min, style }: { text: string; size: number; min: number; style?: CSSProperties }) {
  const box = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const fit = () => {
      if (!box.current || !line.current) return;
      let next = size;
      box.current.style.fontSize = `${next}px`;
      while (line.current.offsetWidth > box.current.clientWidth && next > min) { next -= 1; box.current.style.fontSize = `${next}px`; }
    };
    fit();
    let live = true;
    void document.fonts?.ready.then(() => { if (live) fit(); });
    return () => { live = false; };
  }, [text, size, min]);
  return <div ref={box} style={{ whiteSpace: "nowrap", fontSize: size, ...style }}><span ref={line} style={{ display: "inline-block" }}>{text}</span></div>;
}

const clamp = (lines: number): CSSProperties => ({ display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: lines, overflow: "hidden" });

type FrontBadge = Pick<SummitBadge, "first_name" | "last_name" | "organization" | "title" | "badge_type" | "workshop_group">;

/** Front of a badge. `link` is the person's Hub profile; without it no QR code is printed. */
export function BadgeFront({ badge, link, unlabelled = false }: { badge: FrontBadge; link: string | null; unlabelled?: boolean }) {
  const band = badgeBand(badge.badge_type, unlabelled);
  const group = badgeGroupNumber(badge.workshop_group);
  const first = badge.first_name.trim();
  const last = badge.last_name.trim();
  // A long title plus a long organization shrink a little so they never run into the QR code or the group box.
  const block = useRef<HTMLDivElement>(null);
  const details = useRef<HTMLDivElement>(null);
  const limit = link || group ? 194 : 340;
  useLayoutEffect(() => {
    const fit = () => {
      if (!block.current || !details.current) return;
      let next = 15;
      details.current.style.fontSize = `${next}px`;
      while (block.current.offsetHeight > limit && next > 11) { next -= 0.5; details.current.style.fontSize = `${next}px`; }
    };
    fit();
    let live = true;
    void document.fonts?.ready.then(() => { if (live) fit(); });
    return () => { live = false; };
  }, [first, last, badge.title, badge.organization, limit]);
  return <div style={card}>
    <div style={at(0, 0, { width: BADGE_WIDTH, height: 161, background: NAVY, borderBottom: `5px solid ${RED}`, boxSizing: "content-box" })}>
      <img src={logo.url} alt="" width={MARK} height={MARK} style={at(centered(26), 26)} />
      <div style={at(centered(26 + MARK + 10), 32, { color: "#fff", fontFamily: DISPLAY, textTransform: "uppercase" })}>
        <div style={{ fontSize: 23.5, fontWeight: 900, lineHeight: "25px" }}>Top 1000<br />Innovators</div>
        <div style={{ marginTop: 3, fontSize: 10.2, fontWeight: 800, lineHeight: "13px" }}>of Poland in Silicon Valley</div>
      </div>
      <div style={at(centered(26), 116, { display: "flex", alignItems: "center", gap: 10, height: 23, textTransform: "uppercase", whiteSpace: "nowrap" })}>
        <span style={{ display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, width: MARK, height: 23, background: RED, color: "#fff", fontSize: 11, fontWeight: 800, letterSpacing: "0.07em" }}>Summit II</span>
        <span style={{ color: "#C9D4F0", fontSize: 12, fontWeight: 700, letterSpacing: "0.04em" }}>Dec 14–17, 2026 · Silicon Valley</span>
      </div>
    </div>

    <div style={at(centered(26), 166, { width: 332, height: 348 })}>
      <div ref={block} style={{ paddingTop: 22 }}>
        {first && <FitLine text={first} size={56} min={24} style={{ fontWeight: 800, lineHeight: 1.08, letterSpacing: "-0.01em" }} />}
        {last && <FitLine text={last} size={39} min={18} style={{ fontWeight: 800, lineHeight: 1.05, letterSpacing: "-0.01em" }} />}
        <div ref={details} style={{ paddingTop: 11, fontSize: 15, lineHeight: 1.4 }}>
          {badge.title.trim() && <div style={{ ...clamp(2), color: "#2B3A5C" }}>{badge.title.trim()}</div>}
          {badge.organization.trim() && <div style={{ ...clamp(2), marginTop: 1, fontWeight: 700, whiteSpace: "pre-line" }}>{badge.organization.trim()}</div>}
        </div>
      </div>
      {group && <div style={at(0, 261, { width: 200 })}>
        <div style={{ fontSize: 10.3, fontWeight: 700, letterSpacing: "0.12em", color: "#5B6478" }}>WORKSHOP GROUP</div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 6 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 51, height: 51, boxSizing: "border-box", border: `1.5px solid ${NAVY}`, borderRadius: 10, background: "#EEF2FA", fontFamily: DISPLAY, fontSize: 26, fontWeight: 800 }}>{group}</div>
          <div style={{ fontSize: 11.5, lineHeight: "16px", color: "#2B3A5C" }}>Rooms and times<br />in your Hub agenda</div>
        </div>
      </div>}
      {link && <div style={at(221.5, 202, { width: 110, textAlign: "center" })}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 110, height: 110, boxSizing: "border-box", border: "1px solid #CFD6E6", borderRadius: 10, background: "#fff" }}>
          <QRCodeSVG value={link} size={94} fgColor={NAVY} level="M" />
        </div>
        <div style={{ marginTop: 6, fontSize: 10.2, fontWeight: 800, letterSpacing: "0.05em", whiteSpace: "nowrap" }}>SCAN TO CONNECT</div>
      </div>}
    </div>

    <div style={at(0, 514, { width: BADGE_WIDTH, height: 62, display: "flex", alignItems: "center", justifyContent: "center", background: band.color, color: "#fff" })}>
      <div style={{ width: 340, textAlign: "center" }}><FitLine text={band.label.toUpperCase()} size={27} min={12} style={{ fontFamily: DISPLAY, fontWeight: 800, letterSpacing: "0.14em", lineHeight: 1 }} /></div>
    </div>
  </div>;
}

const linkCard = (left: number): CSSProperties => at(left, 92.5, { width: 164, height: 137, boxSizing: "border-box", border: "1px solid #CFD6E6", borderRadius: 12, textAlign: "center", paddingTop: 10 });

/** Back of a badge: the same for everyone. */
export function BadgeBack() {
  return <div style={card}>
    <div style={at(0, 0, { width: BADGE_WIDTH, height: 76, background: NAVY, borderBottom: `4px solid ${RED}`, boxSizing: "content-box" })}>
      <img src={logo.url} alt="" width={40} height={40} style={at(centered(17), 25)} />
      <div style={at(centered(68), 29, { color: "#fff" })}>
        <div style={{ fontFamily: DISPLAY, fontSize: 18, fontWeight: 800, lineHeight: "20px" }}>Your Summit links</div>
        <div style={{ fontSize: 10.5, lineHeight: "14px", color: "#C9D4F0" }}>Scan with your phone camera</div>
      </div>
    </div>
    {[{ left: 22.5, url: HUB_URL, title: "Participant Hub" }, { left: 197.5, url: SITE_URL, title: "Summit website" }].map((item) => <div key={item.url} style={linkCard(centered(item.left))}>
      <QRCodeSVG value={item.url} size={80} fgColor={NAVY} level="M" style={{ display: "block", margin: "0 auto" }} />
      <div style={{ marginTop: 4, fontSize: 12.5, fontWeight: 700, lineHeight: "17px" }}>{item.title}</div>
      <div style={{ marginTop: 2, fontSize: 10, fontWeight: 700, lineHeight: "15px", color: "#1E4FA3" }}>{item.url.replace("https://", "")}</div>
    </div>)}
    <img src={backLogos.url} alt="Honorary patronage, sponsors and partners" width={ART_WIDTH} height={307} style={at(ART_OFFSET, 235)} />
    <div style={at(centered(195), 460.5, { width: 81.5, height: 36, background: "#fff", display: "flex", alignItems: "center", justifyContent: "center" })}>
      <img src={katowiceLogo.url} alt="Katowice for a change" style={{ width: 78, height: 30, objectFit: "contain" }} />
    </div>
    <div style={at(0, 546, { width: BADGE_WIDTH, height: 30, display: "flex", alignItems: "center", justifyContent: "center", background: NAVY, color: "#fff", fontSize: 11, fontWeight: 700, letterSpacing: "0.07em" })}>POLSV.ORG · TOP1000.POLSV.ORG</div>
  </div>;
}
