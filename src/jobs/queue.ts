import type { VoiceStudioAdapter, Update } from '../contracts/engine'
import { pressureNotice } from './scheduler'
import { lockResource, isLeased, tabOwner } from '../projects/ownership'
import { studioDB, save } from '../projects/store'
import { renderProject, type RenderHooks } from './graph'
import { uid, validateProject, type Project, type Bounce } from '../timeline/model'
export type JobStatus = 'queued' | 'running' | 'paused' | 'failed' | 'cancelled' | 'done'
export type Job = {
  id: string
  project: Project
  state: JobStatus
  priority: number
  created: number
  marks: string[]
  progress?: Update
  error?: string
  owner?: string
  otherTab?: boolean
  result?: Bounce
}
type Hook = {
  engine: () => VoiceStudioAdapter
  approve: RenderHooks['approve']
  notify: (jobs: Job[]) => void
  complete: (job: Job) => void
  warn: (msg: string) => void
}
const byQueue = (a: Job, b: Job) => b.priority - a.priority || a.created - b.created
export class Queue {
  private jobs: Job[] = []
  private current?: { job: Job; controller: AbortController }
  private hold = false
  private closed = false
  private loading = true
  private lastPaint = 0
  constructor(private hooks: Hook) {}
  private emit() {
    if (!this.closed)
      this.hooks.notify(
        this.jobs
          .slice()
          .sort((a, b) => b.created - a.created)
          .map((j) => ({ ...j })),
      )
  }
  private async persist(j: Job) {
    const d = await studioDB()
    if (j.otherTab) return
    const tx = d.transaction(['leases', 'jobs'], 'readwrite')
    const live = await tx.objectStore('leases').get('job/' + j.id)
    if (live && live.owner !== tabOwner() && live.expires > Date.now()) throw Error('JOB OWNED')
    await tx.objectStore('jobs').put({ ...j, progress: undefined, otherTab: undefined }, j.id)
    await tx.done
  }
  async restore() {
    const d = await studioDB()
    this.jobs = await d.getAll('jobs')
    for (const j of this.jobs) {
      if (j.state === 'running' && (await isLeased('job/' + j.id, tabOwner()))) {
        j.otherTab = true
        continue
      }
      if (j.state === 'running' || j.state === 'queued') {
        j.state = 'paused'
        await this.persist(j)
      }
    }
    this.loading = false
    this.emit()
  }
  async add(project: Project, priority = 1) {
    if (this.loading) throw Error('QUEUE LOADING')
    const j: Job = {
      id: uid(),
      project: structuredClone(validateProject(project)),
      state: 'queued',
      priority,
      created: Date.now(),
      marks: [],
    }
    await this.persist(j)
    this.jobs.push(j)
    this.emit()
    this.pump()
    return j.id
  }
  async act(id: string, action: 'cancel' | 'pause' | 'resume' | 'first' | 'remove') {
    const j = this.jobs.find((j) => j.id === id)
    if (!j) return
    if (j.otherTab || (await isLeased('job/' + j.id, tabOwner()))) {
      this.hooks.warn('JOB OWNED')
      return
    }
    if (action === 'remove') {
      if (j.state === 'running' || this.current?.job === j) return
      await (await studioDB()).delete('jobs', j.id)
      this.jobs = this.jobs.filter((x) => x !== j)
      this.emit()
      return
    }
    if (action === 'first') j.priority = Math.max(1, ...this.jobs.map((x) => x.priority)) + 1
    if (action === 'pause' || action === 'cancel') {
      j.state = action === 'pause' ? 'paused' : 'cancelled'
      if (this.current?.job === j) this.current.controller.abort()
    }
    if (action === 'resume' && j.state !== 'running' && j.state !== 'done') {
      j.state = 'queued'
      j.error = undefined
      j.progress = undefined
    }
    await this.persist(j)
    this.emit()
    this.pump()
  }
  isSuspended() {
    return this.hold
  }
  suspend(flag: boolean) {
    this.hold = flag
    this.emit()
    if (!flag) this.pump()
  }
  dispose() {
    this.closed = true
    this.current?.controller.abort()
  }
  private pump() {
    if (this.current || this.hold || this.closed || this.loading) return
    const j = this.jobs.filter((v) => v.state === 'queued').sort(byQueue)[0]
    if (!j) return
    const controller = new AbortController()
    this.current = { job: j, controller }
    j.state = 'running'
    this.emit()
    void this.acquireAndRun(j, controller)
      .catch((err) => {
        j.state = 'paused'
        j.error = String(err)
        const pressure = pressureNotice(err)
        if (pressure) this.hold = true
        this.hooks.warn(pressure ?? String(err))
      })
      .finally(() => {
        this.current = undefined
        this.emit()
        this.pump()
      })
  }
  private async acquireAndRun(j: Job, controller: AbortController) {
    const release = await lockResource('job/' + j.id)
    if (!release) {
      j.otherTab = true
      throw Error('JOB OWNED')
    }
    try {
      if (controller.signal.aborted) return
      const saved: Job = await (await studioDB()).get('jobs', j.id)
      if (!saved || saved.state === 'done' || saved.state === 'cancelled') {
        if (saved) Object.assign(j, saved)
        else j.state = 'cancelled'
        return
      }
      j.owner = tabOwner()
      await this.execute(j, controller)
    } finally {
      await release()
    }
  }
  private async execute(j: Job, controller: AbortController) {
    try {
      await this.persist(j)
      const result = await renderProject(this.hooks.engine(), j.project, {
        signal: controller.signal,
        approve: this.hooks.approve,
        checkpoint: async (id) => {
          if (!j.marks.includes(id)) j.marks.push(id)
          await this.persist(j)
        },
        onProgress: (p) => {
          j.progress = p
          if (
            performance.now() - this.lastPaint > 55 ||
            p.percent === 100 ||
            p.phase === 'backend'
          ) {
            this.lastPaint = performance.now()
            this.emit()
          }
        },
      })
      controller.signal.throwIfAborted()
      j.result = result
      j.state = 'done'
      await save({ project: j.project, bounce: result }, '渲染完成', false)
      this.hooks.complete(j)
    } catch (e) {
      if (controller.signal.aborted) {
        if (j.state === 'running') j.state = 'paused'
      } else if ((e as Error).name === 'AbortError') j.state = 'cancelled'
      else {
        j.error = String(e).slice(0, 500)
        const pressure = pressureNotice(e)
        j.state =
          pressure || /WORKER (LOST|TIMEOUT)|WORKER_MESSAGE/i.test(j.error) ? 'paused' : 'failed'
        if (pressure) this.hold = true
        this.hooks.warn(pressure ?? j.error)
      }
    }
    await this.persist(j)
  }
}
