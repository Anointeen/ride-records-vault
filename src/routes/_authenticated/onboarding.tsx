import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Car, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldError } from "@/components/auth/AuthLayout";
import { ThemeToggle } from "@/components/ThemeToggle";
import { todayISO } from "@/lib/autocare-data";
import { useAutoCare } from "@/lib/autocare-store";
import { displayName, useAuth } from "@/lib/auth";

export const Route = createFileRoute("/_authenticated/onboarding")({
  head: () => ({
    meta: [
      { title: "Welcome to AutoCare — Set Up Your Garage" },
      {
        name: "description",
        content: "Add your first vehicle to finish setting up your AutoCare garage.",
      },
      { property: "og:title", content: "Welcome to AutoCare — Set Up Your Garage" },
      {
        property: "og:description",
        content: "Add your first vehicle to finish setting up your AutoCare garage.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Onboarding,
});

function Onboarding() {
  const navigate = useNavigate();
  const { profile, user, updateProfile } = useAuth();
  const { addVehicle } = useAutoCare();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    make: "",
    model: "",
    year: "",
    vin: "",
    plate: "",
    mileage: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = (key: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [key]: v }));

  const finish = async (added: boolean) => {
    setBusy(true);
    try {
      await updateProfile({ onboarded: true });
    } catch (err) {
      // Best-effort flag — onboarding still completes, but never silently.
      console.error("[AutoCare] could not mark profile onboarded", err);
    }
    setBusy(false);
    if (added) setStep(3);
    else void navigate({ to: "/dashboard", replace: true });
  };

  const saveVehicle = async () => {
    const next: Record<string, string> = {};
    if (!form.make.trim()) next["make"] = "Please enter the make.";
    if (!form.model.trim()) next["model"] = "Please enter the model.";
    const year = Number(form.year);
    if (!year || year < 1950 || year > new Date().getFullYear() + 1)
      next["year"] = "Please enter a valid year.";
    const mileage = Number(form.mileage);
    if (!Number.isFinite(mileage) || mileage < 0)
      next["mileage"] = "Please enter the current mileage.";
    setErrors(next);
    if (Object.keys(next).length) return;

    addVehicle({
      nickname: `${form.make.trim()} ${form.model.trim()}`,
      make: form.make.trim(),
      model: form.model.trim(),
      year,
      trim: "",
      transmission: "",
      fuelType: "",
      mileage,
      plate: form.plate.trim(),
      vin: form.vin.trim(),
      photo: "",
      ownedSince: todayISO(),
    });
    toast.success("Vehicle added to your garage");
    await finish(true);
  };

  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <span className="flex min-w-0 items-center gap-2">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
              <Car className="size-5" />
            </span>
            <span className="truncate text-base font-semibold tracking-tight">AutoCare</span>
          </span>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto w-full max-w-lg px-4 pb-16 pt-8 sm:px-6">
        {step === 1 ? (
          <div className="space-y-5">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Welcome to AutoCare, {displayName(profile, user).split(" ")[0]}
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">Let's get your garage set up.</p>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-4 sm:p-6">
              <p className="text-sm font-medium">Step 1 · Add your first vehicle</p>
              <p className="mt-1 text-xs text-muted-foreground">
                We use it to build your maintenance schedule, health score and Digital Vehicle
                Passport.
              </p>
              <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row">
                <Button
                  variant="secondary"
                  className="min-h-11 w-full sm:w-auto"
                  disabled={busy}
                  onClick={() => void finish(false)}
                >
                  Skip for now
                </Button>
                <Button className="min-h-11 w-full sm:flex-1" onClick={() => setStep(2)}>
                  Add Your First Vehicle
                </Button>
              </div>
            </div>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-5">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Add Your First Vehicle
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">Step 2 of 3 · Vehicle details</p>
            </div>
            <div className="space-y-4 rounded-2xl border border-border bg-surface p-4 sm:p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                {(
                  [
                    ["make", "Make", "e.g. Toyota"],
                    ["model", "Model", "e.g. Corolla"],
                    ["year", "Year", "e.g. 2019"],
                    ["mileage", "Current Mileage (km)", "e.g. 84500"],
                    ["vin", "VIN (optional)", ""],
                    ["plate", "Registration Number (optional)", ""],
                  ] as const
                ).map(([key, label, placeholder]) => (
                  <div key={key} className="min-w-0 space-y-1.5">
                    <Label htmlFor={key}>{label}</Label>
                    <Input
                      id={key}
                      value={form[key]}
                      placeholder={placeholder}
                      inputMode={key === "year" || key === "mileage" ? "numeric" : undefined}
                      onChange={(e) => set(key)(e.target.value)}
                      aria-invalid={!!errors[key] || undefined}
                      className="min-h-11"
                    />
                    <FieldError id={`${key}-error`}>{errors[key]}</FieldError>
                  </div>
                ))}
              </div>
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Button
                  variant="secondary"
                  className="min-h-11 w-full sm:w-auto"
                  onClick={() => setStep(1)}
                >
                  Back
                </Button>
                <Button className="min-h-11 w-full sm:w-auto" onClick={() => void saveVehicle()}>
                  Save vehicle
                </Button>
              </div>
            </div>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="space-y-5 text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-primary/15 text-primary">
              <CheckCircle2 className="size-6" />
            </span>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Your AutoCare garage is ready.
            </h1>
            <p className="text-sm text-muted-foreground">
              Track maintenance, log fuel and expenses, book verified services and share your
              Digital Vehicle Passport.
            </p>
            <Button
              className="min-h-11 w-full"
              onClick={() => void navigate({ to: "/dashboard", replace: true })}
            >
              Go to Dashboard
            </Button>
          </div>
        ) : null}
      </main>
    </div>
  );
}
