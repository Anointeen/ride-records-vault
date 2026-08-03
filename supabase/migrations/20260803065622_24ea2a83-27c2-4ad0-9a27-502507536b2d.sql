-- ============ roles (admin control for provider directory) ============
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('admin','moderator','user');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own roles" ON public.user_roles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

-- ============ vehicles ============
CREATE TABLE public.vehicles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  nickname text NOT NULL DEFAULT '',
  make text NOT NULL DEFAULT '',
  model text NOT NULL DEFAULT '',
  year integer NOT NULL DEFAULT 2020,
  trim text NOT NULL DEFAULT '',
  transmission text NOT NULL DEFAULT '',
  fuel_type text NOT NULL DEFAULT '',
  current_mileage integer NOT NULL DEFAULT 0,
  registration_number text NOT NULL DEFAULT '',
  vin text NOT NULL DEFAULT '',
  color text,
  image_url text,
  owned_since date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vehicles TO authenticated;
GRANT ALL ON public.vehicles TO service_role;
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage their own vehicles" ON public.vehicles
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE INDEX vehicles_user_idx ON public.vehicles(user_id);

-- ============ service_providers (public directory) ============
CREATE TABLE public.service_providers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'Mechanic',
  address text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '',
  state text NOT NULL DEFAULT '',
  latitude numeric,
  longitude numeric,
  phone text NOT NULL DEFAULT '',
  email text,
  logo_url text,
  rating numeric NOT NULL DEFAULT 0,
  review_count integer NOT NULL DEFAULT 0,
  completed_jobs integer NOT NULL DEFAULT 0,
  distance_km numeric NOT NULL DEFAULT 0,
  verified boolean NOT NULL DEFAULT false,
  services text[] NOT NULL DEFAULT '{}',
  price_range text NOT NULL DEFAULT '',
  hours text NOT NULL DEFAULT '',
  slots text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.service_providers TO anon;
GRANT SELECT ON public.service_providers TO authenticated;
GRANT ALL ON public.service_providers TO service_role;
ALTER TABLE public.service_providers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Provider directory is public" ON public.service_providers
  FOR SELECT USING (true);
CREATE POLICY "Admins manage providers" ON public.service_providers
  FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- ============ bookings ============
CREATE TABLE public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  vehicle_id uuid NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
  provider_id uuid REFERENCES public.service_providers(id) ON DELETE SET NULL,
  reference text NOT NULL DEFAULT '',
  service_type text NOT NULL DEFAULT '',
  booking_date date NOT NULL,
  booking_time text NOT NULL DEFAULT '',
  price numeric,
  notes text,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','confirmed','in_progress','completed','cancelled')),
  maintenance_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bookings TO authenticated;
GRANT ALL ON public.bookings TO service_role;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage their own bookings" ON public.bookings
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE INDEX bookings_user_idx ON public.bookings(user_id);

-- ============ maintenance_records ============
CREATE TABLE public.maintenance_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  vehicle_id uuid NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'General',
  due_date date,
  due_mileage integer NOT NULL DEFAULT 0,
  interval_km integer NOT NULL DEFAULT 10000,
  completed_date date,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','completed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.maintenance_records TO authenticated;
GRANT ALL ON public.maintenance_records TO service_role;
ALTER TABLE public.maintenance_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage their own maintenance" ON public.maintenance_records
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE INDEX maintenance_vehicle_idx ON public.maintenance_records(vehicle_id);

-- ============ service_records ============
CREATE TABLE public.service_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  vehicle_id uuid NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
  provider_id uuid REFERENCES public.service_providers(id) ON DELETE SET NULL,
  booking_id uuid REFERENCES public.bookings(id) ON DELETE SET NULL,
  service_type text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  workshop text,
  service_date date NOT NULL,
  mileage integer NOT NULL DEFAULT 0,
  cost numeric,
  verification_status text NOT NULL DEFAULT 'self_reported'
    CHECK (verification_status IN ('verified','self_reported')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.service_records TO authenticated;
GRANT ALL ON public.service_records TO service_role;
ALTER TABLE public.service_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view their own service records" ON public.service_records
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
-- Owners may only insert self-reported records; "verified" comes from completed bookings.
CREATE POLICY "Users add self-reported records" ON public.service_records
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND (verification_status = 'self_reported' OR booking_id IS NOT NULL));
CREATE POLICY "Users update their own self-reported records" ON public.service_records
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id AND verification_status = 'self_reported')
  WITH CHECK (auth.uid() = user_id AND verification_status = 'self_reported');
