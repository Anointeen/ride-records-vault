/**
 * Server-only resolution of a public passport share token.
 *
 * `vehicle_shares` stays owner-only at the database level (no broad public
 * policy), so anonymous recipients never query it directly. Instead the token
 * is resolved here with privileged access and only the passport-safe subset of
 * the owner's data is returned: no contact details, expenses or documents URLs.
 */
import type {
  MaintenanceItem,
  ServiceRecord,
  Vehicle,
  VehicleDocument,
} from "@/lib/autocare-data";

export interface SharedPassportPayload {
  vehicle: Vehicle;
  maintenance: MaintenanceItem[];
  records: ServiceRecord[];
  documents: VehicleDocument[];
}

type Row = Record<string, unknown>;
const num = (v: unknown, fallback = 0) => (v === null || v === undefined ? fallback : Number(v));
const str = (v: unknown, fallback = "") => (typeof v === "string" ? v : fallback);

export async function resolveSharedPassport(
  token: string,
): Promise<SharedPassportPayload | null> {
  const trimmed = token.trim();
  if (!trimmed || trimmed.length < 8 || trimmed.length > 200) return null;

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  const { data: share, error } = await supabaseAdmin
    .from("vehicle_shares")
    .select("vehicle_id,user_id")
    .eq("token", trimmed)
    .maybeSingle();
  if (error || !share) return null;

  const [vehicleRes, maintenanceRes, recordsRes, documentsRes] = await Promise.all([
    supabaseAdmin
      .from("vehicles")
      .select("*")
      .eq("id", share.vehicle_id)
      .eq("user_id", share.user_id)
      .maybeSingle(),
    supabaseAdmin
      .from("maintenance_records")
      .select("*")
      .eq("vehicle_id", share.vehicle_id)
      .eq("user_id", share.user_id),
    supabaseAdmin
      .from("service_records")
      .select("*")
      .eq("vehicle_id", share.vehicle_id)
      .eq("user_id", share.user_id),
    supabaseAdmin
      .from("documents")
      .select("id,vehicle_id,title,expires_on")
      .eq("vehicle_id", share.vehicle_id)
      .eq("user_id", share.user_id),
  ]);

  const v = vehicleRes.data as Row | null;
  if (!v) return null;

  return {
    vehicle: {
      id: str(v['id']),
      nickname: str(v['nickname']),
      make: str(v['make']),
      model: str(v['model']),
      year: num(v['year'], 2020),
      trim: str(v['trim']),
      transmission: str(v['transmission']),
      fuelType: str(v['fuel_type']),
      mileage: num(v['current_mileage']),
      plate: str(v['registration_number']),
      vin: str(v['vin']),
      photo: str(v['image_url']),
      ownedSince: str(v['owned_since']),
    },
    maintenance: ((maintenanceRes.data ?? []) as Row[]).map((r) => ({
      id: str(r['id']),
      vehicleId: str(r['vehicle_id']),
      type: str(r['title']),
      dueDate: str(r['due_date']),
      dueMileage: num(r['due_mileage']),
      note: str(r['description']),
      intervalKm: num(r['interval_km'], 10000),
    })),
    records: ((recordsRes.data ?? []) as Row[]).map((r) => ({
      id: str(r['id']),
      vehicleId: str(r['vehicle_id']),
      type: str(r['service_type']),
      date: str(r['service_date']),
      mileage: num(r['mileage']),
      ...(r['cost'] === null || r['cost'] === undefined ? {} : { cost: num(r['cost']) }),
      ...(r['workshop'] ? { workshop: str(r['workshop']) } : {}),
      note: str(r['description']),
      verification: r['verification_status'] === "verified" ? ("verified" as const) : ("self" as const),
    })),
    documents: ((documentsRes.data ?? []) as Row[]).map((r) => ({
      id: str(r['id']),
      vehicleId: str(r['vehicle_id']),
      name: str(r['title']),
      expires: str(r['expires_on']),
    })),
  };
}
