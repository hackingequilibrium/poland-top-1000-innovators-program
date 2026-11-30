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