CREATE POLICY "Users delete their own self-reported records" ON public.service_records
  FOR DELETE TO authenticated USING (auth.uid() = user_id AND verification_status = 'self_reported');
CREATE INDEX service_records_vehicle_idx ON public.service_records(vehicle_id);

-- A verified record must be backed by a completed booking of the same user.
CREATE OR REPLACE FUNCTION public.enforce_verified_service_record()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.verification_status = 'verified' THEN
    IF NEW.booking_id IS NULL OR NOT EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.id = NEW.booking_id AND b.user_id = NEW.user_id AND b.status = 'completed'
    ) THEN
      RAISE EXCEPTION 'Verified service records require a completed AutoCare booking';
    END IF;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER service_records_verify
  BEFORE INSERT OR UPDATE ON public.service_records
  FOR EACH ROW EXECUTE FUNCTION public.enforce_verified_service_record();

-- ============ fuel_records ============
CREATE TABLE public.fuel_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  vehicle_id uuid NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
  date date NOT NULL,
  mileage integer NOT NULL DEFAULT 0,
  litres numeric NOT NULL DEFAULT 0,
  price_per_litre numeric NOT NULL DEFAULT 0,
  amount numeric NOT NULL DEFAULT 0,
  station text NOT NULL DEFAULT '',
  fuel_type text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.fuel_records TO authenticated;
GRANT ALL ON public.fuel_records TO service_role;
ALTER TABLE public.fuel_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage their own fuel records" ON public.fuel_records
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE INDEX fuel_vehicle_idx ON public.fuel_records(vehicle_id);

-- ============ expense_records ============
CREATE TABLE public.expense_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  vehicle_id uuid NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
  category text NOT NULL DEFAULT 'Other',
  description text NOT NULL DEFAULT '',
  amount numeric NOT NULL DEFAULT 0,
  date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.expense_records TO authenticated;
GRANT ALL ON public.expense_records TO service_role;
ALTER TABLE public.expense_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage their own expenses" ON public.expense_records
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE INDEX expenses_vehicle_idx ON public.expense_records(vehicle_id);

-- ============ documents ============
CREATE TABLE public.documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  vehicle_id uuid NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
  document_type text NOT NULL DEFAULT 'Other',
  title text NOT NULL DEFAULT '',
  file_url text,
  expires_on date,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.documents TO authenticated;
GRANT ALL ON public.documents TO service_role;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage their own documents" ON public.documents
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE INDEX documents_vehicle_idx ON public.documents(vehicle_id);

-- ============ activity feed ============
CREATE TABLE public.activity_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  vehicle_id uuid REFERENCES public.vehicles(id) ON DELETE CASCADE,
  label text NOT NULL DEFAULT '',
  detail text NOT NULL DEFAULT '',
  date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.activity_entries TO authenticated;
