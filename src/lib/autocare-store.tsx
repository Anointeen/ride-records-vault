import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import {

  daysUntil,
  formatDate,
  isPastSlot,
  providers as fallbackProviders,
  toISODate,
  todayISO,
  vehicleLabel,
  type ActivityEntry,
  type AppNotification,
  type Booking,
  type BookingStatus,
  type Expense,
  type FuelLog,
  type HealthStatus,
  type MaintenanceItem,
  type Provider,
  type ServiceRecord,
  type Vehicle,
  type VehicleDocument,
} from "@/lib/autocare-data";
import {
  emptyState,
  loadGarage,
  loadProviders,
  syncGarage,
  type AutoCareState as SyncState,
} from "@/lib/autocare-sync";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";



export type AutoCareState = SyncState;



/** Ids must be real UUIDs — every entity is a row in the database. */
const uid = (_prefix?: string) =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(16)}-${Math.random().toString(16).slice(2, 10)}`;

/* ---------------------------------- derived --------------------------------- */

/** Thrown by createBooking/rescheduleBooking when the slot has already passed. */
export const PAST_SLOT = "PAST_SLOT";

export type MaintenanceBucket = "due" | "soon" | "upcoming";

export function bucketOf(item: MaintenanceItem, mileage: number): MaintenanceBucket {
  const kmLeft = item.dueMileage - mileage;
  const days = daysUntil(item.dueDate);
  if (kmLeft <= 0 || days <= 0) return "due";
  if (kmLeft <= 2000 || days <= 30) return "soon";
  return "upcoming";
}

export function documentStatus(expires: string): HealthStatus {
  const days = daysUntil(expires);
  if (days < 0) return "overdue";
  if (days <= 60) return "attention";
  return "good";
}

export interface HealthBreakdownRow {
  label: string;
  score: number;
  max: number;
  detail: string;
}

export interface VehicleHealth {
  score: number;
  status: HealthStatus;
  rows: HealthBreakdownRow[];
  recommendations: string[];
  categories: { name: string; score: number; status: HealthStatus }[];
}

const statusFromScore = (score: number): HealthStatus =>
  score >= 85 ? "good" : score >= 65 ? "attention" : "overdue";

export function computeHealth(
  vehicle: Vehicle,
  maintenance: MaintenanceItem[],
  records: ServiceRecord[],
  documents: VehicleDocument[],
): VehicleHealth {
  const open = maintenance.filter((m) => m.vehicleId === vehicle.id);
  const due = open.filter((m) => bucketOf(m, vehicle.mileage) === "due");
  const soon = open.filter((m) => bucketOf(m, vehicle.mileage) === "soon");
  const vRecords = records.filter((r) => r.vehicleId === vehicle.id);
  const verified = vRecords.filter((r) => r.verification === "verified");
  const docs = documents.filter((d) => d.vehicleId === vehicle.id);
  const expiredDocs = docs.filter((d) => documentStatus(d.expires) === "overdue");
  const expiringDocs = docs.filter((d) => documentStatus(d.expires) === "attention");

  // Documents score is earned strictly from documents that exist for this vehicle.
  const requiredDocs: { label: string; keywords: string[]; points: number }[] = [
    { label: "Registration", keywords: ["registration", "licence", "license", "vehicle papers"], points: 7 },
    { label: "Insurance", keywords: ["insurance"], points: 7 },
    { label: "Inspection", keywords: ["inspection", "roadworth"], points: 6 },
  ];
  const docMatch = (keywords: string[]) =>
    docs.filter((d) => keywords.some((k) => d.name.toLowerCase().includes(k)));
  const requiredDocState = requiredDocs.map((req) => {
    const matches = docMatch(req.keywords);
    const valid = matches.filter((d) => documentStatus(d.expires) !== "overdue");
    const expiringOnly = valid.every((d) => documentStatus(d.expires) === "attention");
    const earned =
      valid.length === 0 ? 0 : expiringOnly ? Math.round(req.points * 0.5) : req.points;
    return { ...req, present: matches.length > 0, valid: valid.length > 0, earned };
  });
  const missingRequired = requiredDocState.filter((r) => !r.valid);


  const maintenanceScore = Math.max(0, 40 - due.length * 12 - soon.length * 3);
  const selfReported = vRecords.filter((r) => r.verification === "self");
  // Provider-verified records count far more towards trust than self-reported ones.
  const historyScore = Math.min(20, verified.length * 6 + selfReported.length * 2);
  const age = Number(todayISO().slice(0, 4)) - vehicle.year;
  const mileageScore = Math.max(
    4,
    20 - Math.floor(vehicle.mileage / 20000) * 2 - Math.max(0, age - 5),
  );
  const requiredEarned = requiredDocState.reduce((sum, r) => sum + r.earned, 0);
  // Valid documents that aren't one of the required types still earn a little credit.
  const otherValidDocs = docs.filter(
    (d) =>
      documentStatus(d.expires) !== "overdue" &&
      !requiredDocs.some((req) => req.keywords.some((k) => d.name.toLowerCase().includes(k))),
  );
  const docScore = docs.length === 0 ? 0 : Math.min(20, requiredEarned + otherValidDocs.length * 2);


  const score = Math.min(100, maintenanceScore + historyScore + mileageScore + docScore);

  const recommendations: string[] = [];
  for (const m of due) {
    recommendations.push(
      `Complete your overdue ${m.type.toLowerCase()} to improve your vehicle's maintenance status.`,
    );
  }
  if (docs.length === 0) {
    recommendations.push(
      "Upload your registration, insurance and inspection documents to earn up to 20 points.",
    );
  } else if (missingRequired.length) {
    recommendations.push(
      `Add valid ${missingRequired.map((r) => r.label.toLowerCase()).join(", ")} document${missingRequired.length > 1 ? "s" : ""} to raise your documents score.`,
    );
  }
  if (expiredDocs.length) {
    recommendations.push(
      `Renew ${expiredDocs.map((d) => d.name).join(", ")} — expired documents reduce your score.`,
    );
  }

  const clamp = (n: number) => Math.max(20, Math.min(100, Math.round(n)));
  const hasDue = (keyword: string) =>
    due.some((m) => m.type.toLowerCase().includes(keyword)) ? -35 : 0;
  const hasSoon = (keyword: string) =>
    soon.some((m) => m.type.toLowerCase().includes(keyword)) ? -18 : 0;
  const base = 60 + Math.round(score * 0.35);
  const cat = (name: string, keyword: string, bias = 0) => {
    const value = clamp(base + bias + hasDue(keyword) + hasSoon(keyword));
    return { name, score: value, status: statusFromScore(value) };
  };

  return {
    score,
    status: statusFromScore(score),
    rows: [
      {
        label: "Maintenance status",
        score: maintenanceScore,
        max: 40,
        detail: due.length ? `${due.length} overdue, ${soon.length} due soon` : `${soon.length} due soon`,
      },
      {
        label: "Service history",
        score: historyScore,
        max: 20,
        detail: `${verified.length} verified (6 pts each) · ${selfReported.length} self-reported (2 pts each)`,
      },
      {
        label: "Mileage & age",
        score: mileageScore,
        max: 20,
        detail: `${vehicle.mileage.toLocaleString("en-US")} km · ${age} years old`,
      },
      {
        label: "Documents",
        score: docScore,
        max: 20,
        detail:
          docs.length === 0
            ? "No documents uploaded"
            : expiredDocs.length
              ? `${expiredDocs.length} expired · missing ${missingRequired.map((r) => r.label).join(", ") || "none"}`
              : missingRequired.length
                ? `Missing ${missingRequired.map((r) => r.label).join(", ")}`
                : expiringDocs.length
                  ? `${expiringDocs.length} expiring soon`
                  : "All required documents valid",
      },

    ],
    recommendations,
    categories: [
      cat("Engine", "oil", 6),
      cat("Transmission", "transmission", 8),
      cat("Brakes", "brake", 0),
      cat("Tyres", "tyre", -2),
      cat("Battery", "battery", 2),
      cat("Suspension", "suspension", 5),
      cat("Cooling System", "cooling", 7),
    ],
  };
}

