-- Digital Vehicle Passport: share-link lifecycle and a single public read path.
--
-- Extends the existing public.vehicle_shares table rather than adding a second
-- share table: it already carries id, user_id, vehicle_id, token and created_at
-- and is already wired into the app. Only the lifecycle columns were missing.
--
-- Nothing here opens the base tables to anonymous callers. Anonymous access is
-- exactly one SECURITY DEFINER function, get_shared_passport(token), which
-- validates the token and returns a curated payload for one vehicle. The
-- vehicle_shares table keeps its owner-only RLS policy and gains no anon policy,
-- so an unauthenticated caller can never enumerate or read share rows directly.
--
-- No data is written, modified or deleted by this migration.

-- ---------------------------------------------------------------- lifecycle --

ALTER TABLE public.vehicle_shares
  ADD COLUMN IF NOT EXISTS revoked_at timestamptz,
  ADD COLUMN IF NOT EXISTS expires_at timestamptz;

COMMENT ON COLUMN public.vehicle_shares.revoked_at IS
  'Set when the owner revokes the link. Revoked rows are kept as history and are never resolvable.';
COMMENT ON COLUMN public.vehicle_shares.expires_at IS
  'Optional. NULL means the link stays valid until it is revoked.';

-- One ACTIVE link per vehicle, while revoked rows accumulate as an audit trail.
-- The old UNIQUE(vehicle_id) constraint could not express that because it
-- counted revoked rows too. Existing rows all have revoked_at IS NULL and were
-- already unique per vehicle, so this index builds cleanly over current data.
ALTER TABLE public.vehicle_shares DROP CONSTRAINT IF EXISTS vehicle_shares_vehicle_id_key;

CREATE UNIQUE INDEX IF NOT EXISTS vehicle_shares_active_vehicle_idx
  ON public.vehicle_shares (vehicle_id)
  WHERE revoked_at IS NULL;

-- Resolving a link is a lookup by token on every public page view.
CREATE INDEX IF NOT EXISTS vehicle_shares_token_active_idx
  ON public.vehicle_shares (token)
  WHERE revoked_at IS NULL;

-- ------------------------------------------------------------ minting a link --

/*
 * Mints a share link for a vehicle the caller owns, revoking whatever link that
 * vehicle already had.
 *
 * SECURITY INVOKER on purpose: RLS still applies, so the owner-only policies on
 * vehicles and vehicle_shares are what ultimately enforce ownership. The
 * explicit check below turns "RLS silently matched nothing" into a clear error.
 *
 * The token is minted here rather than in the browser. It is the entire access
 * control for the link, so it must not depend on the client's crypto being
 * available: two gen_random_uuid() values give 64 hex characters (244 bits of
 * entropy) using only core PostgreSQL, with no pgcrypto or search_path
 * dependency.
 */
CREATE OR REPLACE FUNCTION public.create_passport_share(
  p_vehicle_id uuid,
  p_expires_at timestamptz DEFAULT NULL
)
RETURNS public.vehicle_shares
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $fn$
DECLARE
  v_owner uuid;
  v_row public.vehicle_shares;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not signed in' USING ERRCODE = '42501';
  END IF;

  SELECT v.user_id INTO v_owner FROM public.vehicles v WHERE v.id = p_vehicle_id;
  IF v_owner IS NULL OR v_owner <> auth.uid() THEN
    RAISE EXCEPTION 'Vehicle not found' USING ERRCODE = '42501';
  END IF;

  IF p_expires_at IS NOT NULL AND p_expires_at <= now() THEN
    RAISE EXCEPTION 'Expiry must be in the future' USING ERRCODE = '22023';
  END IF;

  UPDATE public.vehicle_shares
     SET revoked_at = now()
   WHERE vehicle_id = p_vehicle_id
     AND user_id = auth.uid()
     AND revoked_at IS NULL;

  INSERT INTO public.vehicle_shares (user_id, vehicle_id, token, expires_at)
  VALUES (
    auth.uid(),
    p_vehicle_id,
    replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''),
    p_expires_at
  )
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$fn$;

-- ----------------------------------------------------------------- revoking --

