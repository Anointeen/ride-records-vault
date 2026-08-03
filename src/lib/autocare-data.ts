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
    help: "This service was booked and completed through AutoCare.",
  },
  self: {
    label: "Self-reported",
    help: "This record was manually added by the vehicle owner and has not been independently verified by AutoCare.",
  },
};

export const user = {
  name: "Daniel Okoro",
  email: "daniel.okoro@example.com",
  phone: "+234 802 114 8890",
  location: "Lekki, Lagos",
  currency: "NGN",
  plan: "AutoCare Free",
  memberSince: "March 2024",
};

/** "Today" for the demo dataset. */
export const TODAY = "2026-07-28";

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

export const seedVehicles: Vehicle[] = [
  {
    id: "v1",
    nickname: "Daily Driver",
    make: "Toyota",
    model: "Camry",
    year: 2019,
    trim: "SE 2.5L",
    transmission: "Automatic",
    fuelType: "Petrol",
    mileage: 84320,
    plate: "LSD-421-KJA",
    vin: "4T1B11HK9KU812394",
    photo: "camry",
    ownedSince: "2021-06-14",
  },
  {
    id: "v2",
    nickname: "Weekend SUV",
    make: "Honda",
    model: "CR-V",
    year: 2021,
    trim: "EX AWD",
    transmission: "CVT",
    fuelType: "Petrol",
    mileage: 41180,
    plate: "ABC-908-XA",
    vin: "2HKRW2H85MH602155",
    photo: "crv",
    ownedSince: "2023-02-02",
  },
];

export const seedMaintenance: MaintenanceItem[] = [
  {
    id: "m1",
    vehicleId: "v1",
    type: "Tyre Rotation & Replacement",
    dueDate: "2026-07-12",
    dueMileage: 84000,
    note: "Front tyres below tread depth limit",
    intervalKm: 10000,
  },
  {
    id: "m2",
    vehicleId: "v1",
    type: "Brake Pad Inspection",
    dueDate: "2026-08-09",
    dueMileage: 85500,
    note: "Squealing reported on last drive",
    intervalKm: 15000,
  },
  {
    id: "m3",
    vehicleId: "v1",
    type: "Engine Oil & Filter",
    dueDate: "2026-09-22",
    dueMileage: 89000,
    note: "5W-30 full synthetic",
    intervalKm: 10000,
  },
  {
    id: "m4",
    vehicleId: "v1",
    type: "Air Filter Replacement",
    dueDate: "2026-11-14",
    dueMileage: 92000,
    note: "Standard interval",
    intervalKm: 20000,
  },
  {
    id: "m10",
    vehicleId: "v2",
    type: "Engine Oil & Filter",
    dueDate: "2026-08-30",
    dueMileage: 42500,
    note: "0W-20 full synthetic",
    intervalKm: 10000,
  },
  {
    id: "m11",
    vehicleId: "v2",
    type: "Cabin Filter Replacement",
    dueDate: "2026-10-05",
    dueMileage: 45000,
    note: "Harmattan season prep",
    intervalKm: 15000,
  },
  {
    id: "m12",
    vehicleId: "v2",
    type: "Wheel Alignment",
    dueDate: "2026-12-01",
    dueMileage: 48000,
    note: "Standard interval",
    intervalKm: 20000,
  },
];

export const seedRecords: ServiceRecord[] = [
  {
    id: "sr1",
    vehicleId: "v1",
    type: "Battery Health Check",
    date: "2026-05-02",
    mileage: 81250,
    cost: 15000,
    workshop: "Prime Auto Garage",
    note: "Terminals cleaned, 12.6V holding",
    verification: "verified",
    bookingId: "b3",
  },
  {
    id: "sr2",
    vehicleId: "v1",
    type: "Engine Oil & Filter",
    date: "2026-03-18",
    mileage: 78900,
    cost: 46500,
    workshop: "Prime Auto Garage",
    note: "Mobil 1 full synthetic",
    verification: "verified",
  },
  {
    id: "sr3",
    vehicleId: "v1",
    type: "Suspension Bush Replacement",
    date: "2026-07-02",
    mileage: 83900,
    cost: 78000,
    workshop: "Roadside mechanic, Ajah",
    note: "Front lower arm bushes",
    verification: "self",
  },
  {
    id: "sr4",
    vehicleId: "v2",
    type: "Engine Oil & Filter",
    date: "2026-04-21",
    mileage: 38400,
    cost: 52000,
    workshop: "Honda Service Centre",
    note: "Dealer service, 0W-20",
    verification: "self",
  },
  {
    id: "sr5",
    vehicleId: "v2",
    type: "Full Detailing",
    date: "2026-06-11",
    mileage: 40120,
    cost: 65000,
    workshop: "Lustre Detailing Studio",
    note: "Interior deep clean + paint sealant",
    verification: "verified",
  },
];