/* ---------------------------------- context --------------------------------- */

interface AutoCareContextValue {
  hydrated: boolean;
  loadError: string | null;
  retryLoad: () => void;
  state: AutoCareState;
  providers: Provider[];
  vehicles: Vehicle[];
  vehicle: Vehicle | null;
  selectedVehicleId: string | null;
  selectVehicle: (id: string) => void;
  health: VehicleHealth | null;
  maintenance: MaintenanceItem[];
  records: ServiceRecord[];
  bookings: Booking[];
  fuel: FuelLog[];
  expenses: Expense[];
  documents: VehicleDocument[];
  activity: ActivityEntry[];
  notifications: AppNotification[];
  addVehicle: (v: Omit<Vehicle, "id">) => string;
  updateVehicle: (id: string, changes: Partial<Omit<Vehicle, "id">>) => void;
  deleteVehicle: (id: string) => void;

  updateMileage: (vehicleId: string, mileage: number) => void;
  addRecord: (
    r: Omit<ServiceRecord, "id" | "verification">,
    opts?: { maintenanceId?: string },
  ) => void;
  addFuel: (f: Omit<FuelLog, "id">) => void;
  addExpense: (e: Omit<Expense, "id">) => void;
  addDocument: (d: Omit<VehicleDocument, "id">) => void;
  createBooking: (b: Omit<Booking, "id" | "ref" | "status" | "createdAt">) => Booking;
  setBookingStatus: (id: string, status: BookingStatus) => void;
  rescheduleBooking: (id: string, date: string, time: string) => void;
  completeBooking: (id: string) => void;
  createShareLink: (vehicleId: string) => string;
  revokeShareLink: (vehicleId: string) => void;
}

