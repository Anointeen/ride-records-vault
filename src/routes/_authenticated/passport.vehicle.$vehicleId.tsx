import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Copy, Link2, Printer, ShieldCheck, Trash2 } from "lucide-react";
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
  const { state, hydrated, createShareLink, revokeShareLink } = useAutoCare();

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
  const spend = state.expenses
    .filter((e) => e.vehicleId === vehicle.id)
    .reduce((s, e) => s + e.amount, 0);

  const token = state.shares[vehicle.id];
  const shareUrl =
    token && typeof window !== "undefined"
      ? `${window.location.origin}/passport/${token}`
      : undefined;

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

        <Panel title="Maintenance & documents">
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
            {documents.map((d) => (
              <li key={d.id}>
                Document · {d.name} · expires {formatDate(d.expires)} ({documentStatus(d.expires)})
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Share this passport">
          {shareUrl ? (
            <div className="space-y-2">
              <p className="break-all rounded-xl border border-border bg-surface p-3 text-xs">
                {shareUrl}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  className="min-h-11"
                  onClick={() => {
                    navigator.clipboard?.writeText(shareUrl);
                    toast.success("Link copied");
                  }}
                >
                  <Copy /> Copy link
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="min-h-11"
                  onClick={() => {
                    revokeShareLink(vehicle.id);
                    toast("Share link revoked");
                  }}
                >
                  <Trash2 /> Revoke
                </Button>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Read-only. Buyers and mechanics see the vehicle, health score and service history
                with verification status — never your contact details, documents or expenses.
              </p>
            </div>
          ) : (
            <Button
              size="sm"
              variant="secondary"
              className="min-h-11"
              onClick={() => {
                createShareLink(vehicle.id);
                toast.success("Share link generated");
              }}
            >
              <Link2 /> Generate shareable link
            </Button>
          )}
        </Panel>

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
