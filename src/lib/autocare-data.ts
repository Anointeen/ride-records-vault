export type HealthStatus = "good" | "attention" | "overdue";

export const statusLabel: Record<HealthStatus, string> = {
  good: "Good",
  attention: "Attention Needed",
  overdue: "Service Overdue",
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
  healthScore: number;
  status: HealthStatus;
  photo: string;
}

export const vehicles: Vehicle[] = [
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
    healthScore: 82,
    status: "attention",
    photo: "camry",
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
    healthScore: 94,
    status: "good",
    photo: "crv",
  },
];

export const healthCategories = [
  { name: "Engine", score: 88, status: "good" as HealthStatus },
  { name: "Transmission", score: 91, status: "good" as HealthStatus },
  { name: "Brakes", score: 62, status: "attention" as HealthStatus },
  { name: "Tyres", score: 48, status: "overdue" as HealthStatus },
  { name: "Battery", score: 74, status: "attention" as HealthStatus },
  { name: "Suspension", score: 85, status: "good" as HealthStatus },
  { name: "Cooling System", score: 90, status: "good" as HealthStatus },
];

export interface MaintenanceItem {
  id: string;
  type: string;
  bucket: "due" | "soon" | "upcoming" | "completed";
  dueDate: string;
  dueMileage: number;
  note: string;
  cost?: number;
  workshop?: string;
}

export const maintenance: MaintenanceItem[] = [
  {
    id: "m1",
    type: "Tyre Rotation & Replacement",
    bucket: "due",
    dueDate: "12 Jul 2026",
    dueMileage: 84000,
    note: "Front tyres below tread depth limit",
  },
  {
    id: "m2",
    type: "Brake Pad Inspection",
    bucket: "soon",
    dueDate: "09 Aug 2026",
    dueMileage: 86000,
    note: "Squealing reported on last drive",
  },
  {
    id: "m3",
    type: "Engine Oil & Filter",
    bucket: "upcoming",
    dueDate: "22 Sep 2026",
    dueMileage: 89000,
    note: "5W-30 full synthetic",
  },
  {
    id: "m4",
    type: "Air Filter Replacement",
    bucket: "upcoming",
    dueDate: "14 Nov 2026",
    dueMileage: 92000,
    note: "Standard interval",
  },
  {
    id: "m5",
    type: "Battery Health Check",
    bucket: "completed",
    dueDate: "02 May 2026",
    dueMileage: 81250,
    note: "Terminals cleaned, 12.6V holding",
    cost: 15000,
    workshop: "Prime Auto Garage",
  },
  {
    id: "m6",
    type: "Engine Oil & Filter",
    bucket: "completed",
    dueDate: "18 Mar 2026",
    dueMileage: 78900,
    note: "Mobil 1 full synthetic",
    cost: 46500,
    workshop: "Prime Auto Garage",
  },
];

export const recentActivity = [
  { id: "a1", label: "Fuel logged — 42.1 L", detail: "Total Energies, Admiralty Way", when: "2 days ago" },
  { id: "a2", label: "Mileage updated — 84,320 km", detail: "Manual entry", when: "2 days ago" },
  { id: "a3", label: "Service completed — Battery check", detail: "Prime Auto Garage", when: "12 May" },
  { id: "a4", label: "Insurance renewed", detail: "Leadway Assurance · expires 04 Mar 2027", when: "04 Mar" },
];

export interface Provider {
  id: string;
  name: string;
  category: string;
  rating: number;
  reviews: number;
  distanceKm: number;
  verified: boolean;
  services: string[];
  priceRange: string;
  hours: string;
  address: string;
}