const AutoCareContext = createContext<AutoCareContextValue | null>(null);

export function AutoCareProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const userId = user?.id ?? null;
  const [state, setState] = useState<AutoCareState>(emptyState);
  const [providerList, setProviderList] = useState<Provider[]>([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  /** Bumped by "Try again" to re-run the initial load. */
  const [attempt, setAttempt] = useState(0);

  /** Last snapshot known to be persisted — the diff base for background syncing. */
  const persisted = useRef<AutoCareState>(emptyState);

  // The workshop directory is public data, shared by signed-in and anonymous views.
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const list = await loadProviders();
        if (active && list.length) setProviderList(list);
      } catch {
        if (active) setProviderList([]);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Each signed-in user reads only their own rows (RLS scopes every table to
  // auth.uid()), so signed-out visitors never see another account's garage.
  useEffect(() => {
    if (authLoading) return;
    let active = true;
    setHydrated(false);
    setLoadError(null);

    if (!userId) {
      persisted.current = emptyState;
      setState(emptyState);
      setSelectedVehicleId(null);
      setHydrated(true);
      return;
    }

    void (async () => {
      try {
        const [garage, selection] = await Promise.all([
          loadGarage(userId),
          supabase
            .from("garage_state")
            .select("selected_vehicle_id")
            .eq("user_id", userId)
            .maybeSingle(),
        ]);
        if (!active) return;
        persisted.current = garage;
        setState(garage);
        // Restore the last selection when it still exists, else the first vehicle.
        const remembered = selection.data?.selected_vehicle_id ?? null;
        const exists = garage.vehicles.some((v) => v.id === remembered);
        setSelectedVehicleId(
          exists ? remembered : (garage.vehicles[0]?.id ?? null),
        );
      } catch (err) {
        if (!active) return;
        console.error("[AutoCare] garage load failed", err);
        setLoadError("We couldn't load your vehicles.");
      } finally {
        if (active) setHydrated(true);
      }
    })();


    return () => {
      active = false;
    };
  }, [userId, authLoading, attempt]);

  // Debounced, diff-based write-back to the normalised tables.
  useEffect(() => {
    if (!hydrated || !userId || loadError) return;
    const snapshot = state;
    const timer = setTimeout(() => {
      void (async () => {
        try {
          await syncGarage(userId, persisted.current, snapshot);
          persisted.current = snapshot;
        } catch (err) {
          console.error("[AutoCare] sync failed", err);
          toast.error("We couldn't save your latest change. Please try again.");
        }
      })();
    }, 500);
    return () => clearTimeout(timer);
  }, [state, hydrated, userId, loadError]);


  useEffect(() => {
    if (!hydrated || !userId) return;
    const timer = setTimeout(() => {
      void supabase
        .from("garage_state")
        .upsert(
          { user_id: userId, selected_vehicle_id: selectedVehicleId },
          { onConflict: "user_id" },
        );
    }, 500);
    return () => clearTimeout(timer);
  }, [selectedVehicleId, hydrated, userId]);



  const vehicle =
    state.vehicles.find((v) => v.id === selectedVehicleId) ?? state.vehicles[0] ?? null;

  const patch = useCallback(
    (fn: (s: AutoCareState) => AutoCareState) => setState((s) => fn(s)),
    [],
  );

  const pushActivity = (s: AutoCareState, vehicleId: string, label: string, detail: string) => ({
    ...s,
    activity: [{ id: uid("a"), vehicleId, label, detail, date: todayISO() }, ...s.activity],
  });

  const value = useMemo<AutoCareContextValue>(() => {
    const vid = vehicle?.id ?? "";
    const scoped = <T extends { vehicleId: string }>(items: T[]) =>
      items.filter((i) => i.vehicleId === vid);

    return {
      hydrated,
      loadError,
      retryLoad: () => setAttempt((n) => n + 1),

      state,
      providers: providerList.length ? providerList : fallbackProviders,
      vehicles: state.vehicles,
      vehicle,
      selectedVehicleId: vehicle?.id ?? null,
      selectVehicle: (id) => setSelectedVehicleId(id),
      health: vehicle
        ? computeHealth(vehicle, state.maintenance, state.records, state.documents)
        : null,
      maintenance: scoped(state.maintenance),
      records: scoped(state.records).sort((a, b) => b.date.localeCompare(a.date)),
      bookings: scoped(state.bookings).sort((a, b) => b.date.localeCompare(a.date)),
      fuel: scoped(state.fuel).sort((a, b) => b.date.localeCompare(a.date)),
      expenses: scoped(state.expenses).sort((a, b) => b.date.localeCompare(a.date)),
      documents: scoped(state.documents),
      activity: scoped(state.activity).sort((a, b) => b.date.localeCompare(a.date)),
      notifications: state.notifications
        .filter((n) => n.vehicleId === null || n.vehicleId === vid)
        .sort((a, b) => b.date.localeCompare(a.date)),

      addVehicle: (v) => {
        const id = uid("v");
        patch((s) => ({ ...s, vehicles: [...s.vehicles, { ...v, id }] }));
        // A newly added vehicle always becomes the active one.
        setSelectedVehicleId(id);
        return id;
      },

      updateVehicle: (id, changes) =>
        patch((s) =>
          pushActivity(
            {
              ...s,
              vehicles: s.vehicles.map((v) => (v.id === id ? { ...v, ...changes } : v)),
            },
            id,
            "Vehicle details updated",
            "Manual edit",
          ),
        ),

      /**
       * Removes the vehicle and every row that references it, child rows first,
       * so the database's foreign keys stay valid. Nothing belonging to another
       * vehicle (or another user) is touched.
       */
      deleteVehicle: (id) => {
        patch((s) => {
          const keep = <T extends { vehicleId: string }>(items: T[]) =>
            items.filter((i) => i.vehicleId !== id);
          const shares = { ...s.shares };
          delete shares[id];
          return {
            ...s,
            vehicles: s.vehicles.filter((v) => v.id !== id),
            maintenance: keep(s.maintenance),
            records: keep(s.records),
            bookings: keep(s.bookings),
            fuel: keep(s.fuel),
            expenses: keep(s.expenses),
            documents: keep(s.documents),
            activity: keep(s.activity),
            notifications: s.notifications.filter((n) => n.vehicleId !== id),
            shares,
          };
        });
        // Fall back to another vehicle, or the empty-garage state when none remain.
        setSelectedVehicleId((current) =>
          current === id ? (state.vehicles.find((v) => v.id !== id)?.id ?? null) : current,
        );
      },



      updateMileage: (vehicleId, mileage) =>
        patch((s) =>
          pushActivity(
            {
              ...s,
              vehicles: s.vehicles.map((v) => (v.id === vehicleId ? { ...v, mileage } : v)),
            },
            vehicleId,
            `Mileage updated — ${mileage.toLocaleString("en-US")} km`,
            "Manual entry",
          ),
        ),

      /**
       * Owner-added record. Always self-reported. When it closes a scheduled
       * maintenance item, that item rolls forward, and a cost becomes an expense
       * so Records, health score and passport all stay consistent.
       */
      addRecord: (r, opts) =>
        patch((s) => {
          const target = opts?.maintenanceId
            ? s.maintenance.find((m) => m.id === opts.maintenanceId)
            : matchMaintenance(s.maintenance, r.vehicleId, r.type);

          const maintenance = target
            ? s.maintenance.map((m) =>
                m.id === target.id
                  ? {
                      ...m,
                      dueMileage: r.mileage + m.intervalKm,
                      dueDate: nextDueDate(r.date, m.intervalKm),
                      note: `Last done ${formatDate(r.date)} · self-reported`,
                    }
                  : m,
              )
            : s.maintenance;

          const expenses = r.cost
            ? [
                {
                  id: uid("e"),
                  vehicleId: r.vehicleId,
                  date: r.date,
                  category: "Maintenance",
                  amount: r.cost,
                  note: `${r.type}${r.workshop ? ` · ${r.workshop}` : ""}`,
                },
                ...s.expenses,
              ]
            : s.expenses;

          return pushActivity(
            {
              ...s,
              records: [{ ...r, id: uid("sr"), verification: "self" }, ...s.records],
              maintenance,
              expenses,
            },
            r.vehicleId,
            `Service added — ${r.type}`,
            "Self-reported record",
          );
        }),

      addFuel: (f) =>
        patch((s) =>
          pushActivity(
            { ...s, fuel: [{ ...f, id: uid("f") }, ...s.fuel] },
            f.vehicleId,
            `Fuel logged — ${f.litres} L`,
            f.station,
          ),
        ),

      addExpense: (e) =>
        patch((s) => ({ ...s, expenses: [{ ...e, id: uid("e") }, ...s.expenses] })),

      addDocument: (d) =>
        patch((s) => ({ ...s, documents: [...s.documents, { ...d, id: uid("d") }] })),

      createBooking: (b) => {
        // Final guard before the booking enters state and is persisted. The
        // dialogs disable past slots, but they memoise their day list on mount,
        // so a tab left open overnight can still offer a slot that has passed.
        if (isPastSlot(b.date, b.time)) throw new Error(PAST_SLOT);
        const booking: Booking = {
          ...b,
          id: uid("b"),
          ref: `AC-${Math.floor(1000 + Math.random() * 8999)}`,
          status: "pending",
          createdAt: todayISO(),
        };
        const provider = providerList.find((p) => p.id === b.providerId);
        patch((s) =>
          pushActivity(
            {
              ...s,
              bookings: [booking, ...s.bookings],
              notifications: [
                {
                  id: uid("n"),
                  vehicleId: b.vehicleId,
                  title: "Booking requested",
                  body: `${provider?.name ?? "Provider"} · ${formatDate(b.date)}, ${b.time}. Reference ${booking.ref}.`,
                  date: todayISO(),
                  tone: "attention" as HealthStatus,
                },
                ...s.notifications,
              ],
            },
            b.vehicleId,
            `Service booked — ${b.service}`,
            provider?.name ?? "AutoCare marketplace",
          ),
        );
        return booking;
      },

      setBookingStatus: (id, status) =>
        patch((s) => ({
          ...s,
          bookings: s.bookings.map((b) => (b.id === id ? { ...b, status } : b)),
        })),

      rescheduleBooking: (id, date, time) => {
        if (isPastSlot(date, time)) throw new Error(PAST_SLOT);
        patch((s) => ({
          ...s,
          bookings: s.bookings.map((b) => (b.id === id ? { ...b, date, time } : b)),
        }));
      },

      /**
       * Marking a booking completed records the work the owner says was done and
       * rolls the linked maintenance item forward.
       *
       * The record is self-reported. Only the owner is involved in this flow, so
       * it cannot establish verification — RLS also rejects a customer-written
       * 'verified' row. Verified records require an authorised provider-side
       * confirmation, which does not exist yet.
       */
      completeBooking: (id) =>
        patch((s) => {
          const booking = s.bookings.find((b) => b.id === id);
          if (!booking || booking.status === "completed") return s;
          const provider = providerList.find((p) => p.id === booking.providerId);
          const v = s.vehicles.find((x) => x.id === booking.vehicleId);
          const mileage = v?.mileage ?? 0;

          const record: ServiceRecord = {
            id: uid("sr"),
            vehicleId: booking.vehicleId,
            type: booking.service,
            date: booking.date,
            mileage,
            cost: booking.price,
            workshop: provider?.name,
            note: booking.notes || "Booked through AutoCare, completed by the owner",
            verification: "self",
            bookingId: booking.id,
          };

          // A booking made straight from the marketplace has no maintenanceId, so
          // fall back to matching the schedule item the service clearly covers.
          const target = booking.maintenanceId
            ? s.maintenance.find((m) => m.id === booking.maintenanceId)
            : matchMaintenance(s.maintenance, booking.vehicleId, booking.service);

          const maintenance = target
            ? s.maintenance.map((m) =>
                m.id === target.id
                  ? {
                      ...m,
                      dueMileage: mileage + m.intervalKm,
                      dueDate: nextDueDate(booking.date, m.intervalKm),
                      note: `Last done ${formatDate(booking.date)} · ${provider?.name ?? "AutoCare"}`,
                    }
                  : m,
              )
            : s.maintenance;

          const expenses = booking.price
            ? [
                {
                  id: uid("e"),
                  vehicleId: booking.vehicleId,
                  date: booking.date,
                  category: "Maintenance",
                  amount: booking.price,
                  note: `${booking.service} · ${provider?.name ?? "AutoCare"}`,
                },
                ...s.expenses,
              ]
            : s.expenses;

          return pushActivity(
            {
              ...s,
              bookings: s.bookings.map((b) => (b.id === id ? { ...b, status: "completed" } : b)),
              records: [record, ...s.records],
              maintenance,
              expenses,
              notifications: [
                {
                  id: uid("n"),
                  vehicleId: booking.vehicleId,
                  title: "Service record added",
                  body: `${booking.service} at ${provider?.name ?? "AutoCare partner"} is now part of your Digital Vehicle Passport.`,
                  date: todayISO(),
                  tone: "good" as HealthStatus,
                },
                ...s.notifications,
              ],
            },
            booking.vehicleId,
            `Service completed — ${booking.service}`,
            provider?.name ?? "AutoCare marketplace",
          );
        }),

      createShareLink: (vehicleId) => {
        const token = uid().replace(/-/g, "").slice(0, 24);
        patch((s) => ({ ...s, shares: { ...s.shares, [vehicleId]: token } }));
        return token;
      },

      revokeShareLink: (vehicleId) =>
        patch((s) => {
          const shares = { ...s.shares };
          delete shares[vehicleId];
          return { ...s, shares };
        }),

    };
  }, [state, vehicle, hydrated, loadError, providerList, patch]);

  return <AutoCareContext.Provider value={value}>{children}</AutoCareContext.Provider>;
}

function nextDueDate(from: string, intervalKm: number) {
  const months = intervalKm >= 20000 ? 18 : intervalKm >= 15000 ? 12 : 6;
  const d = new Date(`${from}T00:00:00`);
  d.setMonth(d.getMonth() + months);
  return toISODate(d);
}

/** Keywords shared by marketplace services, owner-typed service names and schedule items. */
const MAINTENANCE_KEYWORDS = [
  "oil",
  "brake",
  "tyre",
  "tire",
  "battery",
  "filter",
  "alignment",
  "suspension",
  "cooling",
  "detail",
  "cabin",
  "air con",
];

/**
 * Finds the scheduled maintenance item a completed service most likely closes,
 * so the schedule (and therefore the health score) stays in sync.
 */
function matchMaintenance(
  maintenance: MaintenanceItem[],
  vehicleId: string,
  serviceName: string,
) {
  const name = serviceName.toLowerCase();
  const words = MAINTENANCE_KEYWORDS.filter((k) => name.includes(k));
  if (words.length === 0) return undefined;
  const items = maintenance.filter((m) => m.vehicleId === vehicleId);
  return items.find((m) => {
    const type = m.type.toLowerCase();
    return words.some((w) => type.includes(w));
  });
}



export function useAutoCare() {
  const ctx = useContext(AutoCareContext);
  if (!ctx) throw new Error("useAutoCare must be used inside AutoCareProvider");
  return ctx;
}

export { vehicleLabel };
