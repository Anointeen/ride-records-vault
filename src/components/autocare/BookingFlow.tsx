import { useEffect, useMemo, useState } from "react";
import { BadgeCheck, Check, ChevronLeft, MapPin, Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Panel, StatusBadge } from "@/components/autocare/ui";
import { useAutoCare } from "@/lib/autocare-store";
import {
  bookingStatusMeta,
  formatDate,
  formatShortDate,
  isPastSlot,
  naira,
  serviceCatalog,
  toISODate,
  todayISO,
  vehicleLabel,
  type Booking,
} from "@/lib/autocare-data";
import { cn } from "@/lib/utils";

/** Deterministic pseudo-availability so slots stay stable between renders. */
function hash(str: string) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 9973;
  return h;
}

function nextDays(count: number) {
  const out: string[] = [];
  const d = new Date(`${todayISO()}T00:00:00`);
  for (let i = 1; i <= count; i++) {
    const n = new Date(d);
    n.setDate(d.getDate() + i);
    out.push(toISODate(n));
  }
  return out;
}

export interface BookingFlowPreset {
  providerId?: string;
  service?: string;
  maintenanceId?: string;
}

const steps = ["Provider", "Service", "Vehicle", "Date & time", "Details", "Confirm"];

export function BookingFlow({
  open,
  onOpenChange,
  preset,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  preset?: BookingFlowPreset;
}) {
  const { providers, vehicles, selectedVehicleId, createBooking, selectVehicle } = useAutoCare();
  const [step, setStep] = useState(0);
  const [providerId, setProviderId] = useState<string | undefined>();
  const [service, setService] = useState<string | undefined>();
  const [vehicleId, setVehicleId] = useState<string | undefined>();
  const [date, setDate] = useState<string | undefined>();
  const [time, setTime] = useState<string | undefined>();
  const [notes, setNotes] = useState("");
  const [created, setCreated] = useState<Booking | null>(null);

  useEffect(() => {
    if (!open) return;
    setStep(preset?.providerId ? (preset?.service ? 2 : 1) : 0);
    setProviderId(preset?.providerId);
    setService(preset?.service);
    setVehicleId(selectedVehicleId ?? vehicles[0]?.id);
    setDate(undefined);
    setTime(undefined);
    setNotes("");
    setCreated(null);
  }, [open, preset?.providerId, preset?.service, selectedVehicleId, vehicles]);

  const provider = providers.find((p) => p.id === providerId);
  const vehicle = vehicles.find((v) => v.id === vehicleId);

  const recommended = useMemo(() => {
    const list = preset?.service
      ? providers.filter((p) => p.services.includes(preset.service!))
      : providers;
    const pool = list.length ? list : providers;
    return [...pool].sort(
      (a, b) =>
        Number(b.verified) - Number(a.verified) ||
        b.rating - a.rating ||
        a.distanceKm - b.distanceKm,
    );
  }, [providers, preset?.service]);

  // Deliberately not memoised: this dialog stays mounted, and a cached day list
  // would still be offering yesterday's dates in a tab left open overnight.
  const days = nextDays(12);
  const dayAvailable = (d: string) =>
    !!provider && !isPastSlot(d) && hash(provider.id + d) % 5 !== 0;
  const slotAvailable = (d: string, t: string) =>
    !!provider && !isPastSlot(d, t) && hash(provider.id + d + t) % 4 !== 0;

  const estimate = useMemo(() => {
    if (!provider || !service) return undefined;
    const low = Number(provider.priceRange.replace(/[^\d–-]/g, "").split(/[–-]/)[0]) || 20000;
    return low + (hash(service) % 6) * 5000;
  }, [provider, service]);

  const canContinue = [!!providerId, !!service, !!vehicleId, !!date && !!time, true, true][step];

  const submit = () => {
    if (!providerId || !service || !vehicleId || !date || !time) return;
    let booking: Booking;
    try {
      booking = createBooking({
        vehicleId,
        providerId,
        service,
        date,
        time,
        price: estimate,
        notes: notes.trim() || undefined,
        maintenanceId: preset?.maintenanceId,
      });
    } catch {
      // No booking is created — send the user back to pick a live slot.
      setDate(undefined);
      setTime(undefined);
      setStep(3);
      toast.error("That appointment time has already passed", {
        description: "Please choose a later date and time.",
      });
      return;
    }
    // Keep the whole app on the vehicle that was just booked, so the booking,
    // activity and (later) verified record are visible where the user expects them.
    if (vehicleId !== selectedVehicleId) selectVehicle(vehicleId);
    setCreated(booking);
    toast.success("Booking requested", { description: `Reference ${booking.ref}` });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] w-[calc(100vw-1.5rem)] max-w-lg overflow-y-auto sm:w-full">
        {created ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <span className="grid size-8 place-items-center rounded-full bg-success/15 text-success">
                  <Check className="size-4" />
                </span>
                Booking confirmed
              </DialogTitle>
              <DialogDescription>Reference {created.ref}</DialogDescription>
            </DialogHeader>
            <Panel>
              <dl className="divide-y divide-border text-sm">
                {[
                  ["Reference", created.ref],
                  ["Provider", provider?.name ?? "—"],
                  ["Vehicle", vehicle ? vehicleLabel(vehicle) : "—"],
                  ["Service", created.service],
                  ["Date", formatDate(created.date)],
                  ["Time", created.time],
                  ["Location", provider?.address ?? "—"],
                  [
                    "Estimated price",
                    created.price ? `${naira(created.price)} est.` : "On inspection",
                  ],
                ].map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 py-2.5">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="break-words text-right">{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-3">
                <StatusBadge
                  status={bookingStatusMeta[created.status].tone}
                  label={bookingStatusMeta[created.status].label}
                />
              </div>
            </Panel>
            <p className="text-xs text-muted-foreground">
              The provider will confirm shortly. Once the work is done, mark the booking completed
              and it joins this vehicle's history and passport as a 📝 self-reported record.
            </p>
            <DialogFooter>
              <Button onClick={() => onOpenChange(false)}>Done</Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Book a service</DialogTitle>
              <DialogDescription>
                Step {step + 1} of {steps.length} · {steps[step]}
              </DialogDescription>
            </DialogHeader>

            <ol className="grid grid-cols-6 gap-1">
              {steps.map((s, i) => (
                <li
                  key={s}
                  className={cn("h-1.5 rounded-full", i <= step ? "bg-primary" : "bg-muted")}
                />
              ))}
            </ol>

            <div className="min-h-[240px] space-y-3">
              {step === 0 &&
                recommended.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setProviderId(p.id)}
                    className={cn(
                      "w-full rounded-2xl border p-3 text-left transition-colors",
                      p.id === providerId
                        ? "border-primary bg-primary/10"
                        : "border-border bg-surface",
                    )}
                  >
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 truncate text-sm font-semibold">
                          {p.name}
                          {p.verified ? (
                            <BadgeCheck className="size-4 shrink-0 text-primary" />
                          ) : null}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {p.category} · {p.distanceKm} km · {p.address}
                        </p>
                        <p className="mt-1 truncate text-xs text-muted-foreground">
                          {p.priceRange} · {p.hours}
                        </p>
                      </div>
                      <span className="flex shrink-0 items-center gap-1 text-xs">
                        <Star className="size-3.5 fill-warning text-warning" />
                        {p.rating}
                        <span className="text-muted-foreground">({p.reviews})</span>
                      </span>
                    </div>
                  </button>
                ))}

              {step === 1 && (
                <div className="grid gap-2 sm:grid-cols-2">
                  {(provider ? provider.services : serviceCatalog).map((s) => (
                    <button
                      key={s}
                      onClick={() => setService(s)}
                      className={cn(
                        "min-h-11 rounded-xl border px-3 py-2.5 text-left text-sm",
                        s === service
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border bg-surface",
                      )}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}

              {step === 2 && (
                <div className="space-y-2">
                  {vehicles.map((v) => (
                    <button
                      key={v.id}
                      onClick={() => setVehicleId(v.id)}
                      className={cn(
                        "w-full rounded-xl border px-3 py-3 text-left text-sm",
                        v.id === vehicleId
                          ? "border-primary bg-primary/10"
                          : "border-border bg-surface",
                      )}
                    >
                      <span className="block font-medium">{vehicleLabel(v)}</span>
                      <span className="block text-xs text-muted-foreground">
                        {v.plate} · {v.mileage.toLocaleString("en-US")} km
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {step === 3 && provider && (
                <div className="space-y-4">
                  <div>
                    <p className="mb-2 text-xs font-medium text-muted-foreground">
                      Available dates
                    </p>
                    <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
                      {days.map((d) => {
                        const avail = dayAvailable(d);
                        return (
                          <button
                            key={d}
                            disabled={!avail}
                            onClick={() => {
                              setDate(d);
                              setTime(undefined);
                            }}
                            className={cn(
                              "min-h-16 w-20 shrink-0 rounded-xl border px-2 py-2 text-center text-xs",
                              !avail && "cursor-not-allowed opacity-40",
                              d === date
                                ? "border-primary bg-primary/10 text-primary"
                                : "border-border bg-surface",
                            )}
                          >
                            <span className="block">{formatShortDate(d).split(",")[0]}</span>
                            <span className="block text-sm font-semibold">
                              {formatShortDate(d).split(", ")[1]}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  {date ? (
                    <div>
                      <p className="mb-2 text-xs font-medium text-muted-foreground">Time slots</p>
                      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                        {provider.slots.map((t) => {
                          const avail = slotAvailable(date, t);
                          return (
                            <button
                              key={t}
                              disabled={!avail}
                              onClick={() => setTime(t)}
                              className={cn(
                                "min-h-11 rounded-xl border text-sm",
                                !avail && "cursor-not-allowed line-through opacity-40",
                                t === time
                                  ? "border-primary bg-primary/10 text-primary"
                                  : "border-border bg-surface",
                              )}
                            >
                              {t}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Pick a date to see available times.
                    </p>
                  )}
                </div>
              )}

              {step === 4 && (
                <div className="space-y-3">
                  <BookingSummary
                    provider={provider?.name}
                    address={provider?.address}
                    vehicle={vehicle ? vehicleLabel(vehicle) : undefined}
                    service={service}
                    date={date}
                    time={time}
                    estimate={estimate}
                  />
                  <div>
                    <label htmlFor="booking-notes" className="mb-1.5 block text-xs font-medium">
                      Additional notes
                    </label>
                    <Textarea
                      id="booking-notes"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Anything the workshop should know?"
                      rows={3}
                    />
                  </div>
                </div>
              )}

              {step === 5 && (
                <div className="space-y-3">
                  <BookingSummary
                    provider={provider?.name}
                    address={provider?.address}
                    vehicle={vehicle ? vehicleLabel(vehicle) : undefined}
                    service={service}
                    date={date}
                    time={time}
                    estimate={estimate}
                    notes={notes}
                  />
                  <p className="text-xs text-muted-foreground">
                    Confirming sends this request to {provider?.name}. You can cancel or reschedule
                    from My bookings while the booking is Pending or Confirmed.
                  </p>
                </div>
              )}
            </div>

            <DialogFooter className="gap-2 sm:justify-between">
              <Button
                variant="ghost"
                onClick={() => (step === 0 ? onOpenChange(false) : setStep((s) => s - 1))}
              >
                <ChevronLeft /> {step === 0 ? "Cancel" : "Back"}
              </Button>
              {step < steps.length - 1 ? (
                <Button disabled={!canContinue} onClick={() => setStep((s) => s + 1)}>
                  Continue
                </Button>
              ) : (
                <Button onClick={submit}>Confirm booking</Button>
              )}
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function BookingSummary({
  provider,
  address,
  vehicle,
  service,
  date,
  time,
  estimate,
  notes,
}: {
  provider?: string;
  address?: string;
  vehicle?: string;
  service?: string;
  date?: string;
  time?: string;
  estimate?: number;
  notes?: string;
}) {
  const rows: [string, string][] = [
    ["Vehicle", vehicle ?? "—"],
    ["Provider", provider ?? "—"],
    ["Service", service ?? "—"],
    ["Date", date ? formatDate(date) : "—"],
    ["Time", time ?? "—"],
    ["Location", address ?? "—"],
    ["Estimated price", estimate ? `${naira(estimate)} est.` : "On inspection"],
  ];
  if (notes?.trim()) rows.push(["Notes", notes.trim()]);
  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      <dl className="divide-y divide-border text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 py-2">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="break-words text-right">{v}</dd>
          </div>
        ))}
      </dl>
      {address ? (
        <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
          <MapPin className="size-3.5" /> {address}
        </p>
      ) : null}
    </div>
  );
}
