/**
 * The migration is the actual access-control boundary for public sharing, so it
 * is checked here too.
 *
 * These are structural assertions over the SQL text, not an execution of it —
 * there is no Postgres in this test environment. They exist to catch the
 * properties that would be catastrophic to lose silently in a later edit: the
 * revoked/expired predicates, the SECURITY DEFINER search_path pin, the absence
 * of file_url, and the grant surface. Executing the function against a real
 * database is a separate manual step, documented in the task report.
 */
import { readFileSync, readdirSync } from "node:fs";

export default async function run({ check, section }) {
  const dir = "supabase/migrations";
  const file = readdirSync(dir).find((f) => f.includes("passport_share_lifecycle"));
  const sql = readFileSync(`${dir}/${file}`, "utf8");
  const fn = (name) => {
    const start = sql.indexOf(`FUNCTION public.${name}`);
    const end = sql.indexOf("$fn$;", start);
    return start < 0 ? "" : sql.slice(start, end);
  };

  section("The public read path is the only thing anonymous callers can touch");
  const read = fn("get_shared_passport");
  check("get_shared_passport exists", read.length > 0);
  check(
    "anon may execute it",
    /GRANT EXECUTE ON FUNCTION public\.get_shared_passport\(text\) TO anon, authenticated;/.test(
      sql,
    ),
  );
  check(
    "it is revoked from PUBLIC first",
    /REVOKE ALL ON FUNCTION public\.get_shared_passport\(text\) FROM PUBLIC;/.test(sql),
  );
  check(
    "anon may NOT mint links",
    /REVOKE ALL ON FUNCTION public\.create_passport_share\(uuid, timestamptz\) FROM PUBLIC, anon;/.test(
      sql,
    ),
  );
  check(
    "anon may NOT revoke links",
    /REVOKE ALL ON FUNCTION public\.revoke_passport_share\(uuid\) FROM PUBLIC, anon;/.test(sql),
  );
  check(
    "minting is granted to authenticated only",
    /GRANT EXECUTE ON FUNCTION public\.create_passport_share\(uuid, timestamptz\) TO authenticated;/.test(
      sql,
    ),
  );
  const grants = sql.match(/GRANT[^;]+;/g) ?? [];
  check(
    "every grant here is on a function, never on a table",
    grants.length > 0 && grants.every((g) => /ON FUNCTION/.test(g)),
    grants.join(" | "),
  );
  check(
    "the only thing anon is granted is the public read function",
    grants.filter((g) => /\banon\b/.test(g)).every((g) => /get_shared_passport/.test(g)),
    grants.filter((g) => /\banon\b/.test(g)).join(" | "),
  );
  check("no RLS policy is created for anon", !/CREATE POLICY[\s\S]*?TO[^;]*anon/i.test(sql));
  check(
    "no policy is created at all — the existing owner-only one still stands",
    !/CREATE POLICY/i.test(sql),
  );

  section("A token only resolves while it is genuinely live");
  check("revoked links are excluded", /s\.revoked_at IS NULL/.test(read));
  check(
    "expired links are excluded",
    /s\.expires_at IS NULL OR s\.expires_at > now\(\)/.test(read),
  );
  check("exactly one share row is considered", /LIMIT 1/.test(read));
  check(
    "an unknown token yields no row rather than an error",
    /FROM share/.test(read) && /WITH share AS/.test(read),
  );

  section("The payload is curated and single-vehicle");
  check("it runs as SECURITY DEFINER", /SECURITY DEFINER/.test(read));
  check("with a pinned search_path", /SET search_path = public/.test(read));
  check("and is read-only", /STABLE/.test(read) && !/\b(INSERT|UPDATE|DELETE)\b/.test(read));
  check(
    "the vehicle is scoped by both the share's vehicle and its owner",
    /WHERE v\.id = share\.vehicle_id AND v\.user_id = share\.user_id/.test(read),
  );
  for (const table of ["m", "r", "d"]) {
    check(
      `the ${table === "m" ? "maintenance" : table === "r" ? "records" : "documents"} subquery is scoped by both`,
      new RegExp(
        `WHERE ${table}\\.vehicle_id = share\\.vehicle_id AND ${table}\\.user_id = share\\.user_id`,
      ).test(read),
    );
  }
  check("document file URLs are never selected", !/file_url/.test(read));
  check(
    "no owner identity is selected into the payload",
    !/'user_id'|v\.user_id,|email/.test(read),
  );
  check(
    "only four keys are built",
    (read.match(/'(vehicle|maintenance|records|documents)',/g) ?? []).length === 4,
  );
  check(
    "expenses, fuel, bookings and notifications are not reachable",
    !/expense_records|fuel_records|bookings|notifications|profiles/.test(read),
  );

  section("Tokens are minted by the database");
  const create = fn("create_passport_share");
  check(
    "the token comes from gen_random_uuid, not the client",
    /gen_random_uuid\(\)::text[\s\S]*gen_random_uuid\(\)::text/.test(create),
  );
  check(
    "ownership is checked before minting",
    /v_owner <> auth\.uid\(\)/.test(create) && /RAISE EXCEPTION 'Vehicle not found'/.test(create),
  );
  check("an unauthenticated caller is refused", /auth\.uid\(\) IS NULL/.test(create));
  check("a past expiry is refused", /p_expires_at <= now\(\)/.test(create));
  check(
    "minting a new link revokes the previous one",
    /UPDATE public\.vehicle_shares\s*SET revoked_at = now\(\)/.test(create),
  );
  check("it runs as the caller, so RLS still applies", /SECURITY INVOKER/.test(create));

  section("Revocation is scoped to the owner");
  const revoke = fn("revoke_passport_share");
  check("it only touches the caller's rows", /user_id = auth\.uid\(\)/.test(revoke));
  check("it only touches live rows", /revoked_at IS NULL/.test(revoke));
  check("it runs as the caller", /SECURITY INVOKER/.test(revoke));

  section("One active link per vehicle, with revoked rows kept as history");
  check(
    "the blanket unique constraint is dropped",
    /DROP CONSTRAINT IF EXISTS vehicle_shares_vehicle_id_key/.test(sql),
  );
  check(
    "a partial unique index replaces it",
    /CREATE UNIQUE INDEX IF NOT EXISTS vehicle_shares_active_vehicle_idx[\s\S]*?WHERE revoked_at IS NULL/.test(
      sql,
    ),
  );
  check("token lookups are indexed", /vehicle_shares_token_active_idx/.test(sql));

  section("The migration changes no data and no unrelated object");
  check("no rows are deleted", !/DELETE FROM|TRUNCATE/i.test(sql));
  check("no table is dropped", !/DROP TABLE/i.test(sql));
  check(
    "no other table is altered",
    (sql.match(/ALTER TABLE public\.(\w+)/g) ?? []).every((m) => m.endsWith("vehicle_shares")),
  );
  check(
    "booking, notification and auth objects are untouched",
    !/bookings_active_slot_idx|bookings_reference_key|auth\.users|ROW LEVEL SECURITY/.test(sql),
  );
}
