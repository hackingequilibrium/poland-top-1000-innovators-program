import { UserRound } from "lucide-react";
import type { HubDirectoryPerson } from "@/lib/hub";
import { HubPhoto } from "./HubPhoto";

type AvatarPerson = Pick<HubDirectoryPerson, "id" | "first_name" | "last_name" | "photo_url">;
const initials = (person: AvatarPerson) => `${person.first_name[0] ?? ""}${person.last_name[0] ?? ""}`.toUpperCase();
const TINTS = [
  { background: "#FBE0E2", color: "#B4232A" },
  { background: "#EEDFF7", color: "#6B2A8C" },
  { background: "#FCEFD2", color: "#8A5A00" },
  { background: "#DFF1E4", color: "#1F6B3A" },
  { background: "#DDEAFB", color: "#1E4E8C" },
];
const tint = (id: string) => TINTS[[...id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % TINTS.length];
const SIZES = { small: "h-10 w-10 text-xs", row: "h-12 w-12 text-sm sm:h-14 sm:w-14 sm:text-base", large: "h-24 w-24 text-3xl" };

export function Avatar({ person, size = "row", own = false, className = "" }: { person: AvatarPerson; size?: keyof typeof SIZES; own?: boolean; className?: string }) {
  return (
    <div style={own ? undefined : tint(person.id)} className={`${SIZES[size]} ${own ? "hub-primary" : ""} flex shrink-0 items-center justify-center overflow-hidden rounded-full font-bold ${className}`}>
      <HubPhoto source={person.photo_url} className="h-full w-full object-cover" fallback={initials(person) || <UserRound className="h-5 w-5" />} />
    </div>
  );
}
