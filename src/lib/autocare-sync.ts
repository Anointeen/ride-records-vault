/**
 * Persistence layer for the AutoCare garage.
 *
 * The app keeps one in-memory `AutoCareState` shape (unchanged, so every screen
 * keeps working) and this module maps it to and from the normalised Supabase
 * tables. Every row carries `user_id`, and RLS scopes reads/writes to the
 * signed-in owner, so data is isolated per user and persists across devices.
 */
import { supabase } from "@/integrations/supabase/client";
import { isUuid } from "@/lib/autocare-data";
import type {
  ActivityEntry,
  AppNotification,
  Booking,
  BookingStatus,
  Expense,
  FuelLog,
  HealthStatus,
  MaintenanceItem,
  Provider,
  ServiceRecord,
  Vehicle,
  VehicleDocument,
} from "@/lib/autocare-data";

export interface AutoCareState {
  vehicles: Vehicle[];
  maintenance: MaintenanceItem[];
  records: ServiceRecord[];
  bookings: Booking[];
  fuel: FuelLog[];
  expenses: Expense[];
  documents: VehicleDocument[];
  activity: ActivityEntry[];
  notifications: AppNotification[];
  /** Active passport share link per vehicle id. Revoked links are not loaded. */
  shares: Record<string, PassportShare>;
}

/**
 * A live passport share link. Minted and revoked server-side through the
 * passport RPCs, so the client only ever reads these.
 */
export interface PassportShare {
  token: string;
  createdAt: string;
  /** ISO timestamp, or null when the link runs until it is revoked. */
  expiresAt: string | null;
}

export const emptyState: AutoCareState = {
  vehicles: [],
  maintenance: [],
  records: [],
  bookings: [],
  fuel: [],
  expenses: [],
  documents: [],
  activity: [],
  notifications: [],
  shares: {},
};

type Row = Record<string, unknown>;

const num = (v: unknown, fallback = 0) => (v === null || v === undefined ? fallback : Number(v));
const str = (v: unknown, fallback = "") => (typeof v === "string" ? v : fallback);

/* ------------------------------- row mappers ------------------------------ */

const vehicleFrom = (r: Row): Vehicle => ({
  id: str(r["id"]),
  nickname: str(r["nickname"]),
  make: str(r["make"]),
  model: str(r["model"]),
  year: num(r["year"], 2020),
  trim: str(r["trim"]),
  transmission: str(r["transmission"]),
  fuelType: str(r["fuel_type"]),
  mileage: num(r["current_mileage"]),
  plate: str(r["registration_number"]),
  vin: str(r["vin"]),
  photo: str(r["image_url"]),
  ownedSince: str(r["owned_since"]),
});

const vehicleTo = (v: Vehicle, userId: string): Row => ({
  id: v.id,
  user_id: userId,
  nickname: v.nickname,
  make: v.make,
  model: v.model,
  year: v.year,
  trim: v.trim,
  transmission: v.transmission,
  fuel_type: v.fuelType,
  current_mileage: v.mileage,
  registration_number: v.plate,
  vin: v.vin,
  image_url: v.photo || null,
  owned_since: v.ownedSince || null,
});

const maintenanceFrom = (r: Row): MaintenanceItem => ({
  id: str(r["id"]),
  vehicleId: str(r["vehicle_id"]),
  type: str(r["title"]),
  dueDate: str(r["due_date"]),
  dueMileage: num(r["due_mileage"]),
  note: str(r["description"]),
  intervalKm: num(r["interval_km"], 10000),
});

const maintenanceTo = (m: MaintenanceItem, userId: string): Row => ({
  id: m.id,
  user_id: userId,
  vehicle_id: m.vehicleId,
  title: m.type,
  description: m.note,
  category: "General",
  due_date: m.dueDate || null,
  due_mileage: m.dueMileage,
  interval_km: m.intervalKm,
  status: "open",
});

