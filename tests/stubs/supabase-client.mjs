/**
 * Minimal stand-in for the Supabase client: serves the table selects loadGarage
 * issues and records every write syncGarage attempts.
 */
globalThis.__db = globalThis.__db || { tables: {}, calls: [] };
const db = () => globalThis.__db;

const builder = (table) => {
  const q = { table, filters: {} };
  const api = {
    select() {
      q.op = "select";
      return api;
    },
    eq(col, val) {
      q.filters[col] = val;
      return api;
    },
    order() {
      return api;
    },
    maybeSingle() {
      q.single = true;
      return run();
    },
    upsert(rows, opts) {
      db().calls.push({ op: "upsert", table, rows, opts });
      return Promise.resolve({ data: null, error: null });
    },
    insert(row) {
      db().calls.push({ op: "insert", table, row });
      return Promise.resolve({ data: [row], error: null });
    },
    update(patch) {
      db().calls.push({ op: "update", table, patch });
      return api;
    },
    delete() {
      return {
        in: (col, ids) => {
          db().calls.push({ op: "delete", table, col, ids });
          return Promise.resolve({ error: null });
        },
      };
    },
    then: (resolve, reject) => run().then(resolve, reject),
  };
  async function run() {
    db().calls.push({ op: "select", table });
    const rows = (db().tables[table] ?? []).filter((r) =>
      Object.entries(q.filters).every(([c, v]) => r[c] === v),
    );
    return q.single ? { data: rows[0] ?? null, error: null } : { data: rows, error: null };
  }
  return api;
};

export const supabase = {
  from: (table) => builder(table),
  rpc: () => Promise.resolve({ data: null, error: null }),
  auth: {
    getSession: async () => ({ data: { session: null } }),
    getUser: async () => ({ data: { user: null }, error: null }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
  },
};
