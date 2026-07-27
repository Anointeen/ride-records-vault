import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { FileText, Gauge, Plus } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Meter, Panel, StatTile, StatusBadge } from "@/components/autocare/ui";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import {
  documents,
  expenses,
  fuelLogs,
  healthCategories,
  km,
  maintenance,
  mileageTrend,
  naira,
  vehicles,
} from "@/lib/autocare-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/my-car")({
  head: () => ({
    meta: [
      { title: "My Car — Vehicle Profile & Health | AutoCare" },
      {
        name: "description",
        content:
          "View vehicle details, estimated health by system, maintenance schedule, mileage history and documents.",
      },
      { property: "og:title", content: "My Car — Vehicle Profile & Health | AutoCare" },
      {
        property: "og:description",
        content: "Vehicle details, health estimates, maintenance schedule and document reminders.",
      },
    ],
  }),
  component: MyCar,
});

function MyCar() {
  const [activeId, setActiveId] = useState(vehicles[0].id);
  const vehicle = vehicles.find((v) => v.id === activeId)!;

  return (
    <AppShell title="My Car" subtitle={`${vehicle.year} ${vehicle.make} ${vehicle.model} · ${vehicle.trim}`}>
      <div className="space-y-4">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {vehicles.map((v) => (
            <button
              key={v.id}
              onClick={() => setActiveId(v.id)}
              className={cn(
                "shrink-0 rounded-full border px-4 py-2 text-sm font-medium",
                v.id === activeId
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-border bg-surface text-muted-foreground",
              )}
            >
              {v.nickname}
            </button>
          ))}
          <button
            onClick={() => toast("Add vehicle form opens here")}
            className="grid size-10 shrink-0 place-items-center rounded-full border border-dashed border-border text-muted-foreground"
            aria-label="Add vehicle"
          >
            <Plus className="size-4" />
          </button>
        </div>

        <Panel>
          <div className="gradient-hero mb-4 grid h-36 place-items-center rounded-2xl border border-border text-muted-foreground">
            <span className="text-xs">Vehicle photo</span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <StatTile label="Mileage" value={km(vehicle.mileage)} />
            <StatTile label="Plate" value={vehicle.plate} />
            <StatTile label="Fuel" value={vehicle.fuelType} />
            <StatTile label="Transmission" value={vehicle.transmission} />
            <StatTile label="VIN" value={vehicle.vin} />
            <StatTile label="Health" value={`${vehicle.healthScore}/100`} />
          </div>
          <Button className="mt-4 w-full sm:w-auto" onClick={() => toast.success("Mileage updated")}>
            <Gauge /> Update mileage
          </Button>
        </Panel>

        <Tabs defaultValue="health">
          <TabsList className="w-full justify-start overflow-x-auto">
            <TabsTrigger value="health">Health</TabsTrigger>
            <TabsTrigger value="maintenance">Maintenance</TabsTrigger>
            <TabsTrigger value="mileage">Mileage</TabsTrigger>
            <TabsTrigger value="documents">Documents</TabsTrigger>
          </TabsList>

          <TabsContent value="health" className="mt-4 space-y-4">
            <Panel title="Estimated health by system">
              <ul className="space-y-4">
                {healthCategories.map((c) => (
                  <li key={c.name}>
                    <div className="mb-1.5 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                      <span className="truncate text-sm">{c.name}</span>
                      <StatusBadge status={c.status} label={`${c.score}`} />
                    </div>
                    <Meter value={c.score} status={c.status} />
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-muted-foreground">
                Health scores are estimates based on your recorded maintenance data and mileage. They are not
                professional diagnostic results.
              </p>
            </Panel>
          </TabsContent>

          <TabsContent value="maintenance" className="mt-4 space-y-4">
            {(["due", "soon", "upcoming", "completed"] as const).map((bucket) => {
              const items = maintenance.filter((m) => m.bucket === bucket);
              const titles = {
                due: "Due now",
                soon: "Due soon",
                upcoming: "Upcoming",
                completed: "Completed",
              };
              return (
                <Panel key={bucket} title={titles[bucket]}>
                  <ul className="divide-y divide-border">
                    {items.map((m) => (
                      <li key={m.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 first:pt-0 last:pb-0">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{m.type}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {m.note}
                            {m.workshop ? ` · ${m.workshop}` : ""}
                          </p>
                        </div>
                        <div className="shrink-0 text-right text-xs text-muted-foreground">
                          <p>{m.dueDate}</p>
                          <p>{m.cost ? naira(m.cost) : km(m.dueMileage)}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </Panel>
              );
            })}
          </TabsContent>

          <TabsContent value="mileage" className="mt-4 space-y-4">
            <Panel title="Mileage history">
              <ul className="divide-y divide-border">
                {mileageTrend
                  .slice()
                  .reverse()
                  .map((m, i, arr) => {
                    const prev = arr[i + 1];
                    return (
                      <li key={m.month} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-3 text-sm first:pt-0 last:pb-0">
                        <span className="text-muted-foreground">{m.month} 2026</span>
                        <span>
                          {km(m.km)}
                          {prev ? (
                            <span className="ml-2 text-xs text-primary">+{(m.km - prev.km).toLocaleString()}</span>
                          ) : null}
                        </span>
                      </li>
                    );
                  })}
              </ul>
            </Panel>
            <div className="grid grid-cols-2 gap-3">
              <StatTile label="Avg. monthly" value={km(1024)} />
              <StatTile label="Since purchase" value={km(vehicle.mileage)} />
            </div>
          </TabsContent>

          <TabsContent value="documents" className="mt-4">
            <Panel
              title="Documents"
              action={
                <Button size="sm" variant="secondary" onClick={() => toast("Upload document")}>
                  <FileText /> Upload
                </Button>
              }
            >
              <ul className="divide-y divide-border">
                {documents.map((d) => (
                  <li key={d.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{d.name}</p>
                      <p className="text-xs text-muted-foreground">Expires {d.expires}</p>
                    </div>
                    <StatusBadge
                      status={d.status}
                      label={d.status === "overdue" ? "Expired" : d.status === "attention" ? "Expiring" : "Valid"}
                    />
                  </li>
                ))}
              </ul>
            </Panel>
          </TabsContent>
        </Tabs>

        <div className="grid grid-cols-2 gap-3">
          <StatTile label="Fuel logs" value={`${fuelLogs.length}`} hint="Last 60 days" />
          <StatTile
            label="Total spend"
            value={naira(expenses.reduce((s, e) => s + e.amount, 0))}
            hint="Recorded expenses"
          />
        </div>
      </div>
    </AppShell>
  );
}
