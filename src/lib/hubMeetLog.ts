import type { Database } from "@/integrations/supabase/types";

/** One meeting request as organizers see it in the admin log. A "Not now" reads as waiting here too. */
export type MeetLogRow = Database["public"]["Functions"]["hub_admin_meet_log"]["Returns"][number];
export type MeetLogState = "all" | "waiting" | "matched";

const plain = (value: string) => value.replace(/ł/g, "l").replace(/Ł/g, "L").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/** Rows where either person's name contains the search text (accents and case ignored), in the chosen state. */
export function filterMeetLog<T extends Pick<MeetLogRow, "from_name" | "to_name" | "state">>(rows: T[], search: string, state: MeetLogState) {
  const words = plain(search).split(/\s+/).filter(Boolean);
  return rows.filter((row) => {
    if (state !== "all" && row.state !== state) return false;
    const names = `${plain(row.from_name)} ${plain(row.to_name)}`;
    return words.every((word) => names.includes(word));
  });
}

/** Whether the "You're both keen" notice in Updates was opened; null when no notice exists. */
export const noticeLabel = (read: boolean | null) => (read === null ? "No notice" : read ? "Read" : "Not read yet");

/** Plain wording for the match email's latest delivery status. */
export function emailLabel(status: string | null): { label: string; tone: "ok" | "waiting" | "problem" } {
  switch (status) {
    case "sent": return { label: "Sent", tone: "ok" };
    case "pending": return { label: "Queued", tone: "waiting" };
    case "suppressed": return { label: "Not sent (unsubscribed)", tone: "problem" };
    case "bounced": return { label: "Bounced", tone: "problem" };
    case "complained": return { label: "Marked as spam", tone: "problem" };
    case "dlq": case "failed": return { label: "Failed", tone: "problem" };
    default: return { label: "Not sent", tone: "waiting" };
  }
}
