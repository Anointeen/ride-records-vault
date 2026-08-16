import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Car, FileText, Gauge, Pencil, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  DashboardSkeleton,
  EmptyState,
  Meter,
  Panel,
  StatTile,
  StatusBadge,
  VerificationBadge,
} from "@/components/autocare/ui";
import { VehicleSelector } from "@/components/autocare/VehicleSelector";
import { HealthScoreDialog } from "@/components/autocare/HealthScoreDialog";
import {
  AddDocumentDialog,
  AddRecordDialog,
  AddVehicleDialog,
  DeleteVehicleDialog,
  EditVehicleDialog,
  UpdateMileageDialog,
} from "@/components/autocare/QuickForms";

import { VehiclePassport } from "@/components/autocare/VehiclePassport";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { bucketOf, documentStatus, useAutoCare } from "@/lib/autocare-store";
import { formatDate, km, naira, orDash, vehicleLabel } from "@/lib/autocare-data";

export const Route = createFileRoute("/_authenticated/my-car")({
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
  const {
    hydrated,
    loadError,
    retryLoad,
    vehicle,
    health,
    maintenance,
    records,
    fuel,
    expenses,
    documents,
  } = useAutoCare();
  const [mileageOpen, setMileageOpen] = useState(false);
  const [docOpen, setDocOpen] = useState(false);
  const [recordOpen, setRecordOpen] = useState(false);
  const [vehicleOpen, setVehicleOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [scoreOpen, setScoreOpen] = useState(false);
  const [passportOpen, setPassportOpen] = useState(false);

  if (!hydrated) {
    return (
      <AppShell title="My Car" subtitle="Loading vehicle…">
        <DashboardSkeleton />
      </AppShell>
    );
  }

  if (loadError) {
    return (
      <AppShell title="My Car" subtitle="Couldn't load vehicles">
        <EmptyState
          icon={<Car className="mx-auto size-6" />}
          title="We couldn't load your vehicles."
          body="Check your connection and try again. Your saved data is safe."
          actionLabel="Try again"
          onAction={retryLoad}
        />
      </AppShell>
    );
  }

  if (!vehicle || !health) {
    return (
      <AppShell title="My Car" subtitle="No vehicle yet">
        <EmptyState
          icon={<Car className="mx-auto size-6" />}
          title="Your garage is empty."
          body="Add your first vehicle to start tracking maintenance, service history, and vehicle health."
          actionLabel="Add Your First Vehicle"
          onAction={() => setVehicleOpen(true)}
        />
        <AddVehicleDialog open={vehicleOpen} onOpenChange={setVehicleOpen} />
      </AppShell>
    );
  }

  const buckets = {
    due: maintenance.filter((m) => bucketOf(m, vehicle.mileage) === "due"),
    soon: maintenance.filter((m) => bucketOf(m, vehicle.mileage) === "soon"),
    upcoming: maintenance.filter((m) => bucketOf(m, vehicle.mileage) === "upcoming"),
  };

  return (
    <AppShell title="My Car" subtitle={`${vehicleLabel(vehicle)} · ${vehicle.trim}`}>
      <div className="space-y-4">
        <VehicleSelector showNickname />

        <Panel>
          <div className="gradient-hero mb-4 grid h-36 place-items-center rounded-2xl border border-border text-muted-foreground">
            <span className="text-xs">{vehicleLabel(vehicle)}</span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <StatTile label="Mileage" value={km(vehicle.mileage)} />
            <StatTile label="Plate" value={vehicle.plate} />
            <StatTile label="Fuel" value={orDash(vehicle.fuelType)} />
            <StatTile label="Transmission" value={orDash(vehicle.transmission)} />
            <StatTile label="VIN" value={vehicle.vin} />
            <StatTile label="Health" value={`${health.score}/100`} />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={() => setMileageOpen(true)}>
              <Gauge /> Update mileage
            </Button>
            <Button variant="secondary" onClick={() => setScoreOpen(true)}>
              Why {health.score}/100?
            </Button>
            <Button variant="secondary" onClick={() => setPassportOpen(true)}>
              <ShieldCheck /> Vehicle Passport
            </Button>
            <Button variant="secondary" onClick={() => setEditOpen(true)}>
              <Pencil /> Edit vehicle
            </Button>
            <Button variant="secondary" onClick={() => setVehicleOpen(true)}>
              <Plus /> Add vehicle
            </Button>
            <Button
              variant="ghost"
              className="text-destructive hover:text-destructive"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 /> Delete
            </Button>
          </div>
        </Panel>

        <Tabs defaultValue="health">
          <TabsList className="w-full justify-start overflow-x-auto">
            <TabsTrigger value="health">Health</TabsTrigger>
            <TabsTrigger value="maintenance">Maintenance</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
            <TabsTrigger value="documents">Documents</TabsTrigger>
          </TabsList>

          <TabsContent value="health" className="mt-4 space-y-4">
            <Panel title="Estimated health by system">
              <ul className="space-y-4">
                {health.categories.map((c) => (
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
                Health scores are estimates based on your recorded maintenance data and mileage.
                They are not professional diagnostic results.
              </p>
            </Panel>
          </TabsContent>

          <TabsContent value="maintenance" className="mt-4 space-y-4">
            {(["due", "soon", "upcoming"] as const).map((bucket) => {
              const items = buckets[bucket];
              const titles = { due: "Due now", soon: "Due soon", upcoming: "Upcoming" };
              return (
                <Panel key={bucket} title={titles[bucket]}>
                  {items.length === 0 ? (
                    <EmptyState
                      title={`Nothing ${bucket === "due" ? "overdue" : "here"}`}
                      body="Maintenance items appear here as your mileage and service history grow."
                      actionLabel={bucket === "upcoming" ? "Add Service Record" : undefined}
                      onAction={bucket === "upcoming" ? () => setRecordOpen(true) : undefined}
                    />
                  ) : (
                    <ul className="divide-y divide-border">
                      {items.map((m) => (
                        <li
                          key={m.id}
                          className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 first:pt-0 last:pb-0"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{m.type}</p>
                            <p className="truncate text-xs text-muted-foreground">{m.note}</p>
                          </div>
                          <div className="shrink-0 text-right text-xs text-muted-foreground">
                            <p>{formatDate(m.dueDate)}</p>
                            <p>{km(m.dueMileage)}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </Panel>
              );
            })}
          </TabsContent>

          <TabsContent value="history" className="mt-4 space-y-4">
            <Panel
              title="Service history"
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
                <ul className="divide-y divide-border">
                  {records.map((r) => (
                    <li key={r.id} className="space-y-1.5 py-3 first:pt-0 last:pb-0">
                      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{r.type}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {formatDate(r.date)} · {km(r.mileage)} · {r.workshop ?? "—"}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <VerificationBadge verification={r.verification} />
                          <p className="mt-1 text-xs">{r.cost ? naira(r.cost) : "—"}</p>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </TabsContent>

          <TabsContent value="documents" className="mt-4">
            <Panel
              title="Documents"
              action={
                <Button size="sm" variant="secondary" onClick={() => setDocOpen(true)}>
                  <FileText /> Add
                </Button>
              }
            >
              {documents.length === 0 ? (
                <EmptyState
                  title="No documents saved."
                  body="Add registration, insurance and inspection documents to get expiry reminders."
                  actionLabel="Add Document"
                  onAction={() => setDocOpen(true)}
                />
              ) : (
                <ul className="divide-y divide-border">
                  {documents.map((d) => {
                    const status = documentStatus(d.expires);
                    return (
                      <li
                        key={d.id}
                        className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 first:pt-0 last:pb-0"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{d.name}</p>
                          <p className="text-xs text-muted-foreground">
                            Expires {formatDate(d.expires)}
                          </p>
                        </div>
                        <StatusBadge
                          status={status}
                          label={
                            status === "overdue"
                              ? "Expired"
                              : status === "attention"
                                ? "Expiring"
                                : "Valid"
                          }
                        />
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>
          </TabsContent>
        </Tabs>

        <div className="grid grid-cols-2 gap-3">
          <StatTile label="Fuel logs" value={`${fuel.length}`} hint="This vehicle" />
          <StatTile
            label="Total spend"
            value={naira(expenses.reduce((s, e) => s + e.amount, 0))}
            hint="Recorded expenses"
          />
        </div>
      </div>

      <UpdateMileageDialog open={mileageOpen} onOpenChange={setMileageOpen} />
      <AddDocumentDialog open={docOpen} onOpenChange={setDocOpen} />
      <AddRecordDialog open={recordOpen} onOpenChange={setRecordOpen} />
      <HealthScoreDialog
        open={scoreOpen}
        onOpenChange={setScoreOpen}
        health={health}
        vehicleName={vehicleLabel(vehicle)}
      />
      <VehiclePassport open={passportOpen} onOpenChange={setPassportOpen} />
      <AddVehicleDialog open={vehicleOpen} onOpenChange={setVehicleOpen} />
      <EditVehicleDialog open={editOpen} onOpenChange={setEditOpen} />
      <DeleteVehicleDialog open={deleteOpen} onOpenChange={setDeleteOpen} />
    </AppShell>
  );
}
