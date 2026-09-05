/**
 * Stands in for the passport RPC layer, implementing the contract that
 * get_shared_passport is specified to honour so the resolver can be tested
 * against valid, unknown, revoked and expired tokens.
 *
 * The fixture deliberately contains a SECOND owner with their own vehicle, so a
 * leak across accounts would show up as extra data in the payload.
 */
globalThis.__rpc = globalThis.__rpc || { calls: [], fail: null };

const OWNER = "11111111-1111-4111-8111-000000000001";
const OTHER = "22222222-2222-4222-8222-000000000002";

export const FIXTURE = {
  shares: [
    {
      token: "valid-token-aaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      vehicle_id: "veh-1",
      user_id: OWNER,
      revoked_at: null,
      expires_at: null,
    },
    {
      token: "revoked-token-bbbbbbbbbbbbbbbbbbbbbbbbbb",
      vehicle_id: "veh-1",
      user_id: OWNER,
      revoked_at: "2026-09-01T00:00:00Z",
      expires_at: null,
    },
    {
      token: "expired-token-cccccccccccccccccccccccccc",
      vehicle_id: "veh-1",
      user_id: OWNER,
      revoked_at: null,
      expires_at: "2026-01-01T00:00:00Z",
    },
    {
      token: "future-token-dddddddddddddddddddddddddd",
      vehicle_id: "veh-1",
      user_id: OWNER,
      revoked_at: null,
      expires_at: "2099-01-01T00:00:00Z",
    },
  ],
  vehicles: [
    {
      id: "veh-1",
      user_id: OWNER,
      nickname: "Daily",
      make: "Toyota",
      model: "Corolla",
      year: 2019,
      trim: "LE",
      transmission: "Automatic",
      fuel_type: "Petrol",
      current_mileage: 82000,
      registration_number: "LAG-123AA",
      vin: "VIN-OWNER-1",
      image_url: null,
      owned_since: "2021-03-01",
    },
    {
      id: "veh-2",
      user_id: OWNER,
      nickname: "Weekend",
      make: "Honda",
      model: "Civic",
      year: 2021,
      registration_number: "LAG-999ZZ",
      vin: "VIN-OWNER-2",
      current_mileage: 12000,
    },
    {
      id: "veh-other",
      user_id: OTHER,
      nickname: "NotYours",
      make: "Mazda",
      model: "3",
      year: 2020,
      registration_number: "OTHER-1",
      vin: "VIN-OTHER",
      current_mileage: 5000,
    },
  ],
  maintenance: [
    {
      id: "m-1",
      vehicle_id: "veh-1",
      user_id: OWNER,
      title: "Oil change",
      due_date: "2026-12-01",
      due_mileage: 90000,
      description: "",
      interval_km: 10000,
    },
    {
      id: "m-other",
      vehicle_id: "veh-other",
      user_id: OTHER,
      title: "Brakes",
      due_date: "2026-12-01",
      due_mileage: 20000,
      description: "",
      interval_km: 10000,
    },
  ],
  records: [
    {
      id: "r-1",
      vehicle_id: "veh-1",
      user_id: OWNER,
      service_type: "Oil change",
      service_date: "2026-06-01",
      mileage: 78000,
      cost: 25000,
      workshop: "Lekki Motors",
      description: "",
      verification_status: "verified",
    },
    {
      id: "r-2",
      vehicle_id: "veh-1",
      user_id: OWNER,
      service_type: "Tyres",
      service_date: "2026-03-01",
      mileage: 70000,
      cost: null,
      workshop: null,
      description: "",
      verification_status: "self_reported",
    },
    {
      id: "r-other",
      vehicle_id: "veh-other",
      user_id: OTHER,
      service_type: "Clutch",
      service_date: "2026-05-01",
      mileage: 4000,
      cost: 1,
      workshop: "Elsewhere",
      description: "",
      verification_status: "verified",
    },
  ],
  documents: [
    {
      id: "d-1",
      vehicle_id: "veh-1",
      user_id: OWNER,
      title: "Insurance",
      expires_on: "2027-01-01",
    },
    {
      id: "d-other",
      vehicle_id: "veh-other",
      user_id: OTHER,
      title: "Other insurance",
      expires_on: "2027-01-01",
    },
  ],
};

/** Mirrors the WHERE clause of get_shared_passport. */
function resolve(token) {
  const share = FIXTURE.shares.find(
    (s) =>
      s.token === token &&
      s.revoked_at === null &&
      (s.expires_at === null || new Date(s.expires_at).getTime() > Date.now()),
  );
  if (!share) return null;
  const mine = (rows) =>
    rows
      .filter((r) => r.vehicle_id === share.vehicle_id && r.user_id === share.user_id)
      .map(({ user_id, ...rest }) => rest);
  const vehicle = FIXTURE.vehicles.find(
    (v) => v.id === share.vehicle_id && v.user_id === share.user_id,
  );
  if (!vehicle) return null;
  const { user_id, ...v } = vehicle;
  return {
    vehicle: v,
    maintenance: mine(FIXTURE.maintenance),
    records: mine(FIXTURE.records),
    // The SQL selects id, vehicle_id, title, expires_on — never file_url.
    documents: mine(FIXTURE.documents).map((d) => ({
      id: d.id,
      vehicle_id: d.vehicle_id,
      title: d.title,
      expires_on: d.expires_on,
    })),
  };
}

function call(fn, args) {
  globalThis.__rpc.calls.push({ fn, args });
  if (globalThis.__rpc.fail) return Promise.resolve({ data: null, error: globalThis.__rpc.fail });
  if (fn !== "get_shared_passport") return Promise.resolve({ data: null, error: null });
  return Promise.resolve({ data: resolve(args.p_token), error: null });
}

export const getSharedPassport = (token) => call("get_shared_passport", { p_token: token });
export const createPassportShare = (vehicleId, expiresAt) =>
  call("create_passport_share", { p_vehicle_id: vehicleId, p_expires_at: expiresAt ?? null });
export const revokePassportShare = (vehicleId) =>
  call("revoke_passport_share", { p_vehicle_id: vehicleId });
