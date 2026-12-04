# Speaker bio card — crisp, minimal reveal

## Direction
A quiet, editorial card that feels like it belongs to the agenda rather than floating over it.

- **Timing:** opens after a short hover pause (~150 ms) so passing the mouse over a row of photos doesn't flash cards; closes quickly (~100 ms) and stays open while the pointer moves into the card.
- **Motion:** a fast fade plus a 4px rise toward the photo with a tiny scale (0.98 → 1), ~180 ms, smooth ease-out. No bounce, no zoom from the corner. Closing is a quicker fade only.
- **Placement:** to the right of the photo on desktop (flips left near the screen edge), 12px gap, with a small pointer arrow to the photo. On phones: centred below the photo, full width minus margins.
- **Look:** solid dark surface a touch lighter than the page, hairline border, soft deep shadow, 12px corners. Inside: name in medium weight, title in the accent blue on one line, a thin divider, then the bio in small light text, at most ~6 lines with a soft fade at the bottom and scrolling for longer bios.
- **Focus cue:** the hovered photo gets a subtle accent ring, so it's clear which person the card belongs to.
- Reduced-motion users get a plain fade with no movement.

## Technical details
- Switch `SpeakerFigure` in `src/pages/Agenda.tsx` to Radix `HoverCard` (openDelay 150, closeDelay 100) for pointer devices, keeping the current tap-to-toggle `Popover` for touch (detected via `(hover: none)` media query).
- `side="right"`, `align="start"`, `sideOffset={12}`, collision padding 16, `HoverCardArrow`/`PopoverArrow` filled with the card surface.
- Animation via existing tailwindcss-animate classes: `data-[state=open]:animate-in fade-in-0 zoom-in-[0.98] slide-in-from-left-1 duration-200 ease-out`, `data-[state=closed]:animate-out fade-out-0 duration-100`, plus `motion-reduce:` overrides.
- Card styling with summit tokens only (`bg-summit-surface`, `border-summit-foreground/10`, shadow token added in `index.css`), bio area `max-h-36 overflow-y-auto` with a bottom mask gradient.
- Check in the preview: hover, move into the card, edge flip, and a phone-width tap.