export const providers: Provider[] = [
  {
    id: "p1",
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
    address: "14 Admiralty Way, Lekki Phase 1",
    phone: "+234 803 221 4410",
    slots: ["08:30", "10:00", "11:30", "14:00", "16:00"],
  },
  {
    id: "p2",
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
    address: "7 Freedom Way, Lekki",
    phone: "+234 806 553 9021",
    slots: ["09:00", "12:00", "15:00", "17:30"],
  },
  {
    id: "p3",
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
    address: "22 Ozumba Mbadiwe, Victoria Island",
    phone: "+234 809 440 1187",
    slots: ["08:30", "11:00", "13:30", "18:00"],
  },
  {
    id: "p4",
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
    address: "Km 12 Lekki-Epe Expressway",
    phone: "+234 701 998 3320",
    slots: ["08:00", "09:30", "11:00", "13:00", "15:30"],
  },
  {
    id: "p5",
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
    address: "3 Elf Bus Stop, Lekki",
    phone: "+234 802 771 6654",
    slots: ["09:00", "12:30", "16:00"],
  },
  {
    id: "p6",
    name: "RapidTow 24/7",
    category: "Towing",
    rating: 4.3,
    reviews: 52,
    completedJobs: 290,
    distanceKm: 8.8,
    verified: false,
    services: ["General maintenance", "Battery service"],
    priceRange: "₦18,000 – ₦90,000",
    hours: "24 hours",
    address: "Ajah roundabout, Lagos",
    phone: "+234 705 118 7742",
    slots: ["07:00", "10:00", "13:00", "19:00", "22:00"],
  },
];

export const seedBookings: Booking[] = [
  {
    id: "b1",
    ref: "AC-4821",
    vehicleId: "v1",
    providerId: "p4",
    service: "Tyre service",
    date: "2026-07-30",
    time: "10:30",
    price: 180000,
    notes: "Replace two front tyres",
    status: "confirmed",
    maintenanceId: "m1",
    createdAt: "2026-07-24",
  },
  {
    id: "b2",
    ref: "AC-4907",
    vehicleId: "v1",
    providerId: "p1",
    service: "Brake inspection",
    date: "2026-08-10",
    time: "09:00",
    price: 25000,
    status: "pending",
    maintenanceId: "m2",
    createdAt: "2026-07-26",
  },
  {
    id: "b3",
    ref: "AC-4410",
    vehicleId: "v1",
    providerId: "p1",
    service: "Battery service",
    date: "2026-05-02",
    time: "11:00",
    price: 15000,
    status: "completed",
    createdAt: "2026-04-28",
  },
  {
    id: "b4",
    ref: "AC-4335",
    vehicleId: "v2",
    providerId: "p3",
    service: "AC repair",
    date: "2026-04-17",
    time: "15:00",
    price: 30000,
    status: "cancelled",
    createdAt: "2026-04-12",
  },
  {
    id: "b5",
    ref: "AC-5012",
    vehicleId: "v2",
    providerId: "p5",
    service: "Car detailing",
    date: "2026-08-02",
    time: "12:30",
    price: 65000,
    status: "confirmed",
    createdAt: "2026-07-27",
  },
];

export const seedFuel: FuelLog[] = [
  { id: "f1", vehicleId: "v1", date: "2026-07-25", mileage: 84320, litres: 42.1, pricePerLitre: 1180, station: "TotalEnergies, Admiralty" },
  { id: "f2", vehicleId: "v1", date: "2026-07-12", mileage: 83780, litres: 40.5, pricePerLitre: 1165, station: "Mobil, Freedom Way" },
  { id: "f3", vehicleId: "v1", date: "2026-06-28", mileage: 83210, litres: 44.0, pricePerLitre: 1150, station: "NNPC, Ajah" },
  { id: "f4", vehicleId: "v1", date: "2026-06-14", mileage: 82640, litres: 39.8, pricePerLitre: 1140, station: "TotalEnergies, Admiralty" },
  { id: "f5", vehicleId: "v1", date: "2026-05-31", mileage: 82090, litres: 41.6, pricePerLitre: 1125, station: "Conoil, VI" },
  { id: "f6", vehicleId: "v2", date: "2026-07-20", mileage: 41180, litres: 48.2, pricePerLitre: 1180, station: "Mobil, Ikoyi" },
  { id: "f7", vehicleId: "v2", date: "2026-06-30", mileage: 40560, litres: 46.9, pricePerLitre: 1150, station: "TotalEnergies, Lekki" },
  { id: "f8", vehicleId: "v2", date: "2026-06-05", mileage: 39980, litres: 47.4, pricePerLitre: 1140, station: "NNPC, Ajah" },
];

