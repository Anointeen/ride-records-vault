ALTER VIEW public.public_reviews SET (security_invoker = true);

-- Column-level grants: everyone may read non-identifying review columns only
GRANT SELECT (id, provider_id, rating, review, created_at) ON public.reviews TO anon, authenticated;

CREATE POLICY "Public reviews are readable"
  ON public.reviews FOR SELECT TO anon, authenticated
  USING (true);