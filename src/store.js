// the archive on the phone: one row per apartment, plus one row for settings and learned translations
export const SCHEMA = `CREATE TABLE IF NOT EXISTS apartments (id TEXT PRIMARY KEY NOT NULL, address TEXT NOT NULL, deadline TEXT, done INTEGER NOT NULL DEFAULT 0, updated INTEGER NOT NULL, deleted INTEGER NOT NULL DEFAULT 0, data TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS apartments_deadline ON apartments (deleted, done, deadline);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY NOT NULL, data TEXT NOT NULL);`
const UPSERT = `INSERT INTO apartments (id,address,deadline,done,updated,deleted,data) VALUES (?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET address=excluded.address,deadline=excluded.deadline,done=excluded.done,updated=excluded.updated,deleted=excluded.deleted,data=excluded.data`
export async function openStore(db) {
  await db.execute(SCHEMA)
  const seen = {}; let meta = '', chain = Promise.resolve()
  const row = a => [a.id, a.address || '', a.deadline || null, a.tasks.length && a.tasks.every(t => t.done) ? 1 : 0, a.updated || 0, a.deleted ? 1 : 0, JSON.stringify(a)]
  return {
    async load() {
      const apts = {}
      for (const r of (await db.query('SELECT id, data FROM apartments')).values || []) try { const a = JSON.parse(r.data); if (Array.isArray(a.tasks)) { apts[r.id] = a; seen[r.id] = r.data } } catch {}
      const s = (await db.query("SELECT data FROM settings WHERE key='main'")).values?.[0]?.data
      let m = {}; try { m = JSON.parse(s || '{}'); meta = s || '' } catch {}
      return { apts, ...m }
    },
    // writes only what changed, one save at a time, each save all-or-nothing
    save({ apts, ...m }) {
      const rows = [], now = JSON.stringify(m)
      for (const a of Object.values(apts)) { const r = row(a); if (seen[a.id] !== r[6]) rows.push(r) }
      if (!rows.length && now === meta) return chain
      return chain = chain.catch(() => {}).then(async () => {
        const set = rows.map(values => ({ statement: UPSERT, values }))
        if (now !== meta) set.push({ statement: "INSERT INTO settings (key,data) VALUES ('main',?) ON CONFLICT(key) DO UPDATE SET data=excluded.data", values: [now] })
        await db.executeSet(set, true)
        rows.forEach(r => seen[r[0]] = r[6]); meta = now
      })
    }
  }
}