export const seedExpenses: Expense[] = [
  { id: "e1", vehicleId: "v1", date: "2026-07-25", category: "Fuel", amount: 49678, note: "42.1 L @ ₦1,180" },
  { id: "e2", vehicleId: "v1", date: "2026-07-18", category: "Car wash", amount: 6000, note: "Full exterior + interior" },
  { id: "e3", vehicleId: "v1", date: "2026-07-02", category: "Repairs", amount: 78000, note: "Suspension bush replacement" },
  { id: "e4", vehicleId: "v1", date: "2026-06-24", category: "Tolls", amount: 4800, note: "Lekki–Ikoyi link" },
  { id: "e5", vehicleId: "v1", date: "2026-06-12", category: "Insurance", amount: 165000, note: "Comprehensive renewal" },
  { id: "e6", vehicleId: "v1", date: "2026-05-02", category: "Maintenance", amount: 15000, note: "Battery health check" },
  { id: "e7", vehicleId: "v2", date: "2026-07-20", category: "Fuel", amount: 56876, note: "48.2 L @ ₦1,180" },
  { id: "e8", vehicleId: "v2", date: "2026-06-11", category: "Maintenance", amount: 65000, note: "Full detailing" },
  { id: "e9", vehicleId: "v2", date: "2026-04-21", category: "Maintenance", amount: 52000, note: "Dealer oil service" },
];

export const seedDocuments: VehicleDocument[] = [
  { id: "d1", vehicleId: "v1", name: "Vehicle Registration", expires: "2027-01-18" },
  { id: "d2", vehicleId: "v1", name: "Insurance — Leadway Comprehensive", expires: "2027-03-04" },
  { id: "d3", vehicleId: "v1", name: "Roadworthiness Certificate", expires: "2026-08-21" },
  { id: "d4", vehicleId: "v1", name: "Vehicle Inspection (MVAA)", expires: "2026-07-02" },
  { id: "d5", vehicleId: "v2", name: "Vehicle Registration", expires: "2027-02-02" },
  { id: "d6", vehicleId: "v2", name: "Insurance — AIICO Comprehensive", expires: "2027-01-30" },
  { id: "d7", vehicleId: "v2", name: "Roadworthiness Certificate", expires: "2026-11-14" },
];

export const seedActivity: ActivityEntry[] = [
  { id: "a1", vehicleId: "v1", label: "Fuel logged — 42.1 L", detail: "TotalEnergies, Admiralty Way", date: "2026-07-25" },
  { id: "a2", vehicleId: "v1", label: "Mileage updated — 84,320 km", detail: "Manual entry", date: "2026-07-25" },
  { id: "a3", vehicleId: "v1", label: "Service completed — Battery check", detail: "Prime Auto Garage", date: "2026-05-02" },
  { id: "a4", vehicleId: "v1", label: "Insurance renewed", detail: "Leadway Assurance", date: "2026-06-12" },
  { id: "a5", vehicleId: "v2", label: "Booking confirmed — Detailing", detail: "Lustre Detailing Studio", date: "2026-07-27" },
  { id: "a6", vehicleId: "v2", label: "Fuel logged — 48.2 L", detail: "Mobil, Ikoyi", date: "2026-07-20" },
];

export const seedNotifications: AppNotification[] = [
  { id: "n1", vehicleId: "v1", title: "Tyre replacement overdue", body: "Camry is past the recommended tyre interval.", date: "2026-07-28", tone: "overdue" },
  { id: "n2", vehicleId: "v1", title: "Booking confirmed", body: "TrackGrip Tyre Centre · Thu 30 Jul, 10:30.", date: "2026-07-28", tone: "good" },
  { id: "n3", vehicleId: "v1", title: "Inspection certificate expired", body: "MVAA inspection expired on 02 Jul 2026.", date: "2026-07-27", tone: "overdue" },
  { id: "n4", vehicleId: "v1", title: "Roadworthiness expiring soon", body: "Expires 21 Aug 2026 — renew to avoid fines.", date: "2026-07-25", tone: "attention" },
  { id: "n5", vehicleId: "v2", title: "Detailing booked", body: "Lustre Detailing Studio · Sun 02 Aug, 12:30.", date: "2026-07-27", tone: "good" },
  { id: "n6", vehicleId: "v2", title: "Oil change due soon", body: "CR-V oil service due at 42,500 km.", date: "2026-07-22", tone: "attention" },
];

export const naira = (value: number) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(value);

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

export const relativeDay = (iso: string, today = TODAY) => {
  const a = new Date(`${iso}T00:00:00`).getTime();
  const b = new Date(`${today}T00:00:00`).getTime();
  const days = Math.round((b - a) / 86400000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days > 1 && days < 30) return `${days} days ago`;
  if (days < 0) return formatShortDate(iso);
  return formatDate(iso);
};

export const daysUntil = (iso: string, today = TODAY) =>
  Math.round((new Date(`${iso}T00:00:00`).getTime() - new Date(`${today}T00:00:00`).getTime()) / 86400000);

export const vehicleLabel = (v: Vehicle) => `${v.year} ${v.make} ${v.model}`;
