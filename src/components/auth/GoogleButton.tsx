import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { lovable } from "@/integrations/lovable/index";
import { authErrorMessage } from "@/lib/auth";

/** Managed Google sign-in. Session is set by the helper; caller handles navigation. */
export function GoogleButton({ onSignedIn }: { onSignedIn?: () => void }) {
  const [busy, setBusy] = useState(false);

  return (
    <Button
      type="button"
      variant="secondary"
      className="min-h-11 w-full"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        const result = await lovable.auth.signInWithOAuth("google", {
          redirect_uri: window.location.origin,
        });
        if (result.error) {
          setBusy(false);
          toast.error(authErrorMessage(result.error.message));
          return;
        }
        if (result.redirected) return;
        setBusy(false);
        onSignedIn?.();
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden className="size-4">
        <path
          fill="#EA4335"
          d="M12 10.2v3.9h5.5c-.24 1.4-1.7 4.1-5.5 4.1A6.2 6.2 0 0 1 12 5.8c1.6 0 2.7.7 3.3 1.3l2.5-2.4A9.6 9.6 0 0 0 12 2a10 10 0 1 0 0 20c5.8 0 9.6-4.1 9.6-9.8 0-.7-.1-1.3-.2-2H12Z"
        />
      </svg>
      Continue with Google
    </Button>
  );
}