const recordFrom = (r: Row): ServiceRecord => ({
  id: str(r["id"]),
  vehicleId: str(r["vehicle_id"]),
  type: str(r["service_type"]),
  date: str(r["service_date"]),
  mileage: num(r["mileage"]),
  ...(r["cost"] === null || r["cost"] === undefined ? {} : { cost: num(r["cost"]) }),
  ...(r["workshop"] ? { workshop: str(r["workshop"]) } : {}),
  note: str(r["description"]),
  verification: r["verification_status"] === "verified" ? "verified" : "self",
  ...(r["booking_id"] ? { bookingId: str(r["booking_id"]) } : {}),
});

const recordTo = (r: ServiceRecord, userId: string): Row => ({
  id: r.id,
  user_id: userId,
  vehicle_id: r.vehicleId,
  booking_id: r.bookingId ?? null,
  service_type: r.type,
  description: r.note,
  workshop: r.workshop ?? null,
  service_date: r.date,
  mileage: r.mileage,
  cost: r.cost ?? null,
  verification_status: r.verification === "verified" ? "verified" : "self_reported",
});

const bookingFrom = (r: Row): Booking => ({
  id: str(r["id"]),
  ref: str(r["reference"]),
  vehicleId: str(r["vehicle_id"]),
  providerId: str(r["provider_id"]),
  service: str(r["service_type"]),
  date: str(r["booking_date"]),
  time: str(r["booking_time"]),
  ...(r["price"] === null || r["price"] === undefined ? {} : { price: num(r["price"]) }),
  ...(r["notes"] ? { notes: str(r["notes"]) } : {}),
  status: str(r["status"], "pending") as BookingStatus,
  ...(r["maintenance_id"] ? { maintenanceId: str(r["maintenance_id"]) } : {}),
  createdAt: str(r["created_at"]).slice(0, 10),
});

/**
 * `bookings.provider_id` is a `uuid` column, so a non-UUID value makes Postgres
 * reject the row and fail the entire write batch with it. Every provider id the
 * app can offer is a real primary key, so this should never fire — it is here so
 * a stray value degrades to an unlinked booking rather than blocking the sync.
 */
const providerRef = (providerId: string | undefined): string | null => {
  if (!providerId) return null;
  if (isUuid(providerId)) return providerId;
  console.warn("[AutoCare] dropping non-UUID provider id from booking:", providerId);
  return null;
};

export const bookingTo = (b: Booking, userId: string): Row => ({
  id: b.id,
  user_id: userId,
  vehicle_id: b.vehicleId,
  provider_id: providerRef(b.providerId),
  reference: b.ref,
  service_type: b.service,
  booking_date: b.date,
  booking_time: b.time,
  price: b.price ?? null,
  notes: b.notes ?? null,
  status: b.status,
  maintenance_id: b.maintenanceId ?? null,
});

const fuelFrom = (r: Row): FuelLog => ({
  id: str(r["id"]),
  vehicleId: str(r["vehicle_id"]),
  date: str(r["date"]),
  mileage: num(r["mileage"]),
  litres: num(r["litres"]),
  pricePerLitre: num(r["price_per_litre"]),
  station: str(r["station"]),
});

const fuelTo = (f: FuelLog, userId: string): Row => ({
  id: f.id,
  user_id: userId,
  vehicle_id: f.vehicleId,
  date: f.date,
  mileage: f.mileage,
  litres: f.litres,
  price_per_litre: f.pricePerLitre,
  amount: Math.round(f.litres * f.pricePerLitre),
  station: f.station,
});

const expenseFrom = (r: Row): Expense => ({
  id: str(r["id"]),
  vehicleId: str(r["vehicle_id"]),
  date: str(r["date"]),
  category: str(r["category"]),
  amount: num(r["amount"]),
  note: str(r["description"]),
});

const expenseTo = (e: Expense, userId: string): Row => ({
  id: e.id,
  user_id: userId,
  vehicle_id: e.vehicleId,
  category: e.category,
  description: e.note,
  amount: e.amount,
  date: e.date,
});

