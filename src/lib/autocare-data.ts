export type HealthStatus = "good" | "attention" | "overdue";

export const statusLabel: Record<HealthStatus, string> = {
  good: "Good",
  attention: "Attention Needed",
  overdue: "Service Overdue",
};

/** How trustworthy a record is. Only AutoCare-completed bookings can be "verified". */
export type Verification = "verified" | "self";

export const verificationCopy: Record<Verification, { label: string; help: string }> = {
  verified: {
    label: "Verified",
    help: "Confirmed through AutoCare by the workshop that carried out the work.",
  },
  self: {
    label: "Self-reported",
    help: "This record was manually added by the vehicle owner and has not been independently verified by AutoCare.",
  },
};

/**
 * Every date in AutoCare is a plain YYYY-MM-DD on the owner's own calendar.
 * These helpers read local date parts on purpose: `toISOString().slice(0, 10)`
 * converts to UTC first and lands on the previous day for any timezone east of
 * it, which would silently shift due dates and log entries for Lagos users.
 */
export const toISODate = (d: Date): string => {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/** Today, as the owner's calendar sees it. */
export const todayISO = (): string => toISODate(new Date());

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** True when a value can be stored in one of the database's `uuid` columns. */
export const isUuid = (value: string | null | undefined): boolean =>
  typeof value === "string" && UUID_PATTERN.test(value);

export interface Vehicle {
  id: string;
  nickname: string;
  make: string;
  model: string;
  year: number;
  trim: string;
  transmission: string;
  fuelType: string;
  mileage: number;
  plate: string;
  vin: string;
  photo: string;
  ownedSince: string;
}

export interface MaintenanceItem {
  id: string;
  vehicleId: string;
  type: string;
  dueDate: string;
  dueMileage: number;
  note: string;
  intervalKm: number;
}

export interface ServiceRecord {
  id: string;
  vehicleId: string;
  type: string;
  date: string;
  mileage: number;
  cost?: number;
  workshop?: string;
  note: string;
  verification: Verification;
  bookingId?: string;
}

export interface Provider {
  id: string;
  name: string;
  category: string;
  rating: number;
  reviews: number;
  completedJobs: number;
  distanceKm: number;
  verified: boolean;
  services: string[];
  priceRange: string;
  hours: string;
  address: string;
  phone: string;
  slots: string[];
  description?: string;
  logoUrl?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

export type BookingStatus = "pending" | "confirmed" | "in_progress" | "completed" | "cancelled";

export const bookingFlow: BookingStatus[] = ["pending", "confirmed", "in_progress", "completed"];

export const bookingStatusMeta: Record<BookingStatus, { label: string; tone: HealthStatus }> = {
  pending: { label: "Pending", tone: "attention" },
  confirmed: { label: "Confirmed", tone: "good" },
  in_progress: { label: "In Progress", tone: "attention" },
  completed: { label: "Completed", tone: "good" },
  cancelled: { label: "Cancelled", tone: "overdue" },
};

export interface Booking {
  id: string;
  ref: string;
  vehicleId: string;
  providerId: string;
  service: string;
  date: string;
  time: string;
  price?: number;
  notes?: string;
  status: BookingStatus;
  maintenanceId?: string;
  createdAt: string;
}

export interface FuelLog {
  id: string;
  vehicleId: string;
  date: string;
  mileage: number;
  litres: number;
  pricePerLitre: number;
  station: string;
}

export interface Expense {
  id: string;
  vehicleId: string;
  date: string;
  category: string;
  amount: number;
  note: string;
}

export interface VehicleDocument {
  id: string;
  vehicleId: string;
  name: string;
  expires: string;
}

export interface ActivityEntry {
  id: string;
  vehicleId: string;
  label: string;
  detail: string;
  date: string;
}

export interface AppNotification {
  id: string;
  vehicleId: string | null;
  title: string;
  body: string;
  date: string;
  tone: HealthStatus;
  /**
   * `created_at` as stored by the database, read only. `date` is day-level, so
   * this is what orders notices created on the same day. Absent until the row
   * has been loaded back, which marks it as created in this session.
   */
  createdAt?: string;
}

export const serviceCatalog = [
  "General maintenance",
  "Oil change",
  "Brake inspection",
  "Brake repair",
  "Tyre service",
  "Battery service",
  "AC repair",
  "Auto electrical",
  "Car detailing",
];

/**
 * Offline mirror of the seeded `service_providers` directory, used only when the
 * live query fails. Each `id` is the real primary key of the corresponding
 * seeded row, so a booking made against this list still references an existing
 * provider — placeholder ids would be rejected by the `uuid` column and would
 * fail the whole sync batch. Field values mirror the seed (addresses include the
 * city, matching how `providerFrom` joins address and city) so the UI shows the
 * same details whether it is reading the database or this fallback.
 *
 * Keep in step with supabase/migrations/20260803065622_*.sql.
 */
export const providers: Provider[] = [
  {
    id: "11111111-1111-4111-8111-000000000001",
    name: "Prime Auto Garage",
    category: "Mechanic",
    rating: 4.8,
    reviews: 214,
    completedJobs: 1240,
    distanceKm: 2.4,
    verified: true,
    services: ["General maintenance", "Oil change", "Brake inspection", "Brake repair"],
    priceRange: "₦20,000 – ₦180,000",
    hours: "Mon–Sat · 8:00 – 18:00",
    address: "14 Admiralty Way, Lekki Phase 1, Lagos",
    phone: "+234 803 221 4410",
    slots: ["08:30", "10:00", "11:30", "14:00", "16:00"],
  },
  {
    id: "11111111-1111-4111-8111-000000000002",
    name: "VoltFix Auto Electricals",
    category: "Auto Electrician",
    rating: 4.6,
    reviews: 98,
    completedJobs: 610,
    distanceKm: 3.9,
    verified: true,
    services: ["Auto electrical", "Battery service", "General maintenance"],
    priceRange: "₦12,000 – ₦95,000",
    hours: "Mon–Sat · 9:00 – 19:00",
    address: "7 Freedom Way, Lekki, Lagos",
    phone: "+234 806 553 9021",
    slots: ["09:00", "12:00", "15:00", "17:30"],
  },
  {
    id: "11111111-1111-4111-8111-000000000003",
    name: "ChillPoint AC Care",
    category: "AC Repair",
    rating: 4.4,
    reviews: 61,
    completedJobs: 340,
    distanceKm: 5.1,
    verified: false,
    services: ["AC repair", "General maintenance"],
    priceRange: "₦15,000 – ₦120,000",
    hours: "Daily · 8:30 – 20:00",
    address: "22 Ozumba Mbadiwe, Victoria Island, Lagos",
    phone: "+234 809 440 1187",
    slots: ["08:30", "11:00", "13:30", "18:00"],
  },
  {
    id: "11111111-1111-4111-8111-000000000004",
    name: "TrackGrip Tyre Centre",
    category: "Tyre Service",
    rating: 4.7,
    reviews: 143,
    completedJobs: 880,
    distanceKm: 6.3,
    verified: true,
    services: ["Tyre service", "Brake inspection", "General maintenance"],
    priceRange: "₦8,000 – ₦250,000",
    hours: "Mon–Sun · 8:00 – 19:00",
    address: "Km 12 Lekki-Epe Expressway, Lagos",
    phone: "+234 701 998 3320",
    slots: ["08:00", "09:30", "11:00", "13:00", "15:30"],
  },
  {
    id: "11111111-1111-4111-8111-000000000005",
    name: "Lustre Detailing Studio",
    category: "Detailing",
    rating: 4.9,
    reviews: 76,
    completedJobs: 470,
    distanceKm: 4.2,
    verified: true,
    services: ["Car detailing"],
    priceRange: "₦25,000 – ₦400,000",
    hours: "Mon–Sat · 9:00 – 18:00",
    address: "3 Elf Bus Stop, Lekki, Lagos",
    phone: "+234 802 771 6654",
    slots: ["09:00", "12:30", "16:00"],
  },
  {
    id: "11111111-1111-4111-8111-000000000006",
    name: "RapidTow 24/7",
    category: "Towing",
    rating: 4.3,
    reviews: 52,
    completedJobs: 290,
    distanceKm: 8.8,
    verified: false,
    services: ["General maintenance"],
    priceRange: "₦18,000 – ₦90,000",
    hours: "24 hours · Daily",
    address: "18 Ikorodu Road, Maryland, Lagos",
    phone: "+234 705 220 7788",
    slots: ["00:00", "06:00", "12:00", "18:00"],
  },
];

export const naira = (value: number) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(value);

export const km = (value: number) => `${value.toLocaleString("en-US")} km`;

export const formatDate = (iso: string) => {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

export const formatShortDate = (iso: string) => {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "short" });
};

/** "Friday 14 August" — used where a date needs to read as a sentence. */
export const formatLongDate = (iso: string) => {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
};

export const relativeDay = (iso: string, today = todayISO()) => {
  const a = new Date(`${iso}T00:00:00`).getTime();
  const b = new Date(`${today}T00:00:00`).getTime();
  const days = Math.round((b - a) / 86400000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days > 1 && days < 30) return `${days} days ago`;
  if (days < 0) return formatShortDate(iso);
  return formatDate(iso);
};

export const daysUntil = (iso: string, today = todayISO()) =>
  Math.round(
    (new Date(`${iso}T00:00:00`).getTime() - new Date(`${today}T00:00:00`).getTime()) / 86400000,
  );

/**
 * True when a YYYY-MM-DD date — optionally with an HH:mm slot — is already in
 * the past on the owner's own calendar.
 *
 * Dates are compared as strings and times as minutes-since-midnight, so nothing
 * round-trips through `Date` parsing or UTC. A slot with no time yet chosen is
 * only judged on its date.
 */
export function isPastSlot(date: string, time?: string, now = new Date()): boolean {
  if (!date) return false;
  const today = toISODate(now);
  if (date < today) return true;
  if (date > today) return false;
  if (!time) return false;
  const [h, m] = time.split(":").map(Number);
  if (!Number.isFinite(h)) return false;
  const slotMinutes = h * 60 + (Number.isFinite(m) ? m : 0);
  return slotMinutes < now.getHours() * 60 + now.getMinutes();
}

/* ------------------------------ booking refs ------------------------------ */

/**
 * Reference alphabet, chosen so a reference can be read down a phone without
 * ambiguity: no I/L/O/U and no 0/1, which are the pairs people mishear or
 * mistype. 30 symbols over 6 places is 729,000,000 combinations.
 */
const REFERENCE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ";

export const REFERENCE_LENGTH = 6;

/** Shape of a reference minted by the current generator. */
export const REFERENCE_PATTERN = new RegExp(`^AC-[${REFERENCE_ALPHABET}]{${REFERENCE_LENGTH}}$`);

/**
 * A booking reference, e.g. `AC-7K4P92`.
 *
 * Uses the crypto RNG where available rather than Math.random, and rejects
 * bytes above the largest multiple of the alphabet size so every symbol is
 * equally likely — a modulo over all 256 values would quietly favour the first
 * 16 symbols. Uniqueness is still enforced by the database; this only makes a
 * collision rare enough that the retry almost never runs.
 */
export function bookingReference(): string {
  const size = REFERENCE_ALPHABET.length;
  const ceiling = 256 - (256 % size);
  const out: string[] = [];
  const rng = typeof crypto !== "undefined" && "getRandomValues" in crypto ? crypto : null;

  while (out.length < REFERENCE_LENGTH) {
    if (rng) {
      const bytes = new Uint8Array(REFERENCE_LENGTH);
      rng.getRandomValues(bytes);
      for (const byte of bytes) {
        if (out.length === REFERENCE_LENGTH) break;
        if (byte >= ceiling) continue;
        out.push(REFERENCE_ALPHABET[byte % size]!);
      }
    } else {
      out.push(REFERENCE_ALPHABET[Math.floor(Math.random() * size)]!);
    }
  }
  return `AC-${out.join("")}`;
}

export const vehicleLabel = (v: Vehicle) => `${v.year} ${v.make} ${v.model}`;

/** Selectable fuel types. No default — blank means "not entered yet". */
export const fuelTypeOptions = [
  "Petrol",
  "Diesel",
  "Hybrid",
  "Plug-in Hybrid",
  "Electric",
  "CNG",
  "LPG",
  "Other",
] as const;

/** Selectable transmission types. No default — blank means "not entered yet". */
export const transmissionOptions = [
  "Manual",
  "Automatic",
  "CVT",
  "Semi-Automatic",
  "Dual-Clutch (DCT)",
  "Unknown",
] as const;

/** Display helper: never invent a value for a spec the owner hasn't entered. */
export const orDash = (value?: string | null) => {
  const v = (value ?? "").trim();
  return v && v !== "—" ? v : "—";
};