/*
 * Revocation is the safety net for a link meant to stay usable for the length of
 * a sale negotiation, so it takes effect immediately rather than travelling
 * through the client's debounced background sync.
 */
CREATE OR REPLACE FUNCTION public.revoke_passport_share(p_vehicle_id uuid)
RETURNS integer
LANGUAGE sql
SECURITY INVOKER
SET search_path = public
AS $fn$
  WITH revoked AS (
    UPDATE public.vehicle_shares
       SET revoked_at = now()
     WHERE vehicle_id = p_vehicle_id
       AND user_id = auth.uid()
       AND revoked_at IS NULL
    RETURNING 1
  )
  SELECT count(*)::int FROM revoked;
$fn$;

-- ------------------------------------------------------- the one public path --

/*
 * The only thing an anonymous visitor may call. Returns a curated snapshot of
 * ONE vehicle, or NULL when the token is unknown, revoked or expired — the
 * caller cannot tell those cases apart.
 *
 * Deliberately excluded: the owner's identity, email, profile and contact
 * details; every other vehicle they own; expenses, fuel, bookings and
 * notifications; and documents.file_url — the public passport lists document
 * metadata only, never a way to fetch the file itself.
 *
 * Every sub-select is scoped by BOTH the shared vehicle_id and the share row's
 * user_id, so a row that somehow pointed across accounts still cannot widen what
 * is returned.
 *
 * SECURITY DEFINER with a pinned search_path, because it must read the owner's
 * rows on behalf of a caller who has no rights to them. STABLE, and it writes
 * nothing.
 */
CREATE OR REPLACE FUNCTION public.get_shared_passport(p_token text)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $fn$
  WITH share AS (
    SELECT s.vehicle_id, s.user_id
      FROM public.vehicle_shares s
     WHERE s.token = p_token
       AND s.revoked_at IS NULL
       AND (s.expires_at IS NULL OR s.expires_at > now())
     LIMIT 1
  )
  SELECT jsonb_build_object(
    'vehicle', (
      SELECT to_jsonb(t) FROM (
        SELECT v.id, v.nickname, v.make, v.model, v.year, v.trim, v.transmission,
               v.fuel_type, v.current_mileage, v.registration_number, v.vin,
               v.image_url, v.owned_since
          FROM public.vehicles v
         WHERE v.id = share.vehicle_id AND v.user_id = share.user_id
      ) t
    ),
    'maintenance', COALESCE((
      SELECT jsonb_agg(to_jsonb(t)) FROM (
        SELECT m.id, m.vehicle_id, m.title, m.due_date, m.due_mileage,
               m.description, m.interval_km
          FROM public.maintenance_records m
         WHERE m.vehicle_id = share.vehicle_id AND m.user_id = share.user_id
      ) t
    ), '[]'::jsonb),
    'records', COALESCE((
      SELECT jsonb_agg(to_jsonb(t)) FROM (
        SELECT r.id, r.vehicle_id, r.service_type, r.service_date, r.mileage,
               r.cost, r.workshop, r.description, r.verification_status
          FROM public.service_records r
         WHERE r.vehicle_id = share.vehicle_id AND r.user_id = share.user_id
      ) t
    ), '[]'::jsonb),
    'documents', COALESCE((
      SELECT jsonb_agg(to_jsonb(t)) FROM (
        SELECT d.id, d.vehicle_id, d.title, d.expires_on
          FROM public.documents d
         WHERE d.vehicle_id = share.vehicle_id AND d.user_id = share.user_id
      ) t
    ), '[]'::jsonb)
  )
  FROM share
  WHERE EXISTS (
    SELECT 1 FROM public.vehicles v
     WHERE v.id = share.vehicle_id AND v.user_id = share.user_id
  );
$fn$;

-- --------------------------------------------------------------- privileges --

-- Owner-only operations: signed-in callers only, never anon.
REVOKE ALL ON FUNCTION public.create_passport_share(uuid, timestamptz) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.revoke_passport_share(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_passport_share(uuid, timestamptz) TO authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_passport_share(uuid) TO authenticated;

-- The single public entry point.
REVOKE ALL ON FUNCTION public.get_shared_passport(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_shared_passport(text) TO anon, authenticated;
