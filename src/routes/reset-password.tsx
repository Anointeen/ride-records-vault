import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { AuthLayout, FieldError, PasswordInput } from "@/components/auth/AuthLayout";
import { supabase } from "@/integrations/supabase/client";
import { authErrorMessage, passwordStrength } from "@/lib/auth";

export const Route = createFileRoute("/reset-password")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Set a New Password | AutoCare" },
      { name: "description", content: "Choose a new password for your AutoCare account." },
      { property: "og:title", content: "Set a New Password | AutoCare" },
      { property: "og:description", content: "Choose a new password for your AutoCare account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    // Recovery links deliver a session in the URL hash; the client picks it up.
    void supabase.auth.getSession().then(({ data }) => setReady(!!data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      if (session) setReady(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    const strength = passwordStrength(password);
    if (password.length < 8) next.password = "Use at least 8 characters.";
    else if (strength.score <= 2)
      next.password = "That password is too weak. Mix upper and lower case, numbers or symbols.";
    if (password !== confirm) next.confirm = "The passwords do not match.";
    setErrors(next);
    if (Object.keys(next).length) return;

    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      toast.error(authErrorMessage(error.message));
      return;
    }
    setDone(true);
  };

  if (done) {
    return (
      <AuthLayout title="Password Updated">
        <div className="space-y-4 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-primary/15 text-primary">
            <CheckCircle2 className="size-6" />
          </span>
          <p className="text-sm">Your password has been updated successfully.</p>
          <Button
            className="min-h-11 w-full"
            onClick={async () => {
              await supabase.auth.signOut();
              void navigate({ to: "/auth/sign-in", replace: true });
            }}
          >
            Sign In
          </Button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Reset Password"
      subtitle="Choose a new password for your AutoCare account."
      footer={
        <Link to="/auth/sign-in" className="font-medium text-primary">
          Back to Sign In
        </Link>
      }
    >
      {!ready ? (
        <p className="text-sm text-muted-foreground">
          This reset link is invalid or has expired. Request a new one from{" "}
          <Link to="/auth/forgot-password" className="text-primary">
            Forgot Password
          </Link>
          .
        </p>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="password">New Password</Label>
            <PasswordInput
              id="password"
              value={password}
              onChange={setPassword}
              autoComplete="new-password"
              invalid={!!errors.password}
            />
            <FieldError id="password-error">{errors.password}</FieldError>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="confirm">Confirm New Password</Label>
            <PasswordInput
              id="confirm"
              value={confirm}
              onChange={setConfirm}
              autoComplete="new-password"
              invalid={!!errors.confirm}
            />
            <FieldError id="confirm-error">{errors.confirm}</FieldError>
          </div>
          <Button type="submit" className="min-h-11 w-full" disabled={busy}>
            {busy ? "Updating…" : "Reset Password"}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
