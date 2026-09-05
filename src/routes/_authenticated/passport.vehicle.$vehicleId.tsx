import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Printer, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import {
  Panel,
  StatusBadge,
  VerificationBadge,
  EmptyState,
  DashboardSkeleton,
} from "@/components/autocare/ui";
import { bucketOf, computeHealth, documentStatus, useAutoCare } from "@/lib/autocare-store";
import { formatDate, km, naira, orDash, todayISO, vehicleLabel } from "@/lib/autocare-data";
import { PassportSharePanel } from "@/components/autocare/PassportSharePanel";
import { printPassport } from "@/lib/passport-print";

export const Route = createFileRoute("/_authenticated/passport/vehicle/$vehicleId")({
  head: () => ({
    meta: [
      { title: "Digital Vehicle Passport | AutoCare" },
      {
        name: "description",
        content:
          "The complete, verifiable maintenance history of your vehicle — verified service records, health score and an exportable, shareable report.",
      },
      { property: "og:title", content: "Digital Vehicle Passport | AutoCare" },
      {
        property: "og:description",
        content:
          "Compile your vehicle's verified maintenance history into one shareable, exportable report.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PassportPage,
});

function PassportPage() {
  const { vehicleId } = Route.useParams();
  const { state, hydrated } = useAutoCare();

  if (!hydrated) {
    return (
      <AppShell title="Vehicle Passport" subtitle="Loading…">
        <DashboardSkeleton />
      </AppShell>
    );
  }

  const vehicle = state.vehicles.find((v) => v.id === vehicleId) ?? null;

  if (!vehicle) {
    return (
      <AppShell title="Vehicle Passport" subtitle="Not found">
        <EmptyState
          title="We couldn't find that vehicle."
          body="It may have been removed. Pick a vehicle from your garage to view its passport."
        />
      </AppShell>
    );
  }

  const health = computeHealth(vehicle, state.maintenance, state.records, state.documents);
  const records = state.records
    .filter((r) => r.vehicleId === vehicle.id)
    .sort((a, b) => b.date.localeCompare(a.date));
  const verified = records.filter((r) => r.verification === "verified");
  const selfReported = records.filter((r) => r.verification === "self");
  const maintenance = state.maintenance.filter((m) => m.vehicleId === vehicle.id);
  const overdue = maintenance.filter((m) => bucketOf(m, vehicle.mileage) === "due");
  const upcoming = maintenance.filter((m) => bucketOf(m, vehicle.mileage) !== "due");
  const documents = state.documents.filter((d) => d.vehicleId === vehicle.id);
  // Newest first; every service record carries the odometer reading at the time.
  const mileageHistory = records.filter((r) => r.mileage > 0);
  const spend = state.expenses
    .filter((e) => e.vehicleId === vehicle.id)
    .reduce((s, e) => s + e.amount, 0);

  return (
    <AppShell
      title="Digital Vehicle Passport"
      subtitle={`${vehicleLabel(vehicle)} · ${vehicle.plate}`}
      backTo="/records"
    >
      <div className="space-y-4">
        <Panel>
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-sm font-medium text-primary">
                <ShieldCheck className="size-4" /> Verifiable ownership history
              </p>
              <h2 className="mt-1 text-xl font-semibold tracking-tight">
                {vehicleLabel(vehicle)} {vehicle.trim}
              </h2>
              <p className="text-sm text-muted-foreground">
                {verified.length} verified · {selfReported.length} self-reported records · generated{" "}
                {formatDate(todayISO())}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                className="min-h-11"
                onClick={() => {
                  const ok = printPassport({ vehicle, health, verified, selfReported });
                  if (!ok) toast.error("Allow pop-ups to export your passport");
                }}
              >
                <Printer /> Export PDF
              </Button>
            </div>
          </div>
        </Panel>

        <Panel title="Vehicle information">
          <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            {[
              ["Make & model", vehicleLabel(vehicle)],
              ["Trim", vehicle.trim],
              ["VIN", vehicle.vin],
              ["Registration", vehicle.plate],
              ["Mileage", km(vehicle.mileage)],
              ["Fuel", orDash(vehicle.fuelType)],
              ["Transmission", orDash(vehicle.transmission)],
              ["Owned since", formatDate(vehicle.ownedSince)],
              ["Recorded spend", naira(spend)],
            ].map(([k, v]) => (
              <div key={k} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="break-words text-right">{v}</dd>
              </div>
            ))}
          </dl>
        </Panel>

        <Panel title={`Vehicle health — ${health.score}/100`}>
          <StatusBadge status={health.status} />
          <ul className="mt-3 space-y-1.5 text-xs text-muted-foreground">
            {health.rows.map((r) => (
              <li key={r.label}>
                {r.label}: {r.score}/{r.max} · {r.detail}
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title={`Verified by provider (${verified.length})`}>
          {verified.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No verified records. Verification requires confirmation by the workshop that did the
              work, which AutoCare doesn't support yet.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {verified.map((r) => (
                <li
                  key={r.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm">{r.type}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {formatDate(r.date)} · {km(r.mileage)} · {r.workshop ?? "—"}
                    </p>
                  </div>
                  <VerificationBadge verification="verified" />
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title={`Self-reported (${selfReported.length})`}>
          {selfReported.length === 0 ? (
            <p className="text-xs text-muted-foreground">No self-reported records.</p>
          ) : (
            <ul className="divide-y divide-border">
              {selfReported.map((r) => (
                <li
                  key={r.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm">{r.type}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {formatDate(r.date)} · {km(r.mileage)}
                    </p>
                  </div>
                  <VerificationBadge verification="self" />
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Ownership & mileage">
          <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
              <dt className="text-muted-foreground">Owned since</dt>
              <dd className="text-right">{formatDate(vehicle.ownedSince)}</dd>
            </div>
            <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
              <dt className="text-muted-foreground">Current odometer</dt>
              <dd className="text-right tabular-nums">{km(vehicle.mileage)}</dd>
            </div>
          </dl>
          {/* The app keeps one mutable odometer value, so the only mileage
              history that genuinely exists is the reading stamped on each
              service record. Presented as exactly that, rather than implying a
              verified ownership chain the data cannot support. */}
          {mileageHistory.length ? (
            <>
              <p className="mt-4 text-xs font-medium">Odometer readings on record</p>
              <ul className="mt-1.5 space-y-1 text-xs text-muted-foreground">
                {mileageHistory.map((r) => (
                  <li key={r.id} className="tabular-nums">
                    {formatDate(r.date)} · {km(r.mileage)} · {r.type}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mt-4 text-xs text-muted-foreground">
              No odometer readings recorded yet. Each service record you add stamps one.
            </p>
          )}
        </Panel>

        <Panel title="Maintenance schedule">
          {overdue.length === 0 && upcoming.length === 0 ? (
            <p className="text-xs text-muted-foreground">Nothing scheduled for this vehicle.</p>
          ) : (
            <ul className="space-y-1.5 text-xs text-muted-foreground">
              {overdue.map((m) => (
                <li key={m.id}>
                  Overdue · {m.type} · {formatDate(m.dueDate)}
                </li>
              ))}
              {upcoming.map((m) => (
                <li key={m.id}>
                  Upcoming · {m.type} · {formatDate(m.dueDate)} at {km(m.dueMileage)}
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title={`Documents (${documents.length})`}>
          {documents.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No documents attached. Registration, insurance and inspection papers also raise your
              health score.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {documents.map((d) => (
                <li
                  key={d.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm">{d.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      Expires {formatDate(d.expires)}
                    </p>
                  </div>
                  <StatusBadge status={documentStatus(d.expires)} />
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <PassportSharePanel vehicleId={vehicle.id} />

        <p className="text-xs text-muted-foreground">
          Health scores are estimates based on recorded data, not a professional diagnosis.{" "}
          <Link to="/records" className="text-primary">
            Back to records
          </Link>
        </p>
      </div>
    </AppShell>
  );
}