export const providers: Provider[] = [
  {
    id: "p1",
    name: "Prime Auto Garage",
    category: "Mechanic",
    rating: 4.8,
    reviews: 214,
    distanceKm: 2.4,
    verified: true,
    services: ["Full service", "Diagnostics", "Brakes", "Suspension"],
    priceRange: "₦20,000 – ₦180,000",
    hours: "Mon–Sat · 8:00 – 18:00",
    address: "14 Admiralty Way, Lekki Phase 1",
  },
  {
    id: "p2",
    name: "VoltFix Auto Electricals",
    category: "Auto Electrician",
    rating: 4.6,
    reviews: 98,
    distanceKm: 3.9,
    verified: true,
    services: ["Wiring", "Alternator", "Battery", "Starter"],
    priceRange: "₦12,000 – ₦95,000",
    hours: "Mon–Sat · 9:00 – 19:00",
    address: "7 Freedom Way, Lekki",
  },
  {
    id: "p3",
    name: "ChillPoint AC Care",
    category: "AC Repair",
    rating: 4.4,
    reviews: 61,
    distanceKm: 5.1,
    verified: false,
    services: ["AC gas", "Compressor", "Cabin filter"],
    priceRange: "₦15,000 – ₦120,000",
    hours: "Daily · 8:30 – 20:00",
    address: "22 Ozumba Mbadiwe, Victoria Island",
  },
  {
    id: "p4",
    name: "TrackGrip Tyre Centre",
    category: "Tyre Service",
    rating: 4.7,
    reviews: 143,
    distanceKm: 6.3,
    verified: true,
    services: ["Tyre fitting", "Alignment", "Balancing"],
    priceRange: "₦8,000 – ₦250,000",
    hours: "Mon–Sun · 8:00 – 19:00",
    address: "Km 12 Lekki-Epe Expressway",
  },
  {
    id: "p5",
    name: "Lustre Detailing Studio",
    category: "Detailing",
    rating: 4.9,
    reviews: 76,
    distanceKm: 4.2,
    verified: true,
    services: ["Interior detail", "Paint correction", "Ceramic coating"],
    priceRange: "₦25,000 – ₦400,000",
    hours: "Mon–Sat · 9:00 – 18:00",
    address: "3 Elf Bus Stop, Lekki",
  },
  {
    id: "p6",
    name: "RapidTow 24/7",
    category: "Towing",
    rating: 4.3,
    reviews: 52,
    distanceKm: 8.8,
    verified: false,
    services: ["Flatbed tow", "Jump start", "Roadside"],
    priceRange: "₦18,000 – ₦90,000",
    hours: "24 hours",
    address: "Ajah roundabout, Lagos",
  },
];

export const bookingStages = [
  "Booking Confirmed",
  "Vehicle Received",
  "Inspection",
  "Service in Progress",
  "Ready for Pickup",
  "Completed",
];

export interface Booking {
  id: string;
  provider: string;
  service: string;
  vehicle: string;
  date: string;
  time: string;
  price: string;
  tab: "upcoming" | "completed" | "cancelled";
  stage: number;
}

export const bookings: Booking[] = [
  {
    id: "b1",
    provider: "TrackGrip Tyre Centre",
    service: "Tyre replacement (2 front)",
    vehicle: "Toyota Camry 2019",
    date: "Thu, 30 Jul 2026",
    time: "10:30",
    price: "₦180,000 est.",
    tab: "upcoming",
    stage: 1,
  },
  {
    id: "b2",
    provider: "Prime Auto Garage",
    service: "Brake pad inspection",
    vehicle: "Toyota Camry 2019",
    date: "Mon, 10 Aug 2026",
    time: "09:00",
    price: "₦25,000 est.",
    tab: "upcoming",
    stage: 0,
  },
  {
    id: "b3",
    provider: "Prime Auto Garage",
    service: "Battery health check",
    vehicle: "Toyota Camry 2019",
    date: "Sat, 02 May 2026",
    time: "11:00",
    price: "₦15,000",
    tab: "completed",
    stage: 5,
  },
  {
    id: "b4",
    provider: "ChillPoint AC Care",
    service: "AC gas top-up",
    vehicle: "Honda CR-V 2021",
    date: "Fri, 17 Apr 2026",
    time: "15:00",
    price: "₦30,000",
    tab: "cancelled",
    stage: 0,
  },
];

