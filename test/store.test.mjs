// the archive code against a real SQLite engine
import test from 'node:test'; import assert from 'node:assert'; import { DatabaseSync } from 'node:sqlite'
import { openStore } from '../src/store.js'
const wrap = d => ({ execute: async s => d.exec(s), query: async s => ({ values: d.prepare(s).all() }), n: 0,
  async executeSet(set) { this.n += set.length; d.exec('BEGIN'); try { for (const { statement, values } of set) d.prepare(statement).run(...values); d.exec('COMMIT') } catch (e) { d.exec('ROLLBACK'); throw e } } })
const apt = (id, x = {}) => ({ id, address: "O'Katu 1", deadline: '2026-12-31', updated: 5, tasks: [{ id: 't', ar: 'صبغ', done: false }], ...x })
test('saves, reopens, and writes only changes', async () => {
  const raw = new DatabaseSync(':memory:'), db = wrap(raw); let s = await openStore(db)
  assert.deepEqual((await s.load()).apts, {})
  const apts = { a: apt('a'), b: apt('b') }; await s.save({ apts, learned: { k: { ar: 'x' } }, srv: false }); assert.equal(db.n, 3)
  await s.save({ apts, learned: { k: { ar: 'x' } }, srv: false }); assert.equal(db.n, 3)
  apts.a.tasks[0].done = true; await s.save({ apts, learned: { k: { ar: 'x' } }, srv: false }); assert.equal(db.n, 4)
  s = await openStore(db); const r = await s.load(); assert.deepEqual(r.apts, apts); assert.equal(r.learned.k.ar, 'x'); assert.equal(r.srv, false)
  assert.equal(raw.prepare('SELECT done FROM apartments WHERE id=?').get('a').done, 1)
})
test('300 apartments: opening stays fast; a failed save is retried next time', async () => {
  const raw = new DatabaseSync(':memory:'), db = wrap(raw), s = await openStore(db), apts = {}
  for (let i = 0; i < 300; i++) apts['x' + i] = apt('x' + i, { tasks: Array.from({ length: 20 }, (_, j) => ({ id: 't' + j, ar: 'مهمة ' + j, src: 'työ', done: false })) })
  await s.save({ apts }); const t = performance.now(), n = Object.keys((await (await openStore(db)).load()).apts).length
  assert.equal(n, 300); assert.ok(performance.now() - t < 500)
  const good = db.executeSet; db.executeSet = async () => { throw Error('disk') }; apts.x0.address = 'Uusi 2'; await assert.rejects(s.save({ apts }))
  db.executeSet = good; await s.save({ apts }); assert.equal((await (await openStore(db)).load()).apts.x0.address, 'Uusi 2')
})
