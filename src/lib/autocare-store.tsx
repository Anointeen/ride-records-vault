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
  bookingReference,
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
  bookingTo,
  emptyState,
  loadGarage,
  loadProviders,
  syncGarage,
  type AutoCareState as SyncState,
  type PassportShare,
} from "@/lib/autocare-sync";
import { formatTimeLabel } from "@/lib/booking-availability";
import { createPassportShare, revokePassportShare } from "@/lib/passport-rpc";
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

/**
 * Thrown when PostgreSQL rejects a booking because another active booking
 * already holds that provider/date/time — the `bookings_active_slot_idx`
 * partial unique index. This is the race the client-side availability check
 * cannot cover, so the database has the final say.
 */
export const SLOT_TAKEN = "SLOT_TAKEN";

/** PostgreSQL unique_violation. */
const UNIQUE_VIOLATION = "23505";

/** The unique index guarding booking references. */
const REFERENCE_INDEX = "bookings_reference_key";

/** How many fresh references to try before giving up on a booking. */
const REFERENCE_ATTEMPTS = 5;

/**
 * Device mirror of the selected vehicle. `garage_state` stays the source of
 * truth and is still written on every change; this only covers the window
 * before that write lands, and the case where it fails. Keyed by user id so two
 * accounts on one browser cannot inherit each other's selection.
 */
const selectionKey = (userId: string) => `autocare.selected-vehicle.v1:${userId}`;

function readSelectionMirror(userId: string): string | null {
  if (typeof localStorage === "undefined") return null;
  try {
    return localStorage.getItem(selectionKey(userId));
  } catch {
    return null;
  }
}

function writeSelectionMirror(userId: string, vehicleId: string | null) {
  if (typeof localStorage === "undefined") return;
  try {
    if (vehicleId) localStorage.setItem(selectionKey(userId), vehicleId);
    else localStorage.removeItem(selectionKey(userId));
  } catch {
    /* storage unavailable — the remote row still carries the selection */
  }
}

/**
 * Newest notification first. `date` is day-level, so same-day notices would
 * otherwise fall back to whatever order the database happened to return; the
 * `created_at` the table already records breaks the tie. A notice created in
 * this session has no `created_at` yet and sorts to the top, which is exactly
 * where it belongs.
 */
const byNewestFirst = (a: AppNotification, b: AppNotification) =>
  b.date.localeCompare(a.date) || (b.createdAt ?? "￿").localeCompare(a.createdAt ?? "￿");

/**
 * Status transitions the owner is told about, and how each reads in the feed.
 * `completed` is deliberately absent: completeBooking raises its own notices,
 * because it also has the derived service record to announce.
 */
const STATUS_NOTICE: Partial<
  Record<BookingStatus, { title: string; tone: HealthStatus; activity: string }>
> = {
  confirmed: { title: "Booking confirmed", tone: "good", activity: "Booking confirmed" },
  in_progress: { title: "Service started", tone: "attention", activity: "Service started" },
  cancelled: { title: "Booking cancelled", tone: "attention", activity: "Booking cancelled" },
};

type DbError = { code?: string; message?: string; details?: string } | null;

const violationText = (error: DbError) => `${error?.message ?? ""} ${error?.details ?? ""}`;

/**
 * Two different unique indexes now sit on bookings, and both report 23505. A
 * reference clash is an internal retry; a slot clash is a real conflict the user
 * has to resolve, so they must never be confused. Anything unique-violating that
 * is not the reference index is treated as the slot, preserving the previous
 * behaviour for callers.
 */
const isReferenceCollision = (error: DbError) =>
  !!error && error.code === UNIQUE_VIOLATION && violationText(error).includes(REFERENCE_INDEX);

