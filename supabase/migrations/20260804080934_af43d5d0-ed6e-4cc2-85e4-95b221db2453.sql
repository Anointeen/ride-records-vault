-- 1. Restrict provider contact details from anonymous users (column-level)
REVOKE SELECT ON public.service_providers FROM anon;
GRANT SELECT (
  id, name, description, category, address, city, state, latitude, longitude,
  logo_url, rating, review_count, completed_jobs, distance_km, verified,
  services, price_range, hours, slots, created_at, updated_at
) ON public.service_providers TO anon;
GRANT SELECT ON public.service_providers TO authenticated;

-- 2. Fix tautological provider check in reviews insert policy
DROP POLICY IF EXISTS "Users review their own completed bookings" ON public.reviews;
CREATE POLICY "Users review their own completed bookings"
ON public.reviews FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = user_id
  AND EXISTS (
    SELECT 1 FROM public.bookings b
    WHERE b.id = reviews.booking_id
      AND b.user_id = auth.uid()
      AND b.status = 'completed'
      AND b.provider_id = reviews.provider_id
  )
);

-- 3. Trigger-only SECURITY DEFINER functions must not be callable by API roles
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_verified_service_record() FROM PUBLIC, anon, authenticated;