import { useEffect, useRef } from "react";
import {
  createFileRoute,
  Outlet,
  redirect,
  useNavigate,
  useRouterState,
} from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/_authenticated")({
  // Sessions live in browser storage, so the gate must run on the client only.
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      throw redirect({ to: "/auth/sign-in", search: { redirect: location.href } });
    }
    return { user: data.user };
  },
  component: AuthenticatedLayout,
});

/**
 * `beforeLoad` only runs on navigation, so a session that expires or is revoked
 * while the user sits on a page would leave the authenticated shell mounted
 * over an emptied store. The provider's existing listener already nulls the
 * session; this follows that transition to the sign-in screen.
 *
 * No second Supabase subscription and no polling: it reads the session the
 * AuthProvider already publishes.
 */
function AuthenticatedLayout() {
  const { session, loading } = useAuth();
  const navigate = useNavigate();
  const href = useRouterState({ select: (s) => s.location.href });

  // `loading` is the provider's initial-resolution flag. While it is true the
  // session is simply unknown, so a null one means nothing yet — only once it
  // has resolved does a missing session mean the session was lost. Reaching
  // this component at all means beforeLoad already accepted a real user.
  const lost = !loading && !session;

  // One navigation per mount: re-renders while the redirect is in flight must
  // not queue a second one, and the explicit sign-out path does its own.
  const redirected = useRef(false);

  useEffect(() => {
    if (!lost || redirected.current) return;
    redirected.current = true;
    // Same convention as beforeLoad above; sign-in runs the value through
    // safeRedirect, so only internal paths survive.
    void navigate({ to: "/auth/sign-in", search: { redirect: href }, replace: true });
  }, [lost, href, navigate]);

  // Stop protecting content the moment the session is gone, rather than
  // rendering the shell until the navigation lands.
  if (lost) return null;
  return <Outlet />;
}
