import test from "node:test";
import assert from "node:assert/strict";
import { isRectorTitle, labelOrder, moveGuest, rectorsToOffer, remainingParticipants, seatsOf, type SeatingGuest } from "./galaSeating";

const guest = (id: string, table_id: string | null = null, seat: number | null = null): SeatingGuest => ({ id, badge_id: null, name: id, organization: "", table_id, seat });
const place = (guests: SeatingGuest[], id: string) => { const found = guests.find((item) => item.id === id)!; return [found.table_id, found.seat]; };

test("rectors and vice-rectors count as VIPs, a rector's proxy does not", () => {
  for (const title of ["Rector", "Vice-Rector for Science", "Vice Rector for Student Affairs", "Professor, Vice-Rector", "Prorektor", "Rektor"]) assert.ok(isRectorTitle(title), title);
  for (const title of ["Assistant Professor, Rector's Proxy for Communication", "Director", "Chancellor"]) assert.ok(!isRectorTitle(title), title);
});

test("only rectors who are not VIP guests yet, and still have a badge, are offered", () => {
  const badges = [{ id: "a", title: "Rector", excluded: false }, { id: "b", title: "Vice-Rector", excluded: false }, { id: "c", title: "Rector", excluded: true }, { id: "d", title: "Student", excluded: false }];
  assert.deepEqual(rectorsToOffer(badges, [{ badge_id: "a" }]).map((badge) => badge.id), ["b"]);
});

test("a table has ten seats", () => {
  assert.equal(seatsOf([guest("a", "t1", 3)], "t1").length, 10);
  assert.equal(seatsOf([guest("a", "t1", 3)], "t1")[2]?.id, "a");
});

test("dropping on a free seat seats the guest there", () => {
  const result = moveGuest([guest("a")], "a", { tableId: "t1", seat: 4 });
  assert.ok("guests" in result);
  assert.deepEqual(place(result.guests, "a"), ["t1", 4]);
});

test("dropping on a taken seat swaps the two people", () => {
  const result = moveGuest([guest("a", "t1", 1), guest("b", "t2", 5)], "a", { tableId: "t2", seat: 5 });
  assert.ok("guests" in result);
  assert.deepEqual(place(result.guests, "a"), ["t2", 5]);
  assert.deepEqual(place(result.guests, "b"), ["t1", 1]);
  assert.equal(result.changed.length, 2);
});

test("an unseated guest dropped on a taken seat sends the other person back to the unseated list", () => {
  const result = moveGuest([guest("a"), guest("b", "t1", 2)], "a", { tableId: "t1", seat: 2 });
  assert.ok("guests" in result);
  assert.deepEqual(place(result.guests, "b"), [null, null]);
});

test("dropping on a table takes its first free seat, and a full table of ten refuses", () => {
  const nine = Array.from({ length: 9 }, (_, index) => guest(`g${index}`, "t1", index < 2 ? index + 1 : index + 2));
  const result = moveGuest([...nine, guest("a")], "a", { tableId: "t1" });
  assert.ok("guests" in result);
  assert.deepEqual(place(result.guests, "a"), ["t1", 3]);
  const full = moveGuest([...result.guests, guest("late")], "late", { tableId: "t1" });
  assert.ok("problem" in full);
});

test("dropping on the unseated list frees the seat", () => {
  const result = moveGuest([guest("a", "t1", 1)], "a", null);
  assert.ok("guests" in result);
  assert.deepEqual(place(result.guests, "a"), [null, null]);
});

test("labels follow table and seat order with unseated people last", () => {
  const tables = [{ id: "t1", number: 1 }, { id: "t2", number: 2 }];
  const order = labelOrder([guest("z"), guest("b", "t2", 1), guest("c", "t1", 2), guest("d", "t1", 1)], tables);
  assert.deepEqual(order.map((item) => item.guest.id), ["d", "c", "b", "z"]);
  assert.deepEqual(order.map((item) => item.table), [1, 1, 2, null]);
});

test("remaining participants exclude removed badges and all VIPs, including unseated and manually added VIPs", () => {
  const badges = [
    { id: "a", first_name: "Anna", last_name: "Zulu", excluded: false },
    { id: "b", first_name: "Ben", last_name: "Alpha", excluded: false },
    { id: "linked", first_name: "Renamed", last_name: "VIP", excluded: false },
    { id: "manual", first_name: "Maria", last_name: "Kowalska", excluded: false },
    { id: "removed", first_name: "Dan", last_name: "", excluded: true },
  ];
  const guests = [{ ...guest("vip"), badge_id: "linked", name: "Original VIP" }, { ...guest("manual-vip"), name: " MARIA   Kowalska " }];
  assert.deepEqual(remainingParticipants(badges, guests).map((person) => person.id), ["b", "a"]);
  assert.deepEqual(remainingParticipants(badges, guests).map((person) => person.name), ["Ben Alpha", "Anna Zulu"]);
});
