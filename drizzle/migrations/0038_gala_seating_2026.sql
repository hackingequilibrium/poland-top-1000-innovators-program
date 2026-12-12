CREATE TABLE public.gala_seating_tables_2026 (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  number integer NOT NULL UNIQUE CHECK (number > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.gala_seating_guests_2026 (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  badge_id uuid UNIQUE REFERENCES public.summit_badges_2026(id) ON DELETE SET NULL,
  name text NOT NULL CHECK (length(btrim(name)) > 0),
  organization text NOT NULL DEFAULT '',
  table_id uuid REFERENCES public.gala_seating_tables_2026(id) ON DELETE SET NULL,
  seat integer CHECK (seat BETWEEN 1 AND 10),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((table_id IS NULL) = (seat IS NULL)),
  UNIQUE (table_id, seat) DEFERRABLE INITIALLY DEFERRED
);
CREATE INDEX gala_seating_guests_2026_table_idx ON public.gala_seating_guests_2026 (table_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.gala_seating_tables_2026, public.gala_seating_guests_2026 TO authenticated;
GRANT ALL ON public.gala_seating_tables_2026, public.gala_seating_guests_2026 TO service_role;
ALTER TABLE public.gala_seating_tables_2026 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gala_seating_guests_2026 ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage gala tables" ON public.gala_seating_tables_2026 FOR ALL TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins manage gala seating guests" ON public.gala_seating_guests_2026 FOR ALL TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));

INSERT INTO public.gala_seating_tables_2026 (number) VALUES (1), (2), (3), (4);

INSERT INTO public.gala_seating_guests_2026 (badge_id, name, organization)
SELECT b.id, btrim(b.first_name || ' ' || b.last_name), replace(b.organization, E'\n', ' ')
FROM public.summit_badges_2026 b
WHERE NOT b.excluded AND (
  b.title ~* '(^|[^a-z])(vice[- ]?rector|pro-?re[ck]tor|re[ck]tor)($|[^a-z''’])'
  OR (b.first_name, b.last_name) IN (
    ('Bogdan','Klich'), ('Esther','Wojcicki'), ('Alojzy','Nowak'), ('Robert','Grey'), ('Aleksandra','Gren'),
    ('Beata','Drzazga'), ('Maria','Kaszynska'), ('Dariusz','Wieczorek'), ('Alexandre M.','Bayen'), ('Dariusz','Rosati'),
    ('Agata','Braja'), ('Jerzy','Orkiszewski'), ('Alicja','Orkiszewski'), ('Piotr D.','Moncarz'), ('Waldemar','Miksa'),
    ('Nick','Janiak'), ('Michael','Lepech'), ('Renate','Fruchter'), ('Paul','Marca'), ('Michał','Adamkiewicz'),
    ('Kamila','Krawiec'), ('Anna','Timofiejczuk'), ('Jacek','Chmielewski'), ('Mary','Forrest'), ('Dominik J.','Schmidt'),
    ('Tadeusz','Uhl'), ('Joanna','Kobus-Cisowska'), ('Zuzanna','Stamirowska'), ('Claire','Nouet'), ('Hamid','Farzaneh')
  )
);