import type { CSSProperties, ReactNode } from "react";
import polsvLogo from "@/assets/polsv-logo-color-dark-bg.svg.asset.json";

export type LayoutId = "square" | "wide" | "story" | "group";
export const LAYOUT_SIZES: Record<LayoutId, { w: number; h: number; label: string }> = {
  square: { w: 1080, h: 1080, label: "Square · 1080×1080" },
  wide: { w: 1200, h: 675, label: "Wide · 1200×675" },
  story: { w: 1080, h: 1920, label: "Story · 1080×1920" },
  group: { w: 1080, h: 1080, label: "Group · 1080×1080" },
};

export const ACCENTS = {
  blue: { label: "Summit blue", value: "hsl(var(--summit-accent))" },
  red: { label: "Polish red", value: "hsl(var(--speaker-card-accent))" },
  mono: { label: "Mono", value: "hsl(var(--summit-foreground))" },
} as const;
export type AccentId = keyof typeof ACCENTS;

export const EVENT = {
  name: "TOP 1000 Summit II",
  dates: "December 14–17, 2026",
  place: "Silicon Valley",
};

export type Person = { name: string; role: string; org: string; image: string };
export type CardProps = { person: Person; people: Person[]; headline: string; accent: AccentId };

const bg = "hsl(var(--summit-background))";
const bgClear = "hsl(var(--summit-background) / 0)";
const fg = "hsl(var(--summit-foreground))";
const muted = "hsl(var(--summit-muted))";
const surface = "hsl(var(--summit-surface))";

const base: CSSProperties = {
  position: "relative",
  overflow: "hidden",
  background: bg,
  color: fg,
  fontFamily: '"Inter", ui-sans-serif, system-ui, sans-serif',
};

const DotGrid = ({ style }: { style: CSSProperties }) => (
  <div
    style={{
      position: "absolute",
      backgroundImage: `radial-gradient(${muted} 1.5px, transparent 1.6px)`,
      backgroundSize: "22px 22px",
      opacity: 0.18,
      ...style,
    }}
  />
);

const Brand = ({ scale = 1, accent }: { scale?: number; accent: string }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 18 * scale }}>
    <img src={polsvLogo.url} alt="PolSV" crossOrigin="anonymous" style={{ height: 96 * scale, width: "auto", alignSelf: "flex-start" }} />
    <div>
      <div style={{ fontSize: 44 * scale, fontWeight: 800, letterSpacing: "-0.02em", lineHeight: 1 }}>{EVENT.name}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 14 * scale, marginTop: 14 * scale, fontSize: 22 * scale, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase" }}>
        <span style={{ color: accent }}>{EVENT.dates}</span>
        <span style={{ width: 28 * scale, height: 2, background: muted, opacity: 0.5 }} />
        <span style={{ color: muted }}>{EVENT.place}</span>
      </div>
    </div>
  </div>
);

const NameBlock = ({ person, accent, size }: { person: Person; accent: string; size: number }) => (
  <div>
    <div style={{ fontSize: size, fontWeight: 800, lineHeight: 0.98, letterSpacing: "-0.02em", textTransform: "uppercase" }}>{person.name}</div>
    {person.role && <div style={{ marginTop: size * 0.32, fontSize: size * 0.36, fontWeight: 500, lineHeight: 1.25, color: accent }}>{person.role}</div>}
    {person.org && <div style={{ marginTop: 6, fontSize: size * 0.36, fontWeight: 500, lineHeight: 1.25, color: accent, opacity: 0.85 }}>{person.org}</div>}
  </div>
);

// Shrinks the name so its longest word fits the column (uppercase Inter 800 ≈ 0.72em per letter).
const fit = (name: string, max: number, width: number) => {
  const longest = Math.max(...name.split(/\s+/).map((w) => w.length), 1);
  return Math.min(max, Math.floor(width / (longest * 0.72)));
};

const Photo = ({ src, style }: { src: string; style: CSSProperties }) =>
  src ? (
    <img src={src} alt="" crossOrigin="anonymous" style={{ objectFit: "cover", objectPosition: "center top", ...style }} />
  ) : (
    <div style={{ background: surface, ...style }} />
  );

const Kicker = ({ children, accent, size = 22 }: { children: ReactNode; accent: string; size?: number }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: size, fontWeight: 600, letterSpacing: "0.14em", textTransform: "uppercase", color: muted }}>
    <span style={{ width: 10, height: 10, borderRadius: 999, background: accent }} />
    {children}
  </div>
);

export const SquareCard = ({ person, headline, accent }: CardProps) => {
  const organization = person.org || person.role.split("|")[0].split(",").slice(1).join(",").trim() || person.role;
  return (
    <div className={`speaker-square speaker-square--${accent}`}>
      <header className="speaker-square-header">
        <div className="speaker-square-brand">
          <img src={polsvLogo.url} alt="PolSV" crossOrigin="anonymous" />
          <span>Poland in Silicon Valley Center<br />for Science, Innovation, and Entrepreneurship</span>
        </div>
        <div className="speaker-square-badge"><span />{headline.replace(/\s+at$/i, "")}</div>
      </header>
      <div className="speaker-square-event">
        <p className="speaker-square-eyebrow">II Summit</p>
        <h2 className="font-display">Top 1000<br />Innovators</h2>
        <p className="speaker-square-subtitle">of Poland in Silicon Valley</p>
      </div>
      <div className="speaker-square-photo">
        {person.image && <img src={person.image} alt={person.name} crossOrigin="anonymous" />}
      </div>
      <div className="speaker-square-person">
        <span className="speaker-square-rule" />
        <div className="speaker-square-name font-display" style={{ fontSize: fit(person.name, 54, 500) }}>
          {person.name.split(/\s+/).map((word, index) => <span key={index}>{word}{" "}</span>)}
        </div>
        {organization && <p className="speaker-square-organization">{organization}</p>}
      </div>
      <footer className="speaker-square-footer">
        <div className="speaker-square-date font-display">Dec 14–17</div>
        <div>Stanford University<br />UC San Francisco</div>
        <div>UC Berkeley<br />Computer History Museum</div>
      </footer>
    </div>
  );
};

