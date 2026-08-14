import { useState } from "react";
import { toast } from "sonner";
import { Copy, Download, Link2, Printer, ShieldCheck, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Panel, StatusBadge, VerificationBadge } from "@/components/autocare/ui";
import { bucketOf, documentStatus, useAutoCare } from "@/lib/autocare-store";
import { printPassport } from "@/lib/passport-print";
import { formatDate, km, naira, orDash, todayISO, vehicleLabel } from "@/lib/autocare-data";

/**
 * Digital Vehicle Passport — the complete, verifiable history of one vehicle.
 * Workshop-confirmed records are separated from owner-entered ones so a buyer or
 * mechanic can judge trust at a glance.
 */
export function VehiclePassport({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const {
    vehicle,
    health,
    records,
    maintenance,
    fuel,
    expenses,
    documents,
    state,
    createShareLink,
    revokeShareLink,
  } = useAutoCare();
  const [busy, setBusy] = useState(false);

  if (!vehicle || !health) return null;

  const verified = records.filter((r) => r.verification === "verified");
  const selfReported = records.filter((r) => r.verification === "self");
  const overdue = maintenance.filter((m) => bucketOf(m, vehicle.mileage) === "due");
  const upcoming = maintenance.filter((m) => bucketOf(m, vehicle.mileage) !== "due");
  const token = state.shares[vehicle.id];
  const shareUrl =
    token && typeof window !== "undefined"
      ? `${window.location.origin}/passport/${token}`
      : undefined;

  const download = () => {
    setBusy(true);
    try {
      const lines = [
        "AUTOCARE — DIGITAL VEHICLE PASSPORT",
        `Generated ${formatDate(todayISO())}`,
        "",
        `Vehicle: ${vehicleLabel(vehicle)} ${vehicle.trim}`,
        `VIN: ${vehicle.vin}   Plate: ${vehicle.plate}`,
        `Fuel: ${orDash(vehicle.fuelType)}   Transmission: ${orDash(vehicle.transmission)}`,
        `Mileage: ${km(vehicle.mileage)}`,
        "",
        `Health score: ${health.score}/100`,
        ...health.rows.map((r) => `  ${r.label}: ${r.score}/${r.max} (${r.detail})`),
        "",
        "VERIFIED SERVICE RECORDS",
        ...(verified.length
          ? verified.map(
              (r) =>
                `  [Verified] ${formatDate(r.date)} · ${r.type} · ${km(r.mileage)} · ${r.workshop ?? "—"}`,
            )
          : ["  None"]),
        "",
        "SELF-REPORTED SERVICE RECORDS",
        ...(selfReported.length
          ? selfReported.map(
              (r) => `  [Self-reported] ${formatDate(r.date)} · ${r.type} · ${km(r.mileage)}`,
            )
          : ["  None"]),
        "",
        "MAINTENANCE",
        ...overdue.map((m) => `  [Overdue] ${m.type} · due ${formatDate(m.dueDate)}`),
        ...upcoming.map(
          (m) => `  [Upcoming] ${m.type} · due ${formatDate(m.dueDate)} at ${km(m.dueMileage)}`,
        ),
        "",
        `Fuel entries: ${fuel.length}`,
        `Recorded spend: ${naira(expenses.reduce((s, e) => s + e.amount, 0))}`,
        "",
        "DOCUMENTS",
        ...documents.map(
          (d) => `  ${d.name} · expires ${formatDate(d.expires)} (${documentStatus(d.expires)})`,
        ),
        "",
        "Health scores are estimates based on recorded data, not a professional diagnosis.",
      ].join("\n");

      const blob = new Blob([lines], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `autocare-passport-${vehicle.plate.replace(/\s/g, "")}.txt`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Passport downloaded");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] w-[calc(100vw-1.5rem)] max-w-2xl overflow-y-auto sm:w-full">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="size-5 text-primary" /> Digital Vehicle Passport
          </DialogTitle>
          <DialogDescription>
            Your vehicle's complete digital history, built over time · generated{" "}
            {formatDate(todayISO())}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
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

          <Panel title={`🛡️ Verified records (${verified.length})`}>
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

          <Panel title={`📝 Self-reported records (${selfReported.length})`}>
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
                  Document · {d.name} · expires {formatDate(d.expires)}
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Share">
            {shareUrl ? (
              <div className="space-y-2">
                <p className="break-all rounded-xl border border-border bg-surface p-3 text-xs">
                  {shareUrl}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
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
                    onClick={() => {
                      revokeShareLink(vehicle.id);
                      toast("Share link revoked");
                    }}
                  >
                    <Trash2 /> Revoke
                  </Button>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Read-only. Recipients see vehicle, health and service history with verification
                  status — never your contact details, documents or expenses.
                </p>
              </div>
            ) : (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  createShareLink(vehicle.id);
                  toast.success("Share link generated");
                }}
              >
                <Link2 /> Generate shareable link
              </Button>
            )}
          </Panel>
        </div>

        <DialogFooter className="gap-2 sm:justify-between">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                const ok = printPassport({ vehicle, health, verified, selfReported });
                if (!ok) toast.error("Allow pop-ups to print your passport");
              }}
            >
              <Printer /> Print / PDF
            </Button>
            <Button disabled={busy} onClick={download}>
              <Download /> Download
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