const documentFrom = (r: Row): VehicleDocument => ({
  id: str(r["id"]),
  vehicleId: str(r["vehicle_id"]),
  name: str(r["title"]),
  expires: str(r["expires_on"]),
});

const documentTo = (d: VehicleDocument, userId: string): Row => ({
  id: d.id,
  user_id: userId,
  vehicle_id: d.vehicleId,
  document_type: "Vehicle document",
  title: d.name,
  expires_on: d.expires || null,
});

const activityFrom = (r: Row): ActivityEntry => ({
  id: str(r["id"]),
  vehicleId: str(r["vehicle_id"]),
  label: str(r["label"]),
  detail: str(r["detail"]),
  date: str(r["date"]),
});

const activityTo = (a: ActivityEntry, userId: string): Row => ({
  id: a.id,
  user_id: userId,
  vehicle_id: a.vehicleId || null,
  label: a.label,
  detail: a.detail,
  date: a.date,
});

const notificationFrom = (r: Row): AppNotification => ({
  id: str(r["id"]),
  vehicleId: (r["vehicle_id"] as string | null) ?? null,
  title: str(r["title"]),
  body: str(r["body"]),
  date: str(r["date"]),
  tone: str(r["tone"], "good") as HealthStatus,
  // Read-only: the column has a database default and is never written back, so
  // the feed can order same-day notices by when they were actually created.
  ...(r["created_at"] ? { createdAt: str(r["created_at"]) } : {}),
});

const notificationTo = (n: AppNotification, userId: string): Row => ({
  id: n.id,
  user_id: userId,
  vehicle_id: n.vehicleId,
  title: n.title,
  body: n.body,
  tone: n.tone,
  date: n.date,
});

export const providerFrom = (r: Row): Provider => ({
  id: str(r["id"]),
  name: str(r["name"]),
  category: str(r["category"]),
  rating: num(r["rating"]),
  reviews: num(r["review_count"]),
  completedJobs: num(r["completed_jobs"]),
  distanceKm: num(r["distance_km"]),
  verified: r["verified"] === true,
  services: Array.isArray(r["services"]) ? (r["services"] as string[]) : [],
  priceRange: str(r["price_range"]),
  hours: str(r["hours"]),
  address: [str(r["address"]), str(r["city"])].filter(Boolean).join(", "),
  phone: str(r["phone"]),
  slots: Array.isArray(r["slots"]) ? (r["slots"] as string[]) : [],
  description: str(r["description"]),
  logoUrl: (r["logo_url"] as string | null) ?? null,
  latitude: r["latitude"] === null ? null : num(r["latitude"]),
  longitude: r["longitude"] === null ? null : num(r["longitude"]),
});

/* --------------------------------- loading -------------------------------- */

// Contact columns are only readable by signed-in users, so anonymous visitors
// fetch the public directory columns only.
const PROVIDER_PUBLIC_COLUMNS =
  "id,name,description,category,address,city,state,latitude,longitude,logo_url,rating,review_count,completed_jobs,distance_km,verified,services,price_range,hours,slots,created_at,updated_at";

