import { supabase } from "@/integrations/supabase/client";

export type GalaInvitation = {
  speaker_name: string;
  invitation_token: string;
  attending: boolean | null;
  dietary_requirements: string;
  responded_at: string | null;
};

export type GalaResponse = Omit<GalaInvitation, "invitation_token">;

export const galaRsvpUrl = (token: string) =>
  `https://top1000.polsv.org/gala-rsvp#token=${encodeURIComponent(token)}`;

export const galaTokenFromHash = (hash: string) => {
  const token = new URLSearchParams(hash.replace(/^#/, "")).get("token") ?? "";
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token) ? token : null;
};

export function validateGalaResponse(attending: boolean | null, dietary: string) {
  if (attending === null) return "Please select whether you will attend.";
  if (dietary.length > 2000) return "Please keep dietary requirements within 2,000 characters.";
  return null;
}

export const galaResponseStatus = (response?: GalaResponse) =>
  response?.attending === true ? "Attending" : response?.attending === false ? "Not attending" : "Awaiting RSVP";

export async function loadGalaInvitations(speakerNames: string[]) {
  const { error: createError } = await supabase.from("speaker_gala_rsvps_2026")
    .upsert(speakerNames.map((speaker_name) => ({ speaker_name })), {
      onConflict: "speaker_name", ignoreDuplicates: true,
    });
  if (createError) throw createError;
  const { data, error } = await supabase.from("speaker_gala_rsvps_2026").select("*");
  if (error) throw error;
  return data;
}

export async function getGalaResponse(token: string): Promise<GalaResponse | null> {
  const { data, error } = await supabase.rpc("get_speaker_gala_rsvp_2026", { p_token: token });
  if (error) throw error;
  return data[0] ?? null;
}

export async function confirmGalaResponse(token: string, attending: boolean, dietary: string): Promise<GalaResponse> {
  const validation = validateGalaResponse(attending, dietary);
  if (validation) throw new Error(validation);
  const { data, error } = await supabase.rpc("confirm_speaker_gala_rsvp_2026", {
    p_token: token, p_attending: attending, p_dietary_requirements: dietary.trim(),
  });
  if (error) throw error;
  const response = data[0];
  if (!response) throw new Error("This invitation link is invalid.");
  return response;
}