-- Structured location on the user profile: Nigerian state + city.
--
-- Collected at sign-up and editable afterwards from Account -> Location, which
-- until now stored city/state in the browser's localStorage only and never
-- reached the database.
--
-- Columns follow the existing profiles convention: text NOT NULL DEFAULT '',
-- so every account that predates this migration reads as "not set" rather than
-- NULL, and nothing has to be backfilled for the app to keep working. Accounts
-- created through Google OAuth also land here with empty values, because the
-- provider supplies no location.
--
-- No data is modified and no policy changes: profiles keeps its existing
-- owner-only RLS, which already governs who may read or write these columns.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS state text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS city text NOT NULL DEFAULT '';

COMMENT ON COLUMN public.profiles.state IS
  'Nigerian state, or empty when the user has not set one. Matches a name in src/lib/nigeria-locations.ts.';
COMMENT ON COLUMN public.profiles.city IS
  'City within profiles.state, or empty when not set.';

-- Speculative, and flagged as such: nothing queries by region yet. A composite
-- index is the better guess than two single-column ones, because regional
-- lookups are "everyone in a state", optionally narrowed to a city — and a
-- leading-column index serves both. Empty strings are excluded so the index
-- only carries rows that actually have a location.
CREATE INDEX IF NOT EXISTS profiles_state_city_idx
  ON public.profiles (state, city)
  WHERE state <> '';

-- ------------------------------------------------------- new-user handling --

/*
 * Extends the existing signup trigger to carry state and city across from the
 * auth metadata the sign-up form sends.
 *
 * Unchanged in every other respect: same SECURITY DEFINER, same pinned
 * search_path, same ON CONFLICT (id) DO NOTHING, and the same COALESCE
 * fallbacks — so a signup that supplies no location (Google OAuth, or any
 * client that predates this change) still inserts a complete row with empty
 * strings rather than failing.
 */
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, first_name, last_name, email, phone, state, city)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'first_name', split_part(COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name', ''), ' ', 1), ''),
    COALESCE(NEW.raw_user_meta_data ->> 'last_name', NULLIF(split_part(COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name', ''), ' ', 2), ''), ''),
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data ->> 'phone', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'state', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'city', '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- The trigger itself is untouched; replacing the function is enough. Execute
-- stays revoked from the API roles, as set by 20260803065644 and 20260804080934.
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
