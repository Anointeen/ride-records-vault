import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { Panel, StatTile } from "@/components/autocare/ui";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import {
  expenses,
  fuelLogs,
  km,
  maintenance,
  monthlySpend,
  naira,
  vehicles,
} from "@/lib/autocare-data";

export const Route = createFileRoute("/records")({
  head: () => ({
    meta: [
      { title: "Records — Service History, Fuel & Expenses | AutoCare" },
      {
        name: "description",
        content:
          "One timeline for every service, fill-up and expense, with fuel efficiency, cost per km and monthly spend trends.",
      },
      { property: "og:title", content: "Records — Service History, Fuel & Expenses | AutoCare" },
      {
        property: "og:description",
        content: "Service history, fuel efficiency and expense breakdowns for your vehicle.",
      },
    ],
  }),
  component: Records,
});

function Records() {
  const totalFuelSpend = fuelLogs.reduce((s, f) => s + f.litres * f.pricePerLitre, 0);
  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
  const byCategory = expenses.reduce<Record<string, number>>((acc, e) => {
    acc[e.category] = (acc[e.category] ?? 0) + e.amount;
    return acc;
  }, {});
  const maxMonth = Math.max(...monthlySpend.map((m) => m.fuel + m.maintenance + m.other));
  const completed = maintenance.filter((m) => m.bucket === "completed");

  return (
    <AppShell title="Records" subtitle="Service history, fuel and expenses">
      <Tabs defaultValue="history">
        <TabsList className="w-full justify-start overflow-x-auto">
          <TabsTrigger value="history">History</TabsTrigger>
          <TabsTrigger value="fuel">Fuel</TabsTrigger>
          <TabsTrigger value="expenses">Expenses</TabsTrigger>
          <TabsTrigger value="report">Report</TabsTrigger>
        </TabsList>

        <TabsContent value="history" className="mt-4 space-y-4">
          <Panel title="Service timeline">
            <ol className="relative space-y-5 border-l border-border pl-5">
              {completed.map((m) => (
                <li key={m.id} className="relative">
                  <span className="absolute -left-[27px] top-1.5 size-3 rounded-full border-2 border-background bg-primary" />
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{m.type}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {m.workshop} · {km(m.dueMileage)}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">{m.note}</p>
                    </div>
                    <div className="shrink-0 text-right text-xs">
                      <p className="text-muted-foreground">{m.dueDate}</p>
                      <p className="font-medium">{m.cost ? naira(m.cost) : "—"}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </Panel>
        </TabsContent>

        <TabsContent value="fuel" className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatTile label="Fuel spend" value={naira(totalFuelSpend)} hint="Last 5 fill-ups" />
            <StatTile label="Avg. consumption" value="9.4 L/100km" />
            <StatTile label="Cost / km" value="₦121" />
            <StatTile label="Efficiency" value="Stable" hint="±2% vs last month" />
          </div>
          <Panel
            title="Fill-up log"
            action={
              <Button size="sm" variant="secondary" onClick={() => toast.success("Fuel entry saved")}>
                Log fuel
              </Button>
            }
          >
            <ul className="divide-y divide-border">
              {fuelLogs.map((f) => (
                <li key={f.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{f.station}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {f.date} · {km(f.mileage)} · {f.litres} L @ ₦{f.pricePerLitre}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-medium">{naira(f.litres * f.pricePerLitre)}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </TabsContent>

        <TabsContent value="expenses" className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <StatTile label="Total recorded" value={naira(totalExpenses)} hint="All categories" />
            <StatTile label="This month" value={naira(monthlySpend.at(-1)!.fuel + monthlySpend.at(-1)!.other)} />
          </div>

          <Panel title="Monthly spend">
            <div className="flex h-40 items-end gap-3">
              {monthlySpend.map((m) => {
                const total = m.fuel + m.maintenance + m.other;
                return (
                  <div key={m.month} className="flex flex-1 flex-col items-center gap-2">
                    <div className="flex w-full flex-1 items-end">
                      <div
                        className="w-full rounded-t-md bg-primary/80"
                        style={{ height: `${(total / maxMonth) * 100}%` }}
                        title={naira(total)}
                      />
                    </div>
                    <span className="text-[11px] text-muted-foreground">{m.month}</span>
                  </div>
                );
              })}
            </div>
          </Panel>

          <Panel title="Breakdown by category">
            <ul className="space-y-3">
              {Object.entries(byCategory)
                .sort((a, b) => b[1] - a[1])
                .map(([cat, amount]) => (
                  <li key={cat}>
                    <div className="mb-1.5 grid grid-cols-[minmax(0,1fr)_auto] gap-3 text-sm">
                      <span className="truncate">{cat}</span>
                      <span className="text-muted-foreground">{naira(amount)}</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${(amount / totalExpenses) * 100}%` }}
                      />
                    </div>
                  </li>
                ))}
            </ul>
          </Panel>

          <Panel title="Recent expenses">
            <ul className="divide-y divide-border">
              {expenses.map((e) => (
                <li key={e.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{e.category}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {e.date} · {e.note}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm">{naira(e.amount)}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </TabsContent>

        <TabsContent value="report" className="mt-4 space-y-4">
          <Panel title="Digital vehicle report">
            <dl className="divide-y divide-border text-sm">
              {[
                ["Vehicle", `${vehicles[0].year} ${vehicles[0].make} ${vehicles[0].model} ${vehicles[0].trim}`],
                ["Vehicle age", "7 years"],
                ["Current mileage", km(vehicles[0].mileage)],
                ["Services recorded", `${completed.length}`],
                ["Major repairs", "1 (suspension bushes, Jul 2026)"],
                ["Current status", "Attention needed — tyres overdue"],
                ["Next maintenance", "Tyre rotation & replacement · 12 Jul 2026"],
                ["Lifetime recorded spend", naira(totalExpenses)],
              ].map(([k, v]) => (
                <div key={k} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-2.5">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="text-right">{v}</dd>
                </div>
              ))}
            </dl>
            <Button className="mt-4 w-full sm:w-auto" onClick={() => toast.success("Report generated")}>
              Generate PDF report
            </Button>
          </Panel>
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}
