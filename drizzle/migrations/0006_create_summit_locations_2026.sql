CREATE TABLE public.summit_locations_2026 (
  day_number smallint PRIMARY KEY CHECK (day_number BETWEEN 1 AND 4),
  day_label text NOT NULL,
  event_date text NOT NULL,
  venue text NOT NULL,
  address text NOT NULL,
  entrance text NOT NULL DEFAULT '',
  parking text NOT NULL DEFAULT '',
  maps_url text NOT NULL DEFAULT '',
  info_label text NOT NULL DEFAULT '',
  info_url text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.summit_locations_2026 TO anon;
GRANT SELECT, UPDATE ON public.summit_locations_2026 TO authenticated;
GRANT ALL ON public.summit_locations_2026 TO service_role;

ALTER TABLE public.summit_locations_2026 ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view 2026 summit locations"
ON public.summit_locations_2026
FOR SELECT
TO anon, authenticated
USING (true);

CREATE POLICY "Admins can update 2026 summit locations"
ON public.summit_locations_2026
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

INSERT INTO public.summit_locations_2026
  (day_number, day_label, event_date, venue, address, entrance, parking, maps_url, info_label, info_url)
VALUES
  (1, 'Day 1', 'Monday, December 14, 2026', 'Robertson Auditorium, Mission Bay Conference Center, UCSF', '1675 Owens Street, Unit 251, San Francisco, CA 94158', '', 'Owens Street Garage, 1835 Owens Street, San Francisco. Paid visitor parking is available.', 'https://www.google.com/maps/search/?api=1&query=1675%20Owens%20Street%2C%20Unit%20251%2C%20San%20Francisco%2C%20CA%2094158', 'Parking information', 'https://campuslifeservices.ucsf.edu/transportation/parking'),
  (2, 'Day 2', 'Tuesday, December 15, 2026', 'Stanford Faculty Club, Stanford University', '439 Lagunita Drive, Stanford, CA 94305', '', 'Tresidder Visitor Parking Lot, off Mayfield Avenue. Paid visitor parking is available through ParkMobile.', 'https://www.google.com/maps/search/?api=1&query=439%20Lagunita%20Drive%2C%20Stanford%2C%20CA%2094305', 'Parking information', 'https://transportation.stanford.edu/parking/visitor-parking'),
  (3, 'Day 3', 'Wednesday, December 16, 2026', 'Banatao Auditorium, Sutardja Dai Hall, CITRIS and the Banatao Institute, UC Berkeley', '2594 Hearst Avenue, Berkeley, CA 94720', 'Hearst Avenue, at the intersection with LeRoy Avenue. The auditorium is on the entrance level (third floor), Room 310.', 'Lower Hearst Parking Structure, accessible from Scenic Avenue. Alternative paid parking is available at Stadium Parking Garage, 2175 Gayley Road. Please allow additional time for parking.', 'https://www.google.com/maps/search/?api=1&query=2594%20Hearst%20Avenue%2C%20Berkeley%2C%20CA%2094720', 'Visitor information', 'https://citris-uc.org/visit/'),
  (4, 'Day 4', 'Thursday, December 17, 2026', 'Computer History Museum', '1401 North Shoreline Boulevard, Mountain View, CA 94043', '', 'Complimentary on-site parking is available.', 'https://www.google.com/maps/search/?api=1&query=1401%20North%20Shoreline%20Boulevard%2C%20Mountain%20View%2C%20CA%2094043', 'Directions and parking', 'https://computerhistory.org/visit/directions/');