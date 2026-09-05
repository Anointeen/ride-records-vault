import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { Printer, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel, StatusBadge, VerificationBadge, EmptyState } from "@/components/autocare/ui";
import { computeHealth } from "@/lib/autocare-store";
import { formatDate, km, orDash, todayISO, vehicleLabel } from "@/lib/autocare-data";
import { printPassport } from "@/lib/passport-print";
import { getSharedPassport } from "@/lib/passport-share.functions";

export const Route = createFileRoute("/passport/$token")({
  head: () => ({
    meta: [
      { title: "Shared Vehicle Passport | AutoCare" },
      {
        name: "description",
        content:
          "A read-only AutoCare vehicle passport: verified service history, self-reported records and an estimated health score.",
      },
      { property: "og:title", content: "Shared Vehicle Passport | AutoCare" },
      {
        property: "og:description",
        content: "Verified vehicle history shared securely through AutoCare.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SharedPassport,
});

function SharedPassport() {
  const { token } = Route.useParams();
  const fetchPassport = useServerFn(getSharedPassport);
  const { data, isPending } = useQuery({
    queryKey: ["shared-passport", token],
    queryFn: () => fetchPassport({ data: { token } }),
  });

  if (isPending) {
    return <Frame>{null}</Frame>;
  }

  if (!data) {
    return (
      <Frame>
        <EmptyState
          title="This passport link is not available."
          body="The link may have been revoked by the owner, or it was never valid."
        />
      </Frame>
    );
  }

  const { vehicle } = data;
  const health = computeHealth(vehicle, data.maintenance, data.records, data.documents);
  const records = [...data.records].sort((a, b) => b.date.localeCompare(a.date));
  const verified = records.filter((r) => r.verification === "verified");
  const selfReported = records.filter((r) => r.verification === "self");

  return (
    <Frame>
      <header className="space-y-1">
        <p className="flex items-center gap-2 text-sm font-medium text-primary">
          <ShieldCheck className="size-4" /> AutoCare Digital Vehicle Passport
        </p>
        <h1 className="text-2xl font-semibold tracking-tight">
          {vehicleLabel(vehicle)} {vehicle.trim}
        </h1>
        <p className="text-sm text-muted-foreground">
          Read-only copy shared by the owner · generated {formatDate(todayISO())}
        </p>
      </header>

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

      <Panel title={`Verified records (${verified.length})`}>
        {verified.length === 0 ? (
          <p className="text-xs text-muted-foreground">No verified records yet.</p>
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

      <Panel title={`Self-reported records (${selfReported.length})`}>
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

      <Panel title={`Documents on file (${data.documents.length})`}>
        {data.documents.length === 0 ? (
          <p className="text-xs text-muted-foreground">No documents recorded for this vehicle.</p>
        ) : (
          <>
            <ul className="divide-y divide-border">
              {data.documents.map((d) => (
                <li
                  key={d.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <p className="truncate text-sm">{d.name}</p>
                  <p className="shrink-0 text-xs text-muted-foreground">
                    {d.expires ? `Expires ${formatDate(d.expires)}` : "No expiry recorded"}
                  </p>
                </li>
              ))}
            </ul>
            {/* Names and dates only. The files themselves are never exposed to a
                shared link — see the note below. */}
            <p className="mt-3 text-[11px] text-muted-foreground">
              Listed for reference. Ask the owner directly if you need to see a document itself.
            </p>
          </>
        )}
      </Panel>

      <div className="flex flex-wrap gap-2">
        <Button
          onClick={() =>
            printPassport({ vehicle, health, verified, selfReported, publicView: true })
          }
        >
          <Printer /> Print / Save as PDF
        </Button>
      </div>

      <p className="text-xs text-muted-foreground">
        A read-only copy of one vehicle. It never includes the owner's contact details, their other
        vehicles, their expenses, or the document files themselves — document names and expiry dates
        are listed for reference only. Health scores are estimates based on recorded data, not a
        professional diagnosis.
      </p>
    </Frame>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto w-full max-w-2xl space-y-4 px-4 py-8 sm:px-6">{children}</main>;
}