export async function loadProviders(): Promise<Provider[]> {
  const { data: sessionData } = await supabase.auth.getSession();
  const columns = sessionData.session ? "*" : PROVIDER_PUBLIC_COLUMNS;
  const { data, error } = await supabase
    .from("service_providers")
    .select(columns)
    .order("rating", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((r) => providerFrom(r as unknown as Row));
}

export async function loadGarage(userId: string): Promise<AutoCareState> {
  const table = (name: string) =>
    supabase
      .from(name as never)
      .select("*")
      .eq("user_id", userId);

  const [
    vehicles,
    maintenance,
    records,
    bookings,
    fuel,
    expenses,
    documents,
    activity,
    notifications,
    shares,
  ] = await Promise.all([
    table("vehicles"),
    table("maintenance_records"),
    table("service_records"),
    table("bookings"),
    table("fuel_records"),
    table("expense_records"),
    table("documents"),
    table("activity_entries"),
    table("notifications"),
    table("vehicle_shares"),
  ]);

  const firstError = [
    vehicles,
    maintenance,
    records,
    bookings,
    fuel,
    expenses,
    documents,
    activity,
    notifications,
    shares,
  ].find((r) => r.error)?.error;
  if (firstError) throw firstError;

  const rows = (r: { data: unknown }) => (r.data ?? []) as Row[];

  return {
    vehicles: rows(vehicles).map(vehicleFrom),
    maintenance: rows(maintenance).map(maintenanceFrom),
    records: rows(records).map(recordFrom),
    bookings: rows(bookings).map(bookingFrom),
    fuel: rows(fuel).map(fuelFrom),
    expenses: rows(expenses).map(expenseFrom),
    documents: rows(documents).map(documentFrom),
    activity: rows(activity).map(activityFrom),
    notifications: rows(notifications).map(notificationFrom),
    // Only links that are still live: a revoked or expired row stays in the
    // table as history but must never be offered as a working link. Rows loaded
    // before the lifecycle migration is applied have neither column, which reads
    // as "active" — the same behaviour the app had before.
    shares: Object.fromEntries(
      rows(shares)
        .filter((r) => !r["revoked_at"])
        .filter((r) => {
          const expires = r["expires_at"];
          return !expires || new Date(str(expires)).getTime() > Date.now();
        })
        .map((r) => [
          str(r["vehicle_id"]),
          {
            token: str(r["token"]),
            createdAt: str(r["created_at"]),
            expiresAt: r["expires_at"] ? str(r["expires_at"]) : null,
          },
        ]),
    ),
  };
}

/* --------------------------------- syncing -------------------------------- */

interface TableSpec<T extends { id: string }> {
  table: string;
  items: (s: AutoCareState) => T[];
  to: (item: T, userId: string) => Row;
  /**
   * Rows that may only ever be INSERTed. They are written with
   * `ON CONFLICT DO NOTHING` so a resend can never become an UPDATE.
   */
  writeOnce?: (item: T) => boolean;
}

/** Write order matters: parents first, and bookings before verified records. */
const SPECS = [
  { table: "vehicles", items: (s) => s.vehicles, to: vehicleTo } as TableSpec<Vehicle>,
  { table: "bookings", items: (s) => s.bookings, to: bookingTo } as TableSpec<Booking>,
  {
    table: "maintenance_records",
    items: (s) => s.maintenance,
    to: maintenanceTo,
  } as TableSpec<MaintenanceItem>,
  {
    table: "service_records",
    items: (s) => s.records,
    to: recordTo,
    /**
     * A verified record is write-once. RLS only permits UPDATE on rows that are
     * still self-reported (`USING verification_status = 'self_reported'`), so an
     * upsert that resolves to UPDATE on an already-verified row is rejected.
     *
     * That is reachable: when a sync fails partway, the persisted base is not
     * advanced, so a verified record that reached the database still looks
     * unsent on the next pass and gets resent. Merging it would be denied and
     * every later sync would fail with it — a permanent save deadlock. Writing
     * it as insert-or-ignore keeps new records inserting normally while making
     * a resend a harmless no-op. Nothing mutates a verified record after
     * completeBooking creates it, so no legitimate write is lost.
     */
    writeOnce: (r) => r.verification === "verified",
  } as TableSpec<ServiceRecord>,
  { table: "fuel_records", items: (s) => s.fuel, to: fuelTo } as TableSpec<FuelLog>,
  { table: "expense_records", items: (s) => s.expenses, to: expenseTo } as TableSpec<Expense>,
  {
    table: "documents",
    items: (s) => s.documents,
    to: documentTo,
  } as TableSpec<VehicleDocument>,
  {
    table: "activity_entries",
    items: (s) => s.activity,
    to: activityTo,
  } as TableSpec<ActivityEntry>,
  {
    table: "notifications",
    items: (s) => s.notifications,
    to: notificationTo,
  } as TableSpec<AppNotification>,
] as const;

const key = (row: Row) => JSON.stringify(row);

/**
 * Raised when one or more tables could not be persisted. Carries only the table
 * names — never the underlying Postgres text — so it is safe to log or inspect.
 * The tables that did save stay saved; this is failure isolation, not a
 * transaction.
 */
export class SyncFailure extends Error {
  readonly tables: string[];

  constructor(tables: string[]) {
    super(`Could not save: ${tables.join(", ")}`);
    this.name = "SyncFailure";
    this.tables = tables;
  }
}

/**
 * Diffs the previous persisted snapshot against the current state and writes
 * only what changed. Deletes run child-first so foreign keys stay valid.
 */
export async function syncGarage(
  userId: string,
  prev: AutoCareState,
  next: AutoCareState,
): Promise<void> {
  const deletions: { table: string; ids: string[] }[] = [];
  const writes: { table: string; rows: Row[]; insertOnly?: boolean }[] = [];

  for (const spec of SPECS) {
    const before = new Map(
      (spec.items(prev) as { id: string }[]).map((i) => [i.id, key(spec.to(i as never, userId))]),
    );
    const after = spec.items(next) as { id: string }[];
    const afterIds = new Set(after.map((i) => i.id));

    const changed = after.filter((i) => before.get(i.id) !== key(spec.to(i as never, userId)));

    // Write-once rows go out in their own insert-or-ignore batch; everything
    // else keeps the existing merge behaviour.
    const { writeOnce } = spec;
    const mergeable = writeOnce ? changed.filter((i) => !writeOnce(i as never)) : changed;
    const insertOnly = writeOnce ? changed.filter((i) => writeOnce(i as never)) : [];

    if (mergeable.length)
      writes.push({
        table: spec.table,
        rows: mergeable.map((i) => spec.to(i as never, userId)),
      });
    if (insertOnly.length)
      writes.push({
        table: spec.table,
        rows: insertOnly.map((i) => spec.to(i as never, userId)),
        insertOnly: true,
      });

    const removed = [...before.keys()].filter((id) => !afterIds.has(id));
    if (removed.length) deletions.push({ table: spec.table, ids: removed });
  }

  // Every operation below is attempted even if an earlier one fails, so one
  // unhealthy table cannot stop unrelated tables from being saved. Order is
  // still honoured for the dependencies that are real — parents before children
  // on write, children before parents on delete — but a failure there can only
  // produce another Postgres error (a foreign key violation), never a corrupt
  // write, because the database enforces those invariants itself.
  const failed: string[] = [];
  const record = (table: string, operation: "write" | "delete", error: unknown) => {
    // Logged with the underlying error for diagnosis; callers only ever surface
    // the app's friendly message.
    console.error(`[AutoCare] sync ${operation} failed for ${table}`, error);
    const label = `${table} (${operation})`;
    if (!failed.includes(label)) failed.push(label);
  };

  // Passport share links are deliberately absent from this diff. A share token
  // is access control, so it is minted and revoked write-through through the
  // passport RPCs rather than travelling in a debounced batch — a revoke that
  // sits in a 500 ms timer is a link that is still live. `state.shares` is
  // therefore read-only here: loadGarage fills it, and nothing writes it back.
  for (const del of deletions.reverse()) {
    const { error } = await supabase
      .from(del.table as never)
      .delete()
      .in("id", del.ids);
    if (error) record(del.table, "delete", error);
  }

  for (const write of writes) {
    const { error } = await supabase.from(write.table as never).upsert(write.rows as never, {
      onConflict: "id",
      // ON CONFLICT DO NOTHING for write-once rows: an already-stored row is
      // left untouched instead of triggering an UPDATE that RLS would reject.
      ...(write.insertOnly ? { ignoreDuplicates: true } : {}),
    });
    if (error) record(write.table, "write", error);
  }

  // Reported as one failure after everything has been attempted, so the caller
  // keeps its existing behaviour: show the friendly message and leave the
  // persisted base untouched, which makes the next sync retry what did not land.
  if (failed.length) throw new SyncFailure(failed);
}
