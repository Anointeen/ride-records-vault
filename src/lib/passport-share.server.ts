/**
 * Resolution of a public passport share token.
 *
 * `vehicle_shares` stays owner-only at the database level (no anon policy), so
 * anonymous recipients never query it — or any base table — directly. The token
 * goes to exactly one SECURITY DEFINER function, `get_shared_passport`, which
 * validates it (exists, not revoked, not expired) and returns the curated
 * payload for a single vehicle: no owner identity, contact details, other
 * vehicles, expenses, or document file URLs.
 *
 * Validation lives in that function rather than here, so there is one auditable
 * gate. This module only maps its rows into the app's domain shapes.
 */
import { getSharedPassport } from "@/lib/passport-rpc";
import type { MaintenanceItem, ServiceRecord, Vehicle, VehicleDocument } from "@/lib/autocare-data";

export interface SharedPassportPayload {
  vehicle: Vehicle;
  maintenance: MaintenanceItem[];
  records: ServiceRecord[];
  documents: VehicleDocument[];
}

type Row = Record<string, unknown>;
const num = (v: unknown, fallback = 0) => (v === null || v === undefined ? fallback : Number(v));
const str = (v: unknown, fallback = "") => (typeof v === "string" ? v : fallback);

export async function resolveSharedPassport(token: string): Promise<SharedPassportPayload | null> {
  const trimmed = token.trim();
  if (!trimmed || trimmed.length < 8 || trimmed.length > 200) return null;

  const { data, error } = await getSharedPassport(trimmed);
  if (error) {
    // Logged for diagnosis, never surfaced: the visitor is told only that the
    // link is unavailable, so an unknown token and a revoked one look identical.
    console.error("[AutoCare] shared passport lookup failed", error);
    return null;
  }

  const payload = (data ?? null) as {
    vehicle?: Row | null;
    maintenance?: Row[] | null;
    records?: Row[] | null;
    documents?: Row[] | null;
  } | null;

  const v = payload?.vehicle ?? null;
  if (!v) return null;

  const list = (rows: Row[] | null | undefined) => (Array.isArray(rows) ? rows : []);
  const maintenanceRes = { data: list(payload?.maintenance) };
  const recordsRes = { data: list(payload?.records) };
  const documentsRes = { data: list(payload?.documents) };

  return {
    vehicle: {
      id: str(v["id"]),
      nickname: str(v["nickname"]),
      make: str(v["make"]),
      model: str(v["model"]),
      year: num(v["year"], 2020),
      trim: str(v["trim"]),
      transmission: str(v["transmission"]),
      fuelType: str(v["fuel_type"]),
      mileage: num(v["current_mileage"]),
      plate: str(v["registration_number"]),
      vin: str(v["vin"]),
      photo: str(v["image_url"]),
      ownedSince: str(v["owned_since"]),
    },
    maintenance: ((maintenanceRes.data ?? []) as Row[]).map((r) => ({
      id: str(r["id"]),
      vehicleId: str(r["vehicle_id"]),
      type: str(r["title"]),
      dueDate: str(r["due_date"]),
      dueMileage: num(r["due_mileage"]),
      note: str(r["description"]),
      intervalKm: num(r["interval_km"], 10000),
    })),
    records: ((recordsRes.data ?? []) as Row[]).map((r) => ({
      id: str(r["id"]),
      vehicleId: str(r["vehicle_id"]),
      type: str(r["service_type"]),
      date: str(r["service_date"]),
      mileage: num(r["mileage"]),
      ...(r["cost"] === null || r["cost"] === undefined ? {} : { cost: num(r["cost"]) }),
      ...(r["workshop"] ? { workshop: str(r["workshop"]) } : {}),
      note: str(r["description"]),
      verification:
        r["verification_status"] === "verified" ? ("verified" as const) : ("self" as const),
    })),
    documents: ((documentsRes.data ?? []) as Row[]).map((r) => ({
      id: str(r["id"]),
      vehicleId: str(r["vehicle_id"]),
      name: str(r["title"]),
      expires: str(r["expires_on"]),
    })),
  };
}
