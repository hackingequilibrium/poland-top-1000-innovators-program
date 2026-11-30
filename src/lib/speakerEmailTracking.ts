import { supabase } from "@/integrations/supabase/client";

export type SpeakerEmailTracking = {
  speaker_name: string;
  moderator: boolean;
  email_sent: boolean;
  gala_invitation: boolean;
  updated_at: string;
};

export const defaultSpeakerEmailTracking = (speakerName: string): SpeakerEmailTracking => ({
  speaker_name: speakerName,
  moderator: false,
  email_sent: false,
  gala_invitation: true,
  updated_at: "",
});

export type EmailFilter = "all" | "sent" | "pending";

export const emailFilters: { value: EmailFilter; label: string }[] = [
  { value: "all", label: "All speakers" },
  { value: "sent", label: "Email sent" },
  { value: "pending", label: "Not yet sent" },
];

export const hasEmailBeenSent = (
  tracking: Record<string, SpeakerEmailTracking>,
  speakerName: string,
) => tracking[speakerName]?.email_sent === true;

export const emailFilterCounts = (
  speakerNames: readonly string[],
  tracking: Record<string, SpeakerEmailTracking>,
) => {
  let sent = 0;
  for (const name of speakerNames) if (hasEmailBeenSent(tracking, name)) sent += 1;
  return { all: speakerNames.length, sent, pending: speakerNames.length - sent };
};

export const filterSpeakersByEmail = <T extends { name: string }>(
  speakers: readonly T[],
  tracking: Record<string, SpeakerEmailTracking>,
  filter: EmailFilter,
) => {
  if (filter === "all") return [...speakers];
  const wantSent = filter === "sent";
  return speakers.filter((speaker) => hasEmailBeenSent(tracking, speaker.name) === wantSent);
};

export async function loadSpeakerEmailTracking() {
  const { data, error } = await supabase
    .from("speaker_email_tracking_2026")
    .select("*");
  if (error) throw error;
  return data ?? [];
}

export async function saveSpeakerEmailTracking(tracking: SpeakerEmailTracking) {
  const { data, error } = await supabase
    .from("speaker_email_tracking_2026")
    .upsert({
      speaker_name: tracking.speaker_name,
      moderator: tracking.moderator,
      email_sent: tracking.email_sent,
      gala_invitation: tracking.gala_invitation,
      updated_at: new Date().toISOString(),
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}