export const fuelLogs = [
  { id: "f1", date: "25 Jul 2026", mileage: 84320, litres: 42.1, pricePerLitre: 1180, station: "TotalEnergies, Admiralty" },
  { id: "f2", date: "12 Jul 2026", mileage: 83780, litres: 40.5, pricePerLitre: 1165, station: "Mobil, Freedom Way" },
  { id: "f3", date: "28 Jun 2026", mileage: 83210, litres: 44.0, pricePerLitre: 1150, station: "NNPC, Ajah" },
  { id: "f4", date: "14 Jun 2026", mileage: 82640, litres: 39.8, pricePerLitre: 1140, station: "TotalEnergies, Admiralty" },
  { id: "f5", date: "31 May 2026", mileage: 82090, litres: 41.6, pricePerLitre: 1125, station: "Conoil, VI" },
];

export const expenses = [
  { id: "e1", date: "25 Jul 2026", category: "Fuel", amount: 49678, note: "42.1 L @ ₦1,180" },
  { id: "e2", date: "18 Jul 2026", category: "Car wash", amount: 6000, note: "Full exterior + interior" },
  { id: "e3", date: "02 Jul 2026", category: "Repairs", amount: 78000, note: "Suspension bush replacement" },
  { id: "e4", date: "24 Jun 2026", category: "Tolls", amount: 4800, note: "Lekki–Ikoyi link" },
  { id: "e5", date: "12 Jun 2026", category: "Insurance", amount: 165000, note: "Comprehensive renewal" },
  { id: "e6", date: "02 May 2026", category: "Maintenance", amount: 15000, note: "Battery health check" },
];

export const monthlySpend = [
  { month: "Feb", fuel: 82000, maintenance: 12000, other: 9000 },
  { month: "Mar", fuel: 91000, maintenance: 46500, other: 14000 },
  { month: "Apr", fuel: 88500, maintenance: 0, other: 21000 },
  { month: "May", fuel: 95400, maintenance: 15000, other: 11500 },
  { month: "Jun", fuel: 92300, maintenance: 78000, other: 169800 },
  { month: "Jul", fuel: 99100, maintenance: 0, other: 10800 },
];

export const mileageTrend = [
  { month: "Feb", km: 79200 },
  { month: "Mar", km: 80350 },
  { month: "Apr", km: 81400 },
  { month: "May", km: 82300 },
  { month: "Jun", km: 83400 },
  { month: "Jul", km: 84320 },
];

export const documents = [
  { id: "d1", name: "Vehicle Registration", expires: "18 Jan 2027", status: "good" as HealthStatus },
  { id: "d2", name: "Insurance — Leadway Comprehensive", expires: "04 Mar 2027", status: "good" as HealthStatus },
  { id: "d3", name: "Roadworthiness Certificate", expires: "21 Aug 2026", status: "attention" as HealthStatus },
  { id: "d4", name: "Vehicle Inspection (MVAA)", expires: "02 Jul 2026", status: "overdue" as HealthStatus },
];

export const notifications = [
  { id: "n1", title: "Tyre replacement overdue", body: "Camry is 320 km past the recommended tyre interval.", when: "Today", tone: "overdue" as HealthStatus },
  { id: "n2", title: "Booking confirmed", body: "TrackGrip Tyre Centre · Thu 30 Jul, 10:30.", when: "Today", tone: "good" as HealthStatus },
  { id: "n3", title: "Inspection certificate expired", body: "MVAA inspection expired on 02 Jul 2026.", when: "Yesterday", tone: "overdue" as HealthStatus },
  { id: "n4", title: "Roadworthiness expiring soon", body: "Expires 21 Aug 2026 — renew to avoid fines.", when: "3 days ago", tone: "attention" as HealthStatus },
];

export const naira = (value: number) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(value);

export const km = (value: number) => `${value.toLocaleString("en-US")} km`;