export const WideCard = ({ person, headline, accent }: CardProps) => {
  const a = ACCENTS[accent].value;
  return (
    <div style={{ ...base, width: 1200, height: 675 }}>
      <DotGrid style={{ left: 0, bottom: 0, width: 360, height: 180 }} />
      <Photo src={person.image} style={{ position: "absolute", right: 0, top: 0, width: 520, height: 675 }} />
      <div style={{ position: "absolute", right: 260, top: 0, width: 260, height: 675, background: `linear-gradient(to right, ${bg}, ${bgClear})` }} />
      <div style={{ position: "absolute", right: 0, top: 0, width: 520, height: 6, background: a }} />
      <div style={{ position: "absolute", left: 72, top: 64 }}><Brand scale={0.8} accent={a} /></div>
      <div style={{ position: "absolute", left: 72, top: 300, width: 560 }}><NameBlock person={person} accent={a} size={fit(person.name, 58, 560)} /></div>
      <div style={{ position: "absolute", left: 72, bottom: 60 }}><Kicker accent={a} size={18}>{headline}</Kicker></div>
    </div>
  );
};

export const StoryCard = ({ person, headline, accent }: CardProps) => {
  const a = ACCENTS[accent].value;
  return (
    <div style={{ ...base, width: 1080, height: 1920 }}>
      <DotGrid style={{ right: 0, top: 0, width: 480, height: 360 }} />
      <div style={{ position: "absolute", left: 90, top: 170, right: 90 }}>
        <Kicker accent={a} size={26}>{headline}</Kicker>
        <div style={{ marginTop: 30, fontSize: 92, fontWeight: 800, letterSpacing: "-0.03em", lineHeight: 1 }}>{EVENT.name}</div>
      </div>
      <Photo src={person.image} style={{ position: "absolute", left: 90, top: 480, width: 900, height: 760, borderRadius: 48 }} />
      <div style={{ position: "absolute", left: 90, top: 480, width: 140, height: 8, background: a, borderRadius: 4, transform: "translateY(-28px)" }} />
      <div style={{ position: "absolute", left: 90, top: 1300, right: 90 }}><NameBlock person={person} accent={a} size={fit(person.name, 80, 900)} /></div>
      <div style={{ position: "absolute", left: 90, right: 90, bottom: 130, display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: `1px solid hsl(var(--summit-muted) / 0.3)`, paddingTop: 40 }}>
        <img src={polsvLogo.url} alt="PolSV" crossOrigin="anonymous" style={{ height: 110 }} />
        <div style={{ textAlign: "right", fontSize: 26, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase" }}>
          <div style={{ color: a }}>{EVENT.dates}</div>
          <div style={{ color: muted, marginTop: 6 }}>{EVENT.place}</div>
        </div>
      </div>
    </div>
  );
};

export const GroupCard = ({ people, headline, accent }: CardProps) => {
  const a = ACCENTS[accent].value;
  const rows = 4;
  const tiles: (Person | "accent" | "empty")[] = [...people.slice(0, 8)];
  const filler: ("accent" | "empty")[] = ["empty", "accent", "empty", "empty", "accent", "empty", "empty", "empty"];
  let i = 0;
  while (tiles.length < rows * 2) tiles.push(filler[i++ % filler.length]);
  const size = 222;
  const gap = 20;
  return (
    <div style={{ ...base, width: 1080, height: 1080 }}>
      <div style={{ position: "absolute", left: 80, top: 90, width: 440 }}>
        <img src={polsvLogo.url} alt="PolSV" crossOrigin="anonymous" style={{ height: 90 }} />
        <div style={{ marginTop: 60, fontSize: 74, fontWeight: 800, lineHeight: 1.02, letterSpacing: "-0.03em" }}>{headline}</div>
        <div style={{ marginTop: 26, fontSize: 30, fontWeight: 600, color: a }}>{EVENT.name}</div>
      </div>
      <div style={{ position: "absolute", left: 80, bottom: 90, fontSize: 24, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", lineHeight: 1.6 }}>
        <div style={{ color: fg }}>{EVENT.dates}</div>
        <div style={{ color: muted }}>{EVENT.place}</div>
      </div>
      <div style={{ position: "absolute", right: 56, top: 46, display: "grid", gridTemplateColumns: `repeat(2, ${size}px)`, gap }}>
        {tiles.map((t, idx) =>
          typeof t === "string" ? (
            <div key={idx} style={{ width: size, height: size, borderRadius: 26, background: t === "accent" ? a : surface, opacity: t === "accent" ? 0.9 : 1 }} />
          ) : (
            <div key={idx} style={{ position: "relative", width: size, height: size, borderRadius: 26, overflow: "hidden", background: surface }}>
              <Photo src={t.image} style={{ width: size, height: size }} />
              <div style={{ position: "absolute", inset: 0, background: `linear-gradient(to top, ${bg} 0%, ${bgClear} 55%)` }} />
              <div style={{ position: "absolute", left: 16, right: 12, bottom: 14, fontSize: 19, fontWeight: 700, lineHeight: 1.1 }}>{t.name}</div>
            </div>
          ),
        )}
      </div>
    </div>
  );
};

export const LAYOUTS: Record<LayoutId, (p: CardProps) => JSX.Element> = {
  square: SquareCard,
  wide: WideCard,
  story: StoryCard,
  group: GroupCard,
};
