REVOKE SELECT ON public.reviews FROM authenticated;

GRANT SELECT (
  id,
  provider_id,
  rating,
  review,
  created_at
) ON public.reviews TO authenticated;