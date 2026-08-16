import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { MailCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthLayout, FieldError } from "@/components/auth/AuthLayout";
import { supabase } from "@/integrations/supabase/client";
import { authErrorMessage, emailPattern } from "@/lib/auth";

export const Route = createFileRoute("/auth/forgot-password")({
  head: () => ({
    meta: [
      { title: "Reset Your Password | AutoCare" },
      {
        name: "description",
        content: "Request a password reset link for your AutoCare account.",
      },
      { property: "og:title", content: "Reset Your Password | AutoCare" },
      {
        property: "og:description",
        content: "Request a password reset link for your AutoCare account.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ForgotPassword,
});

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailPattern.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    setError(undefined);
    setBusy(true);
    const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (err) {
      toast.error(authErrorMessage(err.message));
      return;
    }
    setSent(true);
  };

  return (
    <AuthLayout
      title="Forgot Password"
      subtitle="Enter your email address and we'll send you a link to reset your password."
      footer={
        <Link to="/auth/sign-in" className="font-medium text-primary">
          Back to Sign In
        </Link>
      }
    >
      {sent ? (
        <div className="space-y-4 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-primary/15 text-primary">
            <MailCheck className="size-6" />
          </span>
          <p className="text-sm">Check your email for instructions to reset your password.</p>
          <p className="text-xs text-muted-foreground">
            We sent the link to {email.trim().toLowerCase()}. It can take a minute to arrive.
          </p>
          <Button variant="secondary" className="min-h-11 w-full" onClick={() => setSent(false)}>
            Use a different email
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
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
          <Button type="submit" className="min-h-11 w-full" disabled={busy}>
            {busy ? "Sending…" : "Send Reset Link"}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
