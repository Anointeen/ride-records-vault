-- 1) Reviews: stop exposing user_id through a public SELECT policy
DROP POLICY IF EXISTS "Reviews are public" ON public.reviews;

CREATE POLICY "Users view their own reviews"
  ON public.reviews FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

REVOKE SELECT ON public.reviews FROM anon;

-- Public, non-identifying listing of reviews (no user_id)
CREATE OR REPLACE VIEW public.public_reviews
WITH (security_invoker = false) AS
  SELECT id, provider_id, rating, review, created_at
  FROM public.reviews;

GRANT SELECT ON public.public_reviews TO anon, authenticated;

-- 2) has_role must not be callable by app users; inline the admin check instead
DROP POLICY IF EXISTS "Admins manage providers" ON public.service_providers;

CREATE POLICY "Admins manage providers"
  ON public.service_providers FOR ALL TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = auth.uid() AND ur.role = 'admin'::app_role
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = auth.uid() AND ur.role = 'admin'::app_role
  ));

REVOKE ALL ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC, anon, authenticated;