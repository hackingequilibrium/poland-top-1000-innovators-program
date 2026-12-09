import type { Database } from "@/integrations/supabase/types";

/** One meeting request as the signed-in participant is allowed to see it (a "Not now" never reaches the sender). */
export type MeetRow = Database["public"]["Functions"]["hub_meet_overview"]["Returns"][number];
export type MeetStatus = "none" | "sent" | "incoming" | "matched";

/** Same length as the database check on the note. */
export const HUB_MEET_NOTE_MAX = 140;

export const meetRequest = (rows: MeetRow[], personId: string) => rows.find((row) => row.person_id === personId) ?? null;

/** Where things stand between the signed-in participant and one other person. */
export function meetStatus(rows: MeetRow[], personId: string): MeetStatus {
  const row = meetRequest(rows, personId);
  if (!row) return "none";
  if (row.state === "matched") return "matched";
  return row.direction === "incoming" ? "incoming" : "sent";
}

/** Requests waiting for the signed-in participant's answer; this is the People badge count. */
export const incomingRequests = (rows: MeetRow[]) => rows.filter((row) => row.direction === "incoming" && row.state === "waiting");
export const sentRequests = (rows: MeetRow[]) => rows.filter((row) => row.direction === "outgoing" && row.state === "waiting");
export const agreedIds = (rows: MeetRow[]) => new Set(rows.filter((row) => row.state === "matched").map((row) => row.person_id));

/** The optional note is one line: line breaks and repeated spaces collapse, and it is cut to the allowed length. */
export const meetNote = (text: string) => text.replace(/\s+/g, " ").trim().slice(0, HUB_MEET_NOTE_MAX);
