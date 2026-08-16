import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { MailCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthLayout, FieldError } from "@/components/auth/AuthLayout";
import { supabase } from "@/integrations/supabase/client";
import { authErrorMessage, emailPattern, useAuth } from "@/lib/auth";

export const Route = createFileRoute("/auth/verify-email")({
  ssr: false,
  validateSearch: (search: Record<string, unknown>) => ({
    email: typeof search["email"] === "string" ? (search["email"] as string) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Verify Your Email | AutoCare" },
      {
        name: "description",
        content: "Verify your email address to secure your AutoCare account.",
      },
      { property: "og:title", content: "Verify Your Email | AutoCare" },
      {
        property: "og:description",
        content: "Verify your email address to secure your AutoCare account.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: VerifyEmail,
});

function VerifyEmail() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const { session, loading } = useAuth();
  const [email, setEmail] = useState(search.email ?? "");
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && session) {
      toast.success("Your email has been verified.");
      void navigate({ to: "/onboarding", replace: true });
    }
  }, [loading, session, navigate]);

  const resend = async () => {
    if (!emailPattern.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    setError(undefined);
    setBusy(true);
    const { error: err } = await supabase.auth.resend({
      type: "signup",
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: window.location.origin },
    });
    setBusy(false);
    if (err) {
      toast.error(authErrorMessage(err.message));
      return;
    }
    toast.success("Verification email sent.");
    setEditing(false);
  };

  return (
    <AuthLayout
      title="Verify Your Email"
      subtitle="We've sent a verification link to your email address. Please verify your email to secure your AutoCare account."
      footer={
        <Link to="/auth/sign-in" className="font-medium text-primary">
          Back to Sign In
        </Link>
      }
    >
      <div className="space-y-4">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-primary/15 text-primary">
          <MailCheck className="size-6" />
        </span>

        {editing ? (
          <div className="space-y-1.5">
            <Label htmlFor="email">Email Address</Label>
            <Input
              id="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={!!error || undefined}
              className="min-h-11"
            />
            <FieldError id="email-error">{error}</FieldError>
          </div>
        ) : (
          <p className="break-words text-center text-sm text-muted-foreground">
            {email ? email : "Check the inbox you signed up with."}
          </p>
        )}

        <Button className="min-h-11 w-full" onClick={resend} disabled={busy}>
          {busy ? "Sending…" : "Resend Verification Email"}
        </Button>
        <Button
          variant="secondary"
          className="min-h-11 w-full"
          onClick={() => setEditing((v) => !v)}
        >
          {editing ? "Cancel" : "Change Email Address"}
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          Already verified? Sign in to continue to AutoCare.
        </p>
      </div>
    </AuthLayout>
  );
}
