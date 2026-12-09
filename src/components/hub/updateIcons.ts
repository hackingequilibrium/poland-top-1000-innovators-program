import { BusFront, CalendarClock, Handshake, Info, Layers, MapPin, type LucideIcon } from "lucide-react";
import type { HubUpdateCategory } from "@/lib/hubUpdates";

/** One icon per update type, shared by the Hub's Updates list and the admin announcement form. */
export const UPDATE_ICONS: Record<HubUpdateCategory, LucideIcon> = {
  schedule_change: CalendarClock,
  arrival_venue: MapPin,
  transport: BusFront,
  workshop_prep: Layers,
  social: Handshake,
  general: Info,
};