const isSlotCollision = (error: DbError) =>
  !!error && error.code === UNIQUE_VIOLATION && !violationText(error).includes(REFERENCE_INDEX);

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
    {
      label: "Registration",
      keywords: ["registration", "licence", "license", "vehicle papers"],
      points: 7,
    },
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

  /**
   * The headline badge reads "Service Overdue", so it has to mean exactly that:
   * a maintenance item is past its due date or mileage.
   *
   * Deriving it from the composite score instead made it lie. A vehicle with no
   * maintenance scheduled still scores 0 for documents and 0 for service
   * history, which drops the total below the "overdue" threshold — so the
   * dashboard claimed "Service Overdue" directly above "No maintenance
   * scheduled — you're all caught up." The score itself is unchanged and still
   * drives the number, the meter and the breakdown; only what the badge claims
   * is corrected.
   *
   * Everything else that merely warrants a look — a service coming up, an
   * expired or expiring document, or a low score from missing documents and
   * history — reads as "Attention Needed" rather than overdue.
   */
  const status: HealthStatus = due.length
    ? "overdue"
    : soon.length || expiredDocs.length || expiringDocs.length || statusFromScore(score) !== "good"
      ? "attention"
      : "good";

  return {
    score,
    status,
    rows: [
      {
        label: "Maintenance status",
        score: maintenanceScore,
        max: 40,
        detail: due.length
          ? `${due.length} overdue, ${soon.length} due soon`
          : `${soon.length} due soon`,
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
  /** True while the workshop directory (and therefore its slots) is loading. */
  providersLoading: boolean;
  /** Set when the directory could not be loaded at all. */
  providersError: string | null;
  retryProviders: () => void;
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
  /** Claims the slot in the database before it enters local state. */
  createBooking: (b: Omit<Booking, "id" | "ref" | "status" | "createdAt">) => Promise<Booking>;
  /** Writes the status to the database before local state moves. */
  setBookingStatus: (id: string, status: BookingStatus) => Promise<void>;
  rescheduleBooking: (id: string, date: string, time: string) => Promise<void>;
  completeBooking: (id: string) => Promise<void>;
  /** Removes one notification from the feed. Nothing else is touched. */
  deleteNotification: (id: string) => void;
  /** Puts a deleted notification back, for undo. */
  restoreNotification: (n: AppNotification) => void;
  /**
   * Mints a passport share link server-side. The token is access control, so it
   * is generated by the database, never in the browser.
   *
   * @param expiresAt optional ISO timestamp; omit for a link that runs until it
   *   is revoked.
   */
  createShareLink: (vehicleId: string, expiresAt?: string | null) => Promise<PassportShare>;
  /** Revokes the vehicle's active link immediately. */
  revokeShareLink: (vehicleId: string) => Promise<void>;
}

const AutoCareContext = createContext<AutoCareContextValue | null>(null);

export function AutoCareProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const userId = user?.id ?? null;
  const [state, setState] = useState<AutoCareState>(emptyState);
  const [providerList, setProviderList] = useState<Provider[]>([]);
  const [providersLoading, setProvidersLoading] = useState(true);
  const [providersError, setProvidersError] = useState<string | null>(null);
  /** Bumped by "Try again" to re-request the workshop directory. */
  const [providerAttempt, setProviderAttempt] = useState(0);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  /** Bumped by "Try again" to re-run the initial load. */
  const [attempt, setAttempt] = useState(0);

  /** Last snapshot known to be persisted — the diff base for background syncing. */
  const persisted = useRef<AutoCareState>(emptyState);

  // The workshop directory is public data, shared by signed-in and anonymous views.
  // Its load state is exposed because the booking flow's appointment slots come
  // from these rows — a failure there has to be visible and retryable, not
  // silently replaced by the offline fallback list.
  useEffect(() => {
    let active = true;
    setProvidersLoading(true);
    setProvidersError(null);
    void (async () => {
      try {
        const list = await loadProviders();
        if (!active) return;
        if (list.length) setProviderList(list);
      } catch (err) {
        if (!active) return;
        console.error("[AutoCare] workshop directory load failed", err);
        setProvidersError("We couldn't load workshop availability.");
      } finally {
        if (active) setProvidersLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [providerAttempt]);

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
        // A failed read here used to be indistinguishable from "never chose a
        // vehicle", silently dropping the user back to their first car.
        if (selection.error) {
          console.error("[AutoCare] selected vehicle read failed", selection.error);
        }
        // Restore the last selection when it still exists, else the first vehicle.
        // The device mirror covers the case where the remote row is missing or
        // unreadable — losing the selection on every refresh is worse than
        // trusting a value this browser wrote itself.
        const remembered = selection.data?.selected_vehicle_id ?? readSelectionMirror(userId);
        const exists = garage.vehicles.some((v) => v.id === remembered);
        setSelectedVehicleId(exists ? remembered : (garage.vehicles[0]?.id ?? null));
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
    // Mirrored immediately and synchronously: a refresh moments after switching
    // vehicles must not land back on the first car just because the debounced
    // network write had not fired yet, or failed silently.
    writeSelectionMirror(userId, selectedVehicleId);
    const timer = setTimeout(() => {
      void (async () => {
        const { error } = await supabase
          .from("garage_state")
          .upsert(
            { user_id: userId, selected_vehicle_id: selectedVehicleId },
            { onConflict: "user_id" },
          );
        // Not surfaced to the user — the mirror already kept the selection —
        // but no longer swallowed, so a failing write is diagnosable.
        if (error) console.error("[AutoCare] selected vehicle write failed", error);
      })();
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

  /** Prepends a notification, matching the shape the feed already stores. */
  const pushNotification = (
    s: AutoCareState,
    n: Omit<AppNotification, "id" | "date">,
  ): AutoCareState => ({
    ...s,
    notifications: [{ ...n, id: uid("n"), date: todayISO() }, ...s.notifications],
  });

  /** Body shared by the booking lifecycle notices. */
  const bookingNoticeBody = (providerName: string, date: string, time: string, ref: string) =>
    `${providerName} · ${formatDate(date)}, ${formatTimeLabel(time)}. Reference ${ref}.`;

  const value = useMemo<AutoCareContextValue>(() => {
    const vid = vehicle?.id ?? "";
    const scoped = <T extends { vehicleId: string }>(items: T[]) =>
      items.filter((i) => i.vehicleId === vid);

    /**
     * Single place a booking's status reaches Postgres. Throws on failure so the
     * caller never advances local state past what the database accepted, and
     * maps a slot collision to the same typed error the booking dialogs handle.
     */
    const writeBookingStatus = async (id: string, status: BookingStatus) => {
      if (!userId) throw new Error("Not signed in");
      const { error } = await supabase.from("bookings").update({ status }).eq("id", id);
      if (error) {
        if (isSlotCollision(error)) throw new Error(SLOT_TAKEN);
        console.error("[AutoCare] booking status update failed", error);
        throw error;
      }
    };

    return {
      hydrated,
      loadError,
      retryLoad: () => setAttempt((n) => n + 1),

      state,
      providers: providerList.length ? providerList : fallbackProviders,
      providersLoading,
      providersError,
      retryProviders: () => setProviderAttempt((n) => n + 1),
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
        .sort(byNewestFirst),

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

      createBooking: async (b) => {
        // Final guard before the booking enters state and is persisted. The
        // dialogs disable past slots, but they memoise their day list on mount,
        // so a tab left open overnight can still offer a slot that has passed.
        if (isPastSlot(b.date, b.time)) throw new Error(PAST_SLOT);
        if (!userId) throw new Error("Not signed in");

        const id = uid("b");
        let booking: Booking = {
          ...b,
          id,
          ref: bookingReference(),
          status: "pending",
          createdAt: todayISO(),
        };

        // Written straight through rather than waiting for the debounced batch:
        // the slot has to be claimed in Postgres before the UI can tell the user
        // it is theirs. The later batch upsert re-sends this same row by id,
        // which resolves to a no-op update and cannot trip the slot index.
        //
        // A reference clash is vanishingly unlikely but the database, not the
        // generator, is what guarantees uniqueness — so mint a fresh reference
        // and try again. The slot check comes first: a taken slot must surface
        // as SLOT_TAKEN, never be mistaken for a reference retry.
        for (let attempt = 1; ; attempt++) {
          // `as never` matches how the sync layer feeds these row maps to
          // supabase-js; the mapping itself is what guarantees the shape.
          const { error } = await supabase
            .from("bookings")
            .insert(bookingTo(booking, userId) as never);
          if (!error) break;
          if (isSlotCollision(error)) throw new Error(SLOT_TAKEN);
          if (isReferenceCollision(error) && attempt < REFERENCE_ATTEMPTS) {
            booking = { ...booking, ref: bookingReference() };
            continue;
          }
          console.error("[AutoCare] booking insert failed", error);
          throw error;
        }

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

      /**
       * Status decides whether a booking still holds its slot, so it is written
       * through to Postgres before local state moves. Cancelling or completing
       * only in memory would leave the row active in the database, keeping the
       * slot locked against everyone — including the owner rebooking it.
       */
      setBookingStatus: async (id, status) => {
        await writeBookingStatus(id, status);
        patch((s) => {
          const previous = s.bookings.find((b) => b.id === id);
          const bookings = s.bookings.map((b) => (b.id === id ? { ...b, status } : b));

          // Only real transitions are announced: re-applying the status a
          // booking already has must not stack up duplicate notices, and a
          // status with no entry in STATUS_NOTICE is a silent one.
          const notice = STATUS_NOTICE[status];
          if (!notice || !previous || previous.status === status) {
            return { ...s, bookings };
          }

          const provider = providerList.find((p) => p.id === previous.providerId);
          const providerName = provider?.name ?? "Provider";
          return pushActivity(
            pushNotification(
              { ...s, bookings },
              {
                vehicleId: previous.vehicleId,
                title: notice.title,
                body: bookingNoticeBody(providerName, previous.date, previous.time, previous.ref),
                tone: notice.tone,
              },
            ),
            previous.vehicleId,
            `${notice.activity} — ${previous.service}`,
            providerName,
          );
        });
      },

      /**
       * Moving a booking claims the new slot, so it goes through the database
       * first for the same reason a new booking does. Rescheduling onto the slot
       * the booking already holds is not a conflict — the index entry belongs to
       * that same row.
       */
      rescheduleBooking: async (id, date, time) => {
        if (isPastSlot(date, time)) throw new Error(PAST_SLOT);
        if (!userId) throw new Error("Not signed in");

        const { error } = await supabase
          .from("bookings")
          .update({ booking_date: date, booking_time: time })
          .eq("id", id);
        if (error) {
          if (isSlotCollision(error)) throw new Error(SLOT_TAKEN);
          console.error("[AutoCare] booking reschedule failed", error);
          throw error;
        }

        patch((s) => {
          const previous = s.bookings.find((b) => b.id === id);
          const bookings = s.bookings.map((b) => (b.id === id ? { ...b, date, time } : b));

          // Moving a booking onto the slot it already holds is a no-op, so it
          // should not read as a reschedule in the feed.
          if (!previous || (previous.date === date && previous.time === time)) {
            return { ...s, bookings };
          }

          const provider = providerList.find((p) => p.id === previous.providerId);
          const providerName = provider?.name ?? "Provider";
          return pushActivity(
            pushNotification(
              { ...s, bookings },
              {
                vehicleId: previous.vehicleId,
                title: "Booking rescheduled",
                // The new slot, with the reference deliberately unchanged.
                body: bookingNoticeBody(providerName, date, time, previous.ref),
                tone: "attention" as HealthStatus,
              },
            ),
            previous.vehicleId,
            `Booking rescheduled — ${previous.service}`,
            providerName,
          );
        });
      },

      /**
       * Marking a booking completed records the work the owner says was done and
       * rolls the linked maintenance item forward.
       *
       * The record is self-reported. Only the owner is involved in this flow, so
       * it cannot establish verification — RLS also rejects a customer-written
       * 'verified' row. Verified records require an authorised provider-side
       * confirmation, which does not exist yet.
       *
       * Completing releases the slot, so the status reaches Postgres first. The
       * records this derives — service record, expense, notification, activity —
       * hold no slot and keep using the batched sync.
       */
      completeBooking: async (id) => {
        // Deliberately no pre-await read of local state: that would be a stale
        // snapshot. The database write is idempotent, and the patch below
        // re-checks against fresh state before deriving anything.
        await writeBookingStatus(id, "completed");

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
                // The lifecycle event first, then what it produced.
                {
                  id: uid("n"),
                  vehicleId: booking.vehicleId,
                  title: "Booking completed",
                  body: bookingNoticeBody(
                    provider?.name ?? "Provider",
                    booking.date,
                    booking.time,
                    booking.ref,
                  ),
                  date: todayISO(),
                  tone: "good" as HealthStatus,
                },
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
        });
      },

      /**
       * Feed-only: the booking, service record, activity entry and vehicle a
       * notification refers to are untouched. The row leaves Postgres through
       * the same diff-based sync that wrote it, so no new delete path exists.
       */
      deleteNotification: (id) =>
        patch((s) => ({ ...s, notifications: s.notifications.filter((n) => n.id !== id) })),

      /**
       * Undo. Re-inserted with its original id and date, so the next sync
       * upserts the same row back rather than creating a duplicate, and the
       * feed's date ordering is unchanged.
       */
      restoreNotification: (n) =>
        patch((s) =>
          s.notifications.some((x) => x.id === n.id)
            ? s
            : { ...s, notifications: [n, ...s.notifications] },
        ),

      /**
       * Write-through: the database mints the token and returns the row, and
       * only then does it enter local state. The previous implementation built
       * the token in the browser from `uid()`, which falls back to a
       * `Date.now()`-seeded value whenever `crypto.randomUUID` is unavailable —
       * a guessable token on any page not served from a secure context.
       */
      createShareLink: async (vehicleId, expiresAt) => {
        if (!userId) throw new Error("Not signed in");
        const { data, error } = await createPassportShare(vehicleId, expiresAt);
        if (error) {
          console.error("[AutoCare] share link creation failed", error);
          throw error;
        }
        const row = (Array.isArray(data) ? data[0] : data) as Record<string, unknown> | null;
        const token = typeof row?.["token"] === "string" ? (row["token"] as string) : "";
        if (!token) throw new Error("Share link was not created");
        const share: PassportShare = {
          token,
          createdAt:
            typeof row?.["created_at"] === "string"
              ? (row["created_at"] as string)
              : new Date().toISOString(),
          expiresAt: typeof row?.["expires_at"] === "string" ? (row["expires_at"] as string) : null,
        };
        patch((s) => ({ ...s, shares: { ...s.shares, [vehicleId]: share } }));
        return share;
      },

      /**
       * Write-through for the same reason: revocation is the safety net for a
       * link that may already be in a stranger's hands, so it must reach the
       * database before the UI says it is gone — not sit in a debounce that a
       * closing tab would discard.
       */
      revokeShareLink: async (vehicleId) => {
        if (!userId) throw new Error("Not signed in");
        const { error } = await revokePassportShare(vehicleId);
        if (error) {
          console.error("[AutoCare] share link revocation failed", error);
          throw error;
        }
        patch((s) => {
          const shares = { ...s.shares };
          delete shares[vehicleId];
          return { ...s, shares };
        });
      },
    };
  }, [
    state,
    vehicle,
    hydrated,
    loadError,
    providerList,
    providersLoading,
    providersError,
    // createBooking/rescheduleBooking write directly to Supabase and close over
    // it, so a stale value here would reject every booking as "Not signed in".
    userId,
    patch,
  ]);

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
function matchMaintenance(maintenance: MaintenanceItem[], vehicleId: string, serviceName: string) {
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
