# Speaker Social Image Generator

A hidden public page where speakers pick themselves (or type their details), choose a layout, and download a ready-to-post image in TOP 1000 Summit II branding.

## Page: /speaker-card (not in navigation, noindex)

```text
┌──────────────── Controls ────────────────┐ ┌──────── Live preview ────────┐
│ Layout: Square | Wide | Story | Group    │ │                              │
│ Speaker: [pick from list ▾] or custom    │ │   scaled-down image canvas   │
│ Name / Title / Organization (editable)   │ │                              │
│ Photo: from list or upload own           │ │                              │
│ Headline: "I'm speaking at" / "Meet me   │ └──────────────────────────────┘
│   at" / "Official speaker" / custom      │   [ Download PNG ]
│ Accent: Summit blue / Polish red / mono  │
└──────────────────────────────────────────┘
```

- Speaker list is pre-filled from the homepage Speakers section (name, title, photo), so nothing is typed twice. Every field stays editable; speakers can upload their own photo (stays in the browser, never saved).
- Group layout: pick 2 to 8 speakers; a headline like "Meet our speakers" replaces the single name.
- Event name, dates (December 14–17, 2026), Silicon Valley location and the PolSV logo are fixed, so every image stays on brand.

## Four layouts

1. Square 1080×1080: logo and event name top-left, date line, big name in caps, title/organization in accent colour, photo cut off at the bottom-right edge (Disrupt square style), small "Official speaker" line.
2. Wide 1200×675: text on the left, photo on the right fading into the background (Max Hodak style).
3. Story 1080×1920: headline at the top, large rounded photo in the middle, name and title below, event and date bar at the bottom.
4. Group 1080×1080: headline and event details on the left, grid of rounded photo tiles on the right, with accent and dark empty tiles filling gaps (Kinsta style).

## Look

Minimal and elegant, matching the site: deep navy background, a single accent colour, Inter typography with tight uppercase names, a faint dot-grid / thin line texture in one corner, generous margins, nothing important near the edges.

## Technical details

- New `src/pages/SpeakerCard.tsx` + `src/components/speaker-card/` (one component per layout rendered at true pixel size, scaled with CSS transform for preview).
- PNG export with `html-to-image` (`toPng`, pixelRatio 1 at native size); fonts and CDN images loaded with CORS before export.
- Speaker data from the existing `speakers` export in `Sections.tsx`; no database tables, no backend.
- Route added to App router; `noindex` meta; page excluded from nav.
- AGENTS.md rule: generator reads the homepage speakers list as its single source.

## Optional ideas

- Add the speaker's session title and day from the Agenda.
- A "Copy suggested caption" button with hashtags.
