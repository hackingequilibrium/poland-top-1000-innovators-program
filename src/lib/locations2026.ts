import { supabase } from "@/integrations/supabase/client";

export type SummitLocation2026 = {
  day_number: number;
  day_label: string;
  event_date: string;
  venue: string;
  address: string;
  entrance: string;
  parking: string;
  maps_url: string;
  info_label: string;
  info_url: string;
  updated_at: string;
};

export const defaultLocations2026: SummitLocation2026[] = [
  {
    day_number: 1,
    day_label: "Day 1",
    event_date: "Monday, December 14, 2026",
    venue: "Robertson Auditorium, Mission Bay Conference Center, UCSF",
    address: "1675 Owens Street, Unit 251, San Francisco, CA 94158",
    entrance: "",
    parking: "Owens Street Garage, 1835 Owens Street, San Francisco. Paid visitor parking is available.",
    maps_url: "https://www.google.com/maps/search/?api=1&query=1675%20Owens%20Street%2C%20Unit%20251%2C%20San%20Francisco%2C%20CA%2094158",
    info_label: "Parking information",
    info_url: "https://campuslifeservices.ucsf.edu/transportation/parking",
    updated_at: "",
  },
  {
    day_number: 2,
    day_label: "Day 2",
    event_date: "Tuesday, December 15, 2026",
    venue: "Stanford Faculty Club, Stanford University",
    address: "439 Lagunita Drive, Stanford, CA 94305",
    entrance: "",
    parking: "Tresidder Visitor Parking Lot, off Mayfield Avenue. Paid visitor parking is available through ParkMobile.",
    maps_url: "https://www.google.com/maps/search/?api=1&query=439%20Lagunita%20Drive%2C%20Stanford%2C%20CA%2094305",
    info_label: "Parking information",
    info_url: "https://transportation.stanford.edu/parking/visitor-parking",
    updated_at: "",
  },
  {
    day_number: 3,
    day_label: "Day 3",
    event_date: "Wednesday, December 16, 2026",
    venue: "Banatao Auditorium, Sutardja Dai Hall, CITRIS and the Banatao Institute, UC Berkeley",
    address: "2594 Hearst Avenue, Berkeley, CA 94720",
    entrance: "Hearst Avenue, at the intersection with LeRoy Avenue. The auditorium is on the entrance level (third floor), Room 310.",
    parking: "Lower Hearst Parking Structure, accessible from Scenic Avenue. Alternative paid parking is available at Stadium Parking Garage, 2175 Gayley Road. Please allow additional time for parking.",
    maps_url: "https://www.google.com/maps/search/?api=1&query=2594%20Hearst%20Avenue%2C%20Berkeley%2C%20CA%2094720",
    info_label: "Visitor information",
    info_url: "https://citris-uc.org/visit/",
    updated_at: "",
  },
  {
    day_number: 4,
    day_label: "Day 4",
    event_date: "Thursday, December 17, 2026",
    venue: "Computer History Museum",
    address: "1401 North Shoreline Boulevard, Mountain View, CA 94043",
    entrance: "",
    parking: "Complimentary on-site parking is available.",
    maps_url: "https://www.google.com/maps/search/?api=1&query=1401%20North%20Shoreline%20Boulevard%2C%20Mountain%20View%2C%20CA%2094043",
    info_label: "Directions and parking",
    info_url: "https://computerhistory.org/visit/directions/",
    updated_at: "",
  },
];

export function locationsByDay(locations: SummitLocation2026[]) {
  const byDay: Record<number, SummitLocation2026> = Object.fromEntries(
    defaultLocations2026.map((location) => [location.day_number, { ...location }]),
  );
  for (const location of locations) {
    if (location.day_number >= 1 && location.day_number <= 4) {
      byDay[location.day_number] = location;
    }
  }
  return byDay;
}

export function safeExternalUrl(value: string) {
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export function validateLocation(location: SummitLocation2026) {
  if (!location.event_date.trim()) return "Enter the date.";
  if (!location.venue.trim()) return "Enter the venue.";
  if (!location.address.trim()) return "Enter the address.";
  if (!safeExternalUrl(location.maps_url)) return "Enter a valid Google Maps URL beginning with http:// or https://.";
  if (Boolean(location.info_label.trim()) !== Boolean(location.info_url.trim())) {
    return "Complete both the additional link label and URL, or leave both blank.";
  }
  if (location.info_url.trim() && !safeExternalUrl(location.info_url)) {
    return "Enter a valid additional link URL beginning with http:// or https://.";
  }
  return null;
}

export async function loadLocations2026() {
  const { data, error } = await supabase
    .from("summit_locations_2026")
    .select("*")
    .order("day_number");
  if (error) throw error;
  return Object.values(locationsByDay(data ?? [])).sort((a, b) => a.day_number - b.day_number);
}

export async function updateLocation2026(location: SummitLocation2026) {
  const payload = {
    day_label: location.day_label.trim(),
    event_date: location.event_date.trim(),
    venue: location.venue.trim(),
    address: location.address.trim(),
    entrance: location.entrance.trim(),
    parking: location.parking.trim(),
    maps_url: location.maps_url.trim(),
    info_label: location.info_label.trim(),
    info_url: location.info_url.trim(),
    updated_at: new Date().toISOString(),
  };
  const { data, error } = await supabase
    .from("summit_locations_2026")
    .update(payload)
    .eq("day_number", location.day_number)
    .select()
    .single();
  if (error) throw error;
  return data;
}
