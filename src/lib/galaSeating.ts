/** Gala Dinner VIP seating: round tables of ten, one person per seat. Rules live here so they stay testable. */
export const SEATS_PER_TABLE = 10;

export type SeatingTable = { id: string; number: number };
export type SeatingGuest = { id: string; badge_id: string | null; name: string; organization: string; table_id: string | null; seat: number | null };
/** Where a guest is dropped: a seat, a table (first free seat) or `null` for back to the unseated list. */
export type SeatTarget = { tableId: string; seat?: number } | null;

/** Rector, Vice-Rector, Prorektor and their spellings; "Rector's Proxy" is not a rector. */
export const isRectorTitle = (title: string) => /(^|[^a-z])(vice[-\s]?rector|pro-?re[ck]tor|re[ck]tor)($|[^a-z'’])/i.test(title);

/** Rectors and vice-rectors on the badge list who are not among the VIP guests yet. */
export function rectorsToOffer<B extends { id: string; title: string; excluded: boolean }>(badges: B[], guests: Pick<SeatingGuest, "badge_id">[]) {
  const listed = new Set(guests.map((guest) => guest.badge_id));
  return badges.filter((badge) => !badge.excluded && isRectorTitle(badge.title) && !listed.has(badge.id));
}

/** The ten seats of a table, in order; an empty seat is `null`. */
export function seatsOf(guests: SeatingGuest[], tableId: string): (SeatingGuest | null)[] {
  return Array.from({ length: SEATS_PER_TABLE }, (_, index) => guests.find((guest) => guest.table_id === tableId && guest.seat === index + 1) ?? null);
}

/**
 * Moves one guest. Dropping on a taken seat swaps the two people (the other person takes the mover's old place,
 * or becomes unseated if the mover had none). Dropping on a table takes its first free seat.
 */
export function moveGuest(guests: SeatingGuest[], guestId: string, target: SeatTarget): { guests: SeatingGuest[]; changed: SeatingGuest[] } | { problem: string } {
  const mover = guests.find((guest) => guest.id === guestId);
  if (!mover) return { problem: "This guest is no longer on the list." };
  let place: { table_id: string | null; seat: number | null } = { table_id: null, seat: null };
  if (target) {
    if (target.seat === undefined && mover.table_id === target.tableId) return { guests, changed: [] };
    const seat = target.seat ?? seatsOf(guests, target.tableId).findIndex((taken) => !taken) + 1;
    if (seat < 1 || seat > SEATS_PER_TABLE) return { problem: "This table is full. Drop the guest on a seat to swap two people." };
    place = { table_id: target.tableId, seat };
  }
  if (mover.table_id === place.table_id && mover.seat === place.seat) return { guests, changed: [] };
  const occupant = place.table_id ? guests.find((guest) => guest.id !== mover.id && guest.table_id === place.table_id && guest.seat === place.seat) : undefined;
  const changed: SeatingGuest[] = [{ ...mover, ...place }, ...(occupant ? [{ ...occupant, table_id: mover.table_id, seat: mover.seat }] : [])];
  return { guests: guests.map((guest) => changed.find((next) => next.id === guest.id) ?? guest), changed };
}

const surname = (name: string) => name.trim().split(/\s+/).pop() ?? "";
export const byGuestName = (a: Pick<SeatingGuest, "name">, b: Pick<SeatingGuest, "name">) => surname(a.name).localeCompare(surname(b.name), "pl") || a.name.localeCompare(b.name, "pl");

/** Active badge holders outside the VIP list, including VIPs added by hand without a badge link. */
export function remainingParticipants<B extends { id: string; first_name: string; last_name: string; excluded: boolean }>(badges: B[], guests: Pick<SeatingGuest, "badge_id" | "name">[]) {
  const nameKey = (name: string) => name.trim().replace(/\s+/g, " ").toLocaleLowerCase("pl");
  const linked = new Set(guests.map((guest) => guest.badge_id));
  const names = new Set(guests.map((guest) => nameKey(guest.name)));
  return badges.filter((badge) => !badge.excluded && !linked.has(badge.id) && !names.has(nameKey(`${badge.first_name} ${badge.last_name}`)))
    .map((badge) => ({ ...badge, name: `${badge.first_name} ${badge.last_name}`.trim() }))
    .sort(byGuestName);
}

/** Everyone with their table number, by surname, for the printed "find your table" list. */
export function seatingList(guests: SeatingGuest[], tables: SeatingTable[]) {
  return [...guests].sort(byGuestName).map((guest) => ({ guest, table: tables.find((table) => table.id === guest.table_id)?.number ?? null }));
}

/** Labels in table and seat order, unseated people last. */
export function labelOrder(guests: SeatingGuest[], tables: SeatingTable[]) {
  const number = (guest: SeatingGuest) => tables.find((table) => table.id === guest.table_id)?.number ?? Infinity;
  return [...guests].sort((a, b) => number(a) - number(b) || (a.seat ?? 0) - (b.seat ?? 0) || byGuestName(a, b)).map((guest) => ({ guest, table: Number.isFinite(number(guest)) ? number(guest) : null }));
}

export const chunk = <T,>(items: T[], size: number) => Array.from({ length: Math.ceil(items.length / size) }, (_, index) => items.slice(index * size, (index + 1) * size));
