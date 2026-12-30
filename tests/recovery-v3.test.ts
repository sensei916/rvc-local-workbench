import { test } from 'node:test'
import assert from 'node:assert/strict'
import 'fake-indexeddb/auto'
import {
  newProject,
  change,
  restored,
  addSource,
  split,
  tick,
  revision,
} from '../src/timeline/model'
import {
  archiveProject,
  archived,
  getProjects,
  lastSession,
  save,
  persistTrack,
  validateSession,
  studioDB,
} from '../src/projects/store'
import { monitorArrangement } from '../src/engine/mix/render'
import { events } from '../src/engine/runtime/worker'
const song = async (n = 2004) => {
  const p = newProject('audit')
  const s = await persistTrack(
    { rate: 40000, channels: [new Float32Array(n).fill(0.25)] },
    'constant',
  )
  const c = addSource(p, s)
  return { p, s, c }
}
test('AU-01 clock rollback cannot discard a new edit', async () => {
  const { p } = await song()
  p.updated = Date.now() + 8000
  await save({ project: p })
  const q = change(p, (a) => {
    a.title = 'important edit'
  })
  await save({ project: q })
  assert.equal((await lastSession())?.project.title, 'important edit')
  assert.ok(q.updated > p.updated)
})
test('AU-02 late render completion must not resurrect an archived project', async () => {
  const { p } = await song()
  await save({ project: p })
  await archiveProject(p.id)
  await save({ project: p }, 'finished', false)
  assert.equal(
    (await getProjects()).some((x) => x.project.id === p.id),
    false,
  )
  assert.equal(
    (await archived()).some((x) => x.project.id === p.id),
    true,
  )
})
test('AU-03 a single asset cannot refer to two incompatible sample clocks', async () => {
  const { p, s } = await song()
  assert.throws(
    () =>
      validateSession({
        project: p,
        bounce: {
          projectKey: revision(p),
          raw: [],
          stems: [],
          master: { ...s, rate: 48000 },
          seconds: s.length / s.rate,
          created: Date.now(),
          cached: 0,
          meter: { lufs: -16, clips: 0, truePeak: -3, peak: 0.4, spectrum: [] },
        },
      }),
    /ASSET|METADATA/,
  )
})
test('AU-04 end of a split 40k source is populated at 48k', async () => {
  const { p, c } = await song()
  p.master.rate = 48000
  split(p, c.id, tick(1002 / 40000))
  const out = await monitorArrangement(p, () => {})
  assert.equal(out.channels[0].length, 2405)
  assert.ok(Math.abs(out.channels[0].at(-1)!) > 0.02, 'missing last output sample')
})
test('AU-05 progress stays finite, monotone and bounded for invalid worker reports', () => {
  const log: number[] = []
  const send = events({ onProgress: (u) => log.push(u.percent) })
  send('features', 0.3)
  send('mix', 2)
  send('pitch', Number.NaN)
  send('done', 1)
  assert.ok(log.every((x, i) => Number.isFinite(x) && x <= 100 && x >= (log[i - 1] ?? 0)))
  assert.equal(log.at(-1), 100)
})
test('AU-06 copy label remains visible on long project titles', () => {
  const p = newProject('V'.repeat(99))
  const r = restored(p)
  assert.ok(r.title.endsWith('副本'))
  assert.equal(p.title.length, 99)
})
test('AU-07 broken resume pointer recovers the last valid named checkpoint', async () => {
  const { p } = await song()
  await save({ project: p }, 'clean')
  const db = await studioDB()
  await db.put('projects', { project: { ...p, tracks: null } }, p.id)
  assert.equal((await lastSession())?.project.title, p.title)
  await db.put('projects', { project: p }, p.id)
})
