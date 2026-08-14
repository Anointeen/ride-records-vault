import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import {
  EmptyState,
  Panel,
  PanelSkeleton,
  StatTile,
  VerificationBadge,
} from "@/components/autocare/ui";
import { VehicleSelector } from "@/components/autocare/VehicleSelector";
import { VehiclePassport } from "@/components/autocare/VehiclePassport";
import { AddExpenseDialog, AddFuelDialog, AddRecordDialog } from "@/components/autocare/QuickForms";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAutoCare } from "@/lib/autocare-store";
import { formatDate, km, naira, vehicleLabel } from "@/lib/autocare-data";

export const Route = createFileRoute("/_authenticated/records")({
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
  const { hydrated, vehicle, health, records, fuel, expenses } = useAutoCare();
  const [fuelOpen, setFuelOpen] = useState(false);
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [recordOpen, setRecordOpen] = useState(false);
  const [passportOpen, setPassportOpen] = useState(false);

  if (!hydrated) {
    return (
      <AppShell title="Records" subtitle="Loading records…">
        <div className="space-y-4">
          <PanelSkeleton />
          <PanelSkeleton />
        </div>
      </AppShell>
    );
  }

  if (!vehicle || !health) {
    return (
      <AppShell title="Records" subtitle="No vehicle yet">
        <EmptyState
          title="Your garage is empty."
          body="Add your first vehicle to start tracking maintenance, service history, and vehicle health."
        />
      </AppShell>
    );
  }

  const totalFuelSpend = fuel.reduce((s, f) => s + f.litres * f.pricePerLitre, 0);
  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
  const byCategory = expenses.reduce<Record<string, number>>((acc, e) => {
    acc[e.category] = (acc[e.category] ?? 0) + e.amount;
    return acc;
  }, {});
  const verified = records.filter((r) => r.verification === "verified");

  return (
    <AppShell title="Records" subtitle={`${vehicleLabel(vehicle)} · history, fuel and expenses`}>
      <div className="space-y-4">
        <VehicleSelector />

        <Tabs defaultValue="history">
          <TabsList className="w-full justify-start overflow-x-auto">
            <TabsTrigger value="history">History</TabsTrigger>
            <TabsTrigger value="fuel">Fuel</TabsTrigger>
            <TabsTrigger value="expenses">Expenses</TabsTrigger>
            <TabsTrigger value="report">Passport</TabsTrigger>
          </TabsList>

          <TabsContent value="history" className="mt-4 space-y-4">
            <Panel
              title="Service timeline"
              action={
                <Button size="sm" variant="secondary" onClick={() => setRecordOpen(true)}>
                  Add record
                </Button>
              }
            >
              {records.length === 0 ? (
                <EmptyState
                  title="No service records yet."
                  body="Your completed AutoCare services and manually added records will appear here."
                  actionLabel="Add Service Record"
                  onAction={() => setRecordOpen(true)}
                />
              ) : (
                <ol className="relative space-y-5 border-l border-border pl-5">
                  {records.map((r) => (
                    <li key={r.id} className="relative">
                      <span className="absolute -left-[27px] top-1.5 size-3 rounded-full border-2 border-background bg-primary" />
                      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{r.type}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {r.workshop ?? "—"} · {km(r.mileage)}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">{r.note}</p>
                          <div className="mt-1.5">
                            <VerificationBadge verification={r.verification} />
                          </div>
                        </div>
                        <div className="shrink-0 text-right text-xs">
                          <p className="text-muted-foreground">{formatDate(r.date)}</p>
                          <p className="font-medium">{r.cost ? naira(r.cost) : "—"}</p>
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </Panel>
          </TabsContent>

          <TabsContent value="fuel" className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <StatTile
                label="Fuel spend"
                value={naira(totalFuelSpend)}
                hint={`${fuel.length} fill-ups`}
              />
              <StatTile
                label="Avg. litres"
                value={
                  fuel.length
                    ? `${(fuel.reduce((s, f) => s + f.litres, 0) / fuel.length).toFixed(1)} L`
                    : "—"
                }
              />
              <StatTile label="Recorded spend" value={naira(totalExpenses)} />
            </div>
            <Panel
              title="Fill-up log"
              action={
                <Button size="sm" variant="secondary" onClick={() => setFuelOpen(true)}>
                  Log fuel
                </Button>
              }
            >
              {fuel.length === 0 ? (
                <EmptyState
                  title="No fuel records yet."
                  body="Log your fill-ups to track consumption and running costs for this vehicle."
                  actionLabel="Log Fuel"
                  onAction={() => setFuelOpen(true)}
                />
              ) : (
                <ul className="divide-y divide-border">
                  {fuel.map((f) => (
                    <li
                      key={f.id}
                      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{f.station}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {formatDate(f.date)} · {km(f.mileage)} · {f.litres} L @ ₦{f.pricePerLitre}
                        </p>
                      </div>
                      <span className="shrink-0 text-sm font-medium">
                        {naira(f.litres * f.pricePerLitre)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </TabsContent>

          <TabsContent value="expenses" className="mt-4 space-y-4">
            <Panel
              title="Breakdown by category"
              action={
                <Button size="sm" variant="secondary" onClick={() => setExpenseOpen(true)}>
                  Add expense
                </Button>
              }
            >
              {expenses.length === 0 ? (
                <EmptyState
                  title="No expenses recorded."
                  body="Track fuel, repairs, insurance and tolls to see the true cost of ownership."
                  actionLabel="Add Expense"
                  onAction={() => setExpenseOpen(true)}
                />
              ) : (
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
              )}
            </Panel>

            {expenses.length ? (
              <Panel title="Recent expenses">
                <ul className="divide-y divide-border">
                  {expenses.map((e) => (
                    <li
                      key={e.id}
                      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{e.category}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {formatDate(e.date)} · {e.note}
                        </p>
                      </div>
                      <span className="shrink-0 text-sm">{naira(e.amount)}</span>
                    </li>
                  ))}
                </ul>
              </Panel>
            ) : null}
          </TabsContent>

          <TabsContent value="report" className="mt-4 space-y-4">
            <Panel title="Digital Vehicle Passport">
              <dl className="divide-y divide-border text-sm">
                {[
                  ["Vehicle", `${vehicleLabel(vehicle)} ${vehicle.trim}`],
                  ["Current mileage", km(vehicle.mileage)],
                  ["Health score", `${health.score}/100`],
                  ["Services recorded", `${records.length}`],
                  ["Verified records", `${verified.length}`],
                  ["Self-reported records", `${records.length - verified.length}`],
                  ["Lifetime recorded spend", naira(totalExpenses)],
                ].map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 py-2.5">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="break-words text-right">{v}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 text-xs text-muted-foreground">
                Your vehicle's complete digital history, built over time. Verified records carry
                more trust than self-reported ones when selling or servicing.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button asChild className="min-h-11">
                  <Link to="/passport/vehicle/$vehicleId" params={{ vehicleId: vehicle.id }}>
                    Open full Passport page
                  </Link>
                </Button>
                <Button
                  variant="secondary"
                  className="min-h-11"
                  onClick={() => setPassportOpen(true)}
                >
                  Quick view
                </Button>
              </div>
            </Panel>
          </TabsContent>
        </Tabs>
      </div>

      <AddFuelDialog open={fuelOpen} onOpenChange={setFuelOpen} />
      <AddExpenseDialog open={expenseOpen} onOpenChange={setExpenseOpen} />
      <AddRecordDialog open={recordOpen} onOpenChange={setRecordOpen} />
      <VehiclePassport open={passportOpen} onOpenChange={setPassportOpen} />
    </AppShell>
  );
}
