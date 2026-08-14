import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthLayout, FieldError, PasswordInput } from "@/components/auth/AuthLayout";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { supabase } from "@/integrations/supabase/client";
import { authErrorMessage, emailPattern, useAuth } from "@/lib/auth";

export const Route = createFileRoute("/auth/sign-in")({
  validateSearch: (search: Record<string, unknown>): { redirect?: string } =>
    typeof search["redirect"] === "string" ? { redirect: search["redirect"] } : {},

  head: () => ({
    meta: [
      { title: "Sign In | AutoCare" },
      {
        name: "description",
        content:
          "Sign in to AutoCare to manage your vehicles, maintenance schedule and service history.",
      },
      { property: "og:title", content: "Sign In | AutoCare" },
      {
        property: "og:description",
        content: "Sign in to continue managing your vehicles with AutoCare.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SignIn,
});

/** Only same-origin relative paths are allowed as a post-login destination. */
export function safeRedirect(value: string | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/dashboard";
  return value;
}

function SignIn() {
  const navigate = useNavigate();
  const { redirect } = Route.useSearch();
  const { session, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [busy, setBusy] = useState(false);

  const target = safeRedirect(redirect);

  useEffect(() => {
    if (!loading && session) void navigate({ to: target, replace: true });
  }, [loading, session, target, navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!emailPattern.test(email.trim())) next.email = "Please enter a valid email address.";
    if (!password) next.password = "Please enter your password.";
    setErrors(next);
    if (Object.keys(next).length) return;

    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    setBusy(false);
    if (error) {
      if (error.message.toLowerCase().includes("email not confirmed")) {
        toast.error("Please verify your email address before signing in.");
        void navigate({ to: "/auth/verify-email", search: { email: email.trim().toLowerCase() } });
        return;
      }
      toast.error(authErrorMessage(error.message));
      return;
    }
    void navigate({ to: target, replace: true });
  };

  return (
    <AuthLayout
      title="Welcome Back"
      subtitle="Sign in to continue managing your vehicles with AutoCare."
      footer={
        <span className="text-muted-foreground">
          Don't have an account?{" "}
          <Link to="/auth/sign-up" className="font-medium text-primary">
            Create Account
          </Link>
        </span>
      }
    >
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
            aria-invalid={!!errors.email || undefined}
            className="min-h-11"
          />
          <FieldError id="email-error">{errors.email}</FieldError>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="password">Password</Label>
            <Link to="/auth/forgot-password" className="text-xs font-medium text-primary">
              Forgot Password?
            </Link>
          </div>
          <PasswordInput
            id="password"
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
            invalid={!!errors.password}
          />
          <FieldError id="password-error">{errors.password}</FieldError>
        </div>

        <Button type="submit" className="min-h-11 w-full" disabled={busy}>
          {busy ? "Signing in…" : "Sign In"}
        </Button>

        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          or
          <span className="h-px flex-1 bg-border" />
        </div>

        <GoogleButton onSignedIn={() => void navigate({ to: target, replace: true })} />
      </form>
    </AuthLayout>
  );
}