GRANT ALL ON public.activity_entries TO service_role;
ALTER TABLE public.activity_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage their own activity" ON public.activity_entries
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ============ notifications ============
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  vehicle_id uuid REFERENCES public.vehicles(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT '',
  body text NOT NULL DEFAULT '',
  tone text NOT NULL DEFAULT 'good' CHECK (tone IN ('good','attention','overdue')),
  date date NOT NULL,
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage their own notifications" ON public.notifications
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ============ passport share links ============
CREATE TABLE public.vehicle_shares (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  vehicle_id uuid NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
  token text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (vehicle_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vehicle_shares TO authenticated;
GRANT ALL ON public.vehicle_shares TO service_role;
ALTER TABLE public.vehicle_shares ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage their own share links" ON public.vehicle_shares
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ============ reviews ============
CREATE TABLE public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider_id uuid NOT NULL REFERENCES public.service_providers(id) ON DELETE CASCADE,
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (booking_id)
);
GRANT SELECT ON public.reviews TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reviews TO authenticated;
GRANT ALL ON public.reviews TO service_role;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Reviews are public" ON public.reviews FOR SELECT USING (true);
CREATE POLICY "Users review their own completed bookings" ON public.reviews
  FOR INSERT TO authenticated WITH CHECK (
    auth.uid() = user_id AND EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.id = booking_id AND b.user_id = auth.uid() AND b.status = 'completed'
        AND b.provider_id = provider_id
    )
  );
CREATE POLICY "Users edit their own reviews" ON public.reviews
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete their own reviews" ON public.reviews
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- ============ updated_at triggers ============
CREATE TRIGGER vehicles_touch BEFORE UPDATE ON public.vehicles
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER bookings_touch BEFORE UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER maintenance_touch BEFORE UPDATE ON public.maintenance_records
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER service_records_touch BEFORE UPDATE ON public.service_records
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER providers_touch BEFORE UPDATE ON public.service_providers
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ============ seed public provider directory ============
INSERT INTO public.service_providers
  (id, name, description, category, address, city, state, latitude, longitude, phone, rating, review_count, completed_jobs, distance_km, verified, services, price_range, hours, slots)
VALUES
  ('11111111-1111-4111-8111-000000000001','Prime Auto Garage','Full-service mechanic workshop specialising in Japanese and German vehicles, with factory-trained technicians and a 6-month workmanship warranty.','Mechanic','14 Admiralty Way, Lekki Phase 1','Lagos','Lagos',6.4413,3.4711,'+234 803 221 4410',4.8,214,1240,2.4,true,ARRAY['General maintenance','Oil change','Brake inspection','Brake repair'],'₦20,000 – ₦180,000','Mon–Sat · 8:00 – 18:00',ARRAY['08:30','10:00','11:30','14:00','16:00']),
  ('11111111-1111-4111-8111-000000000002','VoltFix Auto Electricals','Auto-electrical specialists handling diagnostics, alternators, starters and battery systems for modern vehicles.','Auto Electrician','7 Freedom Way, Lekki','Lagos','Lagos',6.4359,3.4712,'+234 806 553 9021',4.6,98,610,3.9,true,ARRAY['Auto electrical','Battery service','General maintenance'],'₦12,000 – ₦95,000','Mon–Sat · 9:00 – 19:00',ARRAY['09:00','12:00','15:00','17:30']),
  ('11111111-1111-4111-8111-000000000003','ChillPoint AC Care','Vehicle air-conditioning experts offering regassing, compressor repair and cabin airflow servicing.','AC Repair','22 Ozumba Mbadiwe, Victoria Island','Lagos','Lagos',6.4281,3.4219,'+234 809 440 1187',4.4,61,340,5.1,false,ARRAY['AC repair','General maintenance'],'₦15,000 – ₦120,000','Daily · 8:30 – 20:00',ARRAY['08:30','11:00','13:30','18:00']),
  ('11111111-1111-4111-8111-000000000004','TrackGrip Tyre Centre','Tyre sales and fitting centre with computerised wheel balancing, alignment and brake inspection bays.','Tyre Service','Km 12 Lekki-Epe Expressway','Lagos','Lagos',6.4501,3.5361,'+234 701 998 3320',4.7,143,880,6.3,true,ARRAY['Tyre service','Brake inspection','General maintenance'],'₦8,000 – ₦250,000','Mon–Sun · 8:00 – 19:00',ARRAY['08:00','09:30','11:00','13:00','15:30']),
  ('11111111-1111-4111-8111-000000000005','Lustre Detailing Studio','Premium detailing studio offering paint correction, ceramic coating and full interior restoration.','Detailing','3 Elf Bus Stop, Lekki','Lagos','Lagos',6.4402,3.4805,'+234 802 771 6654',4.9,76,470,4.2,true,ARRAY['Car detailing'],'₦25,000 – ₦400,000','Mon–Sat · 9:00 – 18:00',ARRAY['09:00','12:30','16:00']),
  ('11111111-1111-4111-8111-000000000006','RapidTow 24/7','Round-the-clock recovery and towing service covering Lagos Island and the mainland corridor.','Towing','18 Ikorodu Road, Maryland','Lagos','Lagos',6.5721,3.3661,'+234 705 220 7788',4.3,52,290,8.8,false,ARRAY['General maintenance'],'₦18,000 – ₦90,000','24 hours · Daily',ARRAY['00:00','06:00','12:00','18:00']);
