import { spreadsheetCell } from "@/lib/ticketInvoices";

export const STARTUP_FEEDBACK_MAX = 4000;
/** Shown under the feedback box, so the promise about who reads a note is worded in one place. */
export const STARTUP_FEEDBACK_NOTICE = "Only the organizers can read this. After the summit they will pass it on to the startup team, with your name. Other participants never see it, and you can edit it any time.";

export type HubStartup = { id: string; position: number; name: string; presenters: string; summary: string };
export type StartupFeedback = { id: string; startup_id: string; person_id: string; feedback: string; updated_at: string };
export type FeedbackAuthor = { id: string; first_name: string; last_name: string; title: string; affiliation: string; email: string | null };

const plain = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Move a startup, not its feedback; reuse the existing numbered slots. */
export function reorderStartups<T extends HubStartup>(startups: T[], movingId: string, targetId: string): T[] {
  const ordered = [...startups].sort((a, b) => a.position - b.position);
  const from = ordered.findIndex(row => row.id === movingId);
  const to = ordered.findIndex(row => row.id === targetId);
  if (from < 0 || to < 0 || from === to) return startups;
  const slots = ordered.map(row => row.position);
  const [moving] = ordered.splice(from, 1);
  ordered.splice(to, 0, moving);
  return ordered.map((row, index) => ({ ...row, position: slots[index] }));
}

/** Participants see a startup only once it has a name; empty slots stay with the organizers. */
export function listedStartups<T extends HubStartup>(startups: T[], search = ""): T[] {
  const query = plain(search.trim());
  return startups
    .filter((startup) => startup.name.trim())
    .filter((startup) => !query || plain(`${startup.name} ${startup.presenters}`).includes(query))
    .sort((a, b) => a.position - b.position);
}

/** What saving a feedback box does: an emptied box removes the note. */
export function feedbackAction(text: string, saved: string): "none" | "save" | "remove" | "too-long" {
  const next = text.trim();
  if (next === saved.trim()) return "none";
  if (!next) return "remove";
  return next.length > STARTUP_FEEDBACK_MAX ? "too-long" : "save";
}

export function feedbackCounts(feedback: Pick<StartupFeedback, "startup_id">[]): Map<string, number> {
  const counts = new Map<string, number>();
  feedback.forEach((row) => counts.set(row.startup_id, (counts.get(row.startup_id) ?? 0) + 1));
  return counts;
}

/** One row per note, grouped by startup slot, ready to split and send to each startup. */
export function startupFeedbackCsv(startups: HubStartup[], feedback: StartupFeedback[], authors: FeedbackAuthor[], includeNames = true): string {
  const startupById = new Map(startups.map((startup) => [startup.id, startup]));
  const authorById = new Map(authors.map((author) => [author.id, author]));
  const header = ["No.", "Startup", "Presenters", ...(includeNames ? ["From", "Title", "Organization", "Email"] : []), "Feedback", "Last edited"];
  const rows = feedback
    .filter((row) => startupById.has(row.startup_id))
    .sort((a, b) => startupById.get(a.startup_id)!.position - startupById.get(b.startup_id)!.position || a.updated_at.localeCompare(b.updated_at))
    .map((row) => {
      const startup = startupById.get(row.startup_id)!;
      const author = authorById.get(row.person_id);
      const who = includeNames ? [author ? `${author.first_name} ${author.last_name}`.trim() : "", author?.title ?? "", author?.affiliation ?? "", author?.email ?? ""] : [];
      return [startup.position, startup.name || `Startup ${startup.position}`, startup.presenters, ...who, row.feedback, row.updated_at];
    });
  return "\uFEFF" + [header, ...rows].map((line) => line.map(spreadsheetCell).join(",")).join("\r\n");
}
