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
  red: { label: "Red", value: "hsl(var(--speaker-card-accent))" },
  mono: { label: "Mono", value: "hsl(var(--summit-foreground))" },
} as const;
export type AccentId = keyof typeof ACCENTS;

export const EVENT = {
  name: "TOP 1000 Summit II",
  dates: "December 14–17, 2026",
  place: "Silicon Valley",
};

export type Person = { name: string; org: string; image: string };
export type CardProps = { person: Person; people: Person[]; headline: string; accent: AccentId };

// Shrinks the name so its longest word fits the column (uppercase Inter 800 ≈ 0.72em per letter).
const fit = (name: string, max: number, width: number) => {
  const longest = Math.max(...nameLines(name).map((w) => w.length), 1);
  return Math.min(max, Math.floor(width / (longest * 0.72)));
};

// Speaker lists store "Title, Organization | extra detail"; the card shows the organization only.
export const organizationFromRole = (role: string) => {
  const first = role.split("|")[0];
  const afterComma = first.split(",").slice(1).join(",").trim();
  if (afterComma) return afterComma;
  const at = first.match(/\bat\s+([A-Z][^|,]+)/);
  return at ? at[1].trim() : "";
};

const CardHeader = ({ headline, className = "" }: { headline: string; className?: string }) => (
  <header className={`speaker-square-header ${className}`}>
    <div className="speaker-square-brand">
      <img src={polsvLogo.url} alt="PolSV" crossOrigin="anonymous" />
    </div>
    <div className="speaker-square-badge"><span />{headline.replace(/\s+at$/i, "")}</div>
  </header>
);

const EventBlock = ({ className = "" }: { className?: string }) => (
  <div className={`speaker-square-event ${className}`}>
    <h2>TOP 1000<br />INNOVATORS</h2>
    <p className="speaker-square-subtitle">OF POLAND IN <span>SILICON VALLEY</span></p>
    <p className="speaker-square-eyebrow">II Summit</p>
  </div>
);

const PersonBlock = ({ person, className = "", maxSize, width }: { person: Person; className?: string; maxSize: number; width: number }) => {
  const organization = person.org.trim();
  // Only the bottom line of the name can crowd the company line, so check its last word's tails.
  const lastWord = person.name.trim().split(/\s+/).slice(-1)[0] || "";
  const descender = /[gjpqyQ]/.test(lastWord) ? " speaker-square-person--descender" : "";
  return (
    <div className={`speaker-square-person${descender} ${className}`}>
      <div className="speaker-square-name font-display" style={{ fontSize: fit(person.name, maxSize, width) }}>
        {nameLines(person.name).map((word, index) => <span key={index}>{word}{" "}</span>)}
      </div>
      {organization && <p className="speaker-square-organization">{organization}</p>}
    </div>
  );
};

const CardFooter = ({ className = "" }: { className?: string }) => (
  <footer className={`speaker-square-footer ${className}`}>
    <div className="speaker-square-date font-display">Dec 14–17</div>
    <div>Stanford University<br />UC San Francisco</div>
    <div>UC Berkeley<br />Computer History Museum</div>
  </footer>
);

export const SquareCard = ({ person, headline, accent }: CardProps) => (
  <div className={`speaker-square speaker-square--${accent}`}>
    <CardHeader headline={headline} />
    <EventBlock />
    <div className="speaker-square-photo">
      {person.image && <img src={person.image} alt={person.name} crossOrigin="anonymous" />}
    </div>
    <PersonBlock person={person} maxSize={54} width={500} />
    <CardFooter />
  </div>
);

export const WideCard = ({ person, headline, accent }: CardProps) => (
  <div className={`speaker-wide speaker-wide--${accent}`}>
    <CardHeader headline={headline} className="speaker-wide-header" />
    <EventBlock className="speaker-wide-event" />
    <div className="speaker-square-photo speaker-wide-photo">
      {person.image && <img src={person.image} alt={person.name} crossOrigin="anonymous" />}
    </div>
    <PersonBlock person={person} className="speaker-wide-person" maxSize={48} width={620} />
    <CardFooter className="speaker-wide-footer" />
  </div>
);

export const StoryCard = ({ person, headline, accent }: CardProps) => (
  <div className={`speaker-story speaker-story--${accent}`}>
    <CardHeader headline={headline} />
    <EventBlock className="speaker-story-event" />
    <div className="speaker-square-photo speaker-story-photo">
      {person.image && <img src={person.image} alt={person.name} crossOrigin="anonymous" />}
    </div>
    <PersonBlock person={person} className="speaker-story-person" maxSize={76} width={952} />
    <CardFooter className="speaker-story-footer" />
  </div>
);

export const GroupCard = ({ people, headline, accent }: CardProps) => {
  const tiles: (Person | "accent" | "empty")[] = [...people.slice(0, 8)];
  const filler: ("accent" | "empty")[] = ["empty", "accent", "empty", "empty", "accent", "empty", "empty", "empty"];
  let i = 0;
  while (tiles.length < 8) tiles.push(filler[i++ % filler.length]);

  return (
    <div className={`speaker-group speaker-group--${accent}`}>
      <CardHeader headline={headline} className="speaker-group-header" />
      <EventBlock className="speaker-group-event" />
      <div className="speaker-group-grid">
        {tiles.map((tile, index) =>
          typeof tile === "string" ? (
            <div key={index} className={`speaker-group-tile speaker-group-tile--${tile}`} />
          ) : (
            <div key={index} className="speaker-group-tile">
              {tile.image && <img src={tile.image} alt={tile.name} crossOrigin="anonymous" />}
              <div className="speaker-group-shade" />
              <div className="speaker-group-name" style={{ fontSize: fit(tile.name, 18, 190) }}>{tile.name}</div>
            </div>
          ),
        )}
      </div>
      <CardFooter />
    </div>
  );
};

export const LAYOUTS: Record<LayoutId, (p: CardProps) => JSX.Element> = {
  square: SquareCard,
  wide: WideCard,
  story: StoryCard,
  group: GroupCard,
};

/** Splits a name into display lines, keeping a middle initial (e.g. "J." or "J") on the first name's line. */
export function nameLines(name: string): string[] {
  const lines: string[] = [];
  for (const word of name.trim().split(/\s+/).filter(Boolean)) {
    if (lines.length === 1 && /^[A-Za-zÀ-ž]\.?$/.test(word)) lines[0] += ` ${word}`;
    else lines.push(word);
  }
  return lines;
}
