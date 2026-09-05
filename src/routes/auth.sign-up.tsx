import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthLayout, FieldError, PasswordInput } from "@/components/auth/AuthLayout";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { supabase } from "@/integrations/supabase/client";
import { authErrorMessage, emailPattern, passwordStrength } from "@/lib/auth";
import { CitySelect, StateSelect } from "@/components/LocationSelects";

export const Route = createFileRoute("/auth/sign-up")({
  head: () => ({
    meta: [
      { title: "Create Your AutoCare Account" },
      {
        name: "description",
        content:
          "Create a free AutoCare account to manage vehicles, maintenance, service history and vehicle health in one place.",
      },
      { property: "og:title", content: "Create Your AutoCare Account" },
      {
        property: "og:description",
        content: "Start managing your vehicles, maintenance and service history with AutoCare.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SignUp,
});

interface Errors {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  state?: string;
  city?: string;
  password?: string;
  confirm?: string;
  terms?: string;
}

function SignUp() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    state: "",
    city: "",
    password: "",
    confirm: "",
  });
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  const set = (key: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [key]: v }));
  const strength = passwordStrength(form.password);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: Errors = {};
    if (!form.firstName.trim()) next.firstName = "Please enter your first name.";
    if (!form.lastName.trim()) next.lastName = "Please enter your last name.";
    if (!emailPattern.test(form.email.trim())) next.email = "Please enter a valid email address.";
    if (form.phone.trim() && !/^[+\d][\d\s-]{6,}$/.test(form.phone.trim()))
      next.phone = "Please enter a valid phone number.";
    if (!form.state) next.state = "Please select your state.";
    if (!form.city) next.city = "Please select your city.";
    if (form.password.length < 8) next.password = "Use at least 8 characters.";
    else if (strength.score <= 2)
      next.password = "That password is too weak. Mix upper and lower case, numbers or symbols.";
    if (form.password !== form.confirm) next.confirm = "The passwords do not match.";
    if (!agreed) next.terms = "Please accept the Terms of Service and Privacy Policy.";
    setErrors(next);
    if (Object.keys(next).length) return;

    setBusy(true);
    const email = form.email.trim().toLowerCase();
    const { data, error } = await supabase.auth.signUp({
      email,
      password: form.password,
      options: {
        emailRedirectTo: window.location.origin,
        data: {
          first_name: form.firstName.trim(),
          last_name: form.lastName.trim(),
          phone: form.phone.trim(),
          state: form.state,
          city: form.city,
        },
      },
    });
    setBusy(false);

    if (error) {
      const friendly = authErrorMessage(error.message);
      const raw = (error.message ?? "").toLowerCase();
      if (raw.includes("password")) setErrors((prev) => ({ ...prev, password: friendly }));
      if (raw.includes("already")) setErrors((prev) => ({ ...prev, email: friendly }));
      toast.error(friendly);
      return;
    }

    if (data.session) {
      // Email confirmation disabled — straight into onboarding.
      void navigate({ to: "/onboarding", replace: true });
      return;
    }

    void navigate({ to: "/auth/verify-email", search: { email } });
  };

  return (
    <AuthLayout
      title="Create Your AutoCare Account"
      subtitle="Create your account and start managing your vehicles, maintenance, service history, and vehicle health in one place."
      footer={
        <span className="text-muted-foreground">
          Already have an account?{" "}
          <Link to="/auth/sign-in" className="font-medium text-primary">
            Sign In
          </Link>
        </span>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="min-w-0 space-y-1.5">
            <Label htmlFor="firstName">First Name</Label>
            <Input
              id="firstName"
              autoComplete="given-name"
              value={form.firstName}
              onChange={(e) => set("firstName")(e.target.value)}
              aria-invalid={!!errors.firstName || undefined}
              className="min-h-11"
            />
            <FieldError id="firstName-error">{errors.firstName}</FieldError>
          </div>
          <div className="min-w-0 space-y-1.5">
            <Label htmlFor="lastName">Last Name</Label>
            <Input
              id="lastName"
              autoComplete="family-name"
              value={form.lastName}
              onChange={(e) => set("lastName")(e.target.value)}
              aria-invalid={!!errors.lastName || undefined}
              className="min-h-11"
            />
            <FieldError id="lastName-error">{errors.lastName}</FieldError>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="email">Email Address</Label>
          <Input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={form.email}
            onChange={(e) => set("email")(e.target.value)}
            aria-invalid={!!errors.email || undefined}
            className="min-h-11"
          />
          <FieldError id="email-error">{errors.email}</FieldError>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="phone">Phone Number</Label>
          <Input
            id="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="+234 800 000 0000"
            value={form.phone}
            onChange={(e) => set("phone")(e.target.value)}
            aria-invalid={!!errors.phone || undefined}
            className="min-h-11"
          />
          <FieldError id="phone-error">{errors.phone}</FieldError>
        </div>

        {/* Location sits after Phone: the contact block first, then where the
            driver is based. Two columns from sm, matching the First/Last name
            row at the top of this form. */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="state">State</Label>
            <StateSelect
              id="state"
              value={form.state}
              invalid={!!errors.state}
              // Changing state clears the city, so a stale pairing cannot survive.
              onChange={(state) => setForm((f) => ({ ...f, state, city: "" }))}
            />
            <FieldError id="state-error">{errors.state}</FieldError>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="city">City</Label>
            <CitySelect
              id="city"
              state={form.state}
              value={form.city}
              invalid={!!errors.city}
              onChange={set("city")}
            />
            <FieldError id="city-error">{errors.city}</FieldError>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <PasswordInput
            id="password"
            value={form.password}
            onChange={set("password")}
            autoComplete="new-password"
            invalid={!!errors.password}
          />
          {form.password && !errors.password ? (
            <p className="text-xs text-muted-foreground">Password strength: {strength.label}</p>
          ) : null}
          <FieldError id="password-error">{errors.password}</FieldError>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="confirm">Confirm Password</Label>
          <PasswordInput
            id="confirm"
            value={form.confirm}
            onChange={set("confirm")}
            autoComplete="new-password"
            invalid={!!errors.confirm}
          />
          <FieldError id="confirm-error">{errors.confirm}</FieldError>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-start gap-3">
            <Checkbox
              id="terms"
              checked={agreed}
              onCheckedChange={(v) => setAgreed(v === true)}
              className="mt-0.5"
            />
            <Label htmlFor="terms" className="text-xs font-normal leading-5 text-muted-foreground">
              I agree to the{" "}
              <Link to="/terms" className="text-primary">
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link to="/privacy" className="text-primary">
                Privacy Policy
              </Link>
              .
            </Label>
          </div>
          <FieldError id="terms-error">{errors.terms}</FieldError>
        </div>

        <Button type="submit" className="min-h-11 w-full" disabled={busy}>
          {busy ? "Creating account…" : "Create Account"}
        </Button>

        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          or
          <span className="h-px flex-1 bg-border" />
        </div>

        <GoogleButton onSignedIn={() => void navigate({ to: "/onboarding", replace: true })} />
      </form>
    </AuthLayout>
  );
}
