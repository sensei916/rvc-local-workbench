import {
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react'
import { createRoot } from 'react-dom/client'
import {
  AudioLines,
  AudioWaveform,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Download,
  FolderOpen,
  HardDrive,
  Headphones,
  History,
  Languages,
  LibraryBig,
  ListMusic,
  Mic,
  Mic2,
  Moon,
  Pause,
  Play,
  Plus,
  RefreshCcw,
  Save,
  Settings2,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Sun,
  UsersRound,
  Volume2,
  VolumeX,
  X,
  Upload,
  ArrowUpRight,
  CheckCircle2,
} from 'lucide-react'
import { adapter } from '../adapters'
import { canLegacyInstall, legacyInstallOffer } from '../engine/assets/legacy-install'
import { isPaimon } from '../engine/assets/paimon'
import { English, useT, clock, fmt } from '../i18n'
import { Power, GlassStyles } from '../components/glass'
import { GlassLens } from '../components/liquid-glass/glass-lens'
import { sample } from '../components/studio/samples'
import { changeAppearance } from '../components/studio/motion'
import type { Task, Voice, Update, DownloadConsent, Entry } from '../contracts/engine'
import type { Summary } from '../engine/analysis/contour'
import {
  addSource,
  tick,
  allClips,
  newProject,
  change,
  restored,
  revision,
  sourceOf,
  lengthSeconds,
  type Project,
  type Session,
  type Source,
} from '../timeline/model'
import { claimSession, depart, tabOwner } from '../projects/ownership'
import { migrateProjects } from '../projects/migrate'
import { getProjects, lastSession, save, readHistory } from '../projects/store'
import { importWave, putAudio, analyzeSource, importZip } from '../workers/studio'
import { pinRevisions } from '../jobs/graph'
import { mixBudget } from '../projects/budget'
import { pressureNotice } from '../jobs/scheduler'
import { Queue, type Job } from '../jobs/queue'
import { explain, pref, keep, sources } from './local'
import {
  Icon,
  Dialog,
  DialogStatus,
  labels,
  Mark,
  secondsText,
  nameOf,
  sortedVoices,
  sr,
  download,
  shortName,
  Toggle,
  type Edit,
  type Page,
} from './ui'
import { usePlayback } from './transport'
import { AudioClock, LiveMeter, Seek, Elapsed } from './ClockView'
import { Quick, Speech, Recorder } from './Create'
import { Timeline } from './Timeline'
import { Compare } from './Compare'
import { Inspector } from './Inspector'
import { Models, Shelf, ModelDetail, type Run } from './Models'
import { Delivery, Transfer, Projects, Jobs } from './Delivery'
import { Preview } from './Preview'
import '../font.css'
import './studio.css'
import './aurora.css'
import './finish.css'
import { discardTake, recoverTake, type Recording } from '../projects/takes'
import { recovery, Recovery, type Notice, type Remedy } from './Recovery'
import { registerPwa, type OfflineState } from './pwa'
type Modal =
  | 'record'
  | 'voices'
  | 'detail'
  | 'delivery'
  | 'tools'
  | 'preview'
  | 'jobs'
  | 'settings'
  | 'history'
  | 'help'
  | 'name'
const tabs = [
  ['quick', AudioLines],
  ['studio', SlidersHorizontal],
  ['duet', UsersRound],
  ['speech', Mic2],
  ['models', LibraryBig],
  ['projects', FolderOpen],
] as const
function locationPage(): Page {
  const u = new URL(location.href)
  for (const key of [u.searchParams.get('view'), u.hash.slice(1)]) {
    if (key && Object.hasOwn(labels, key)) return key as Page
  }
  return 'quick'
}
function Root() {
  const [en, language] = useState(pref('language', 'zh') === 'en')
  useLayoutEffect(() => {
    document.documentElement.lang = en ? 'en' : 'zh-CN'
    keep('language', en ? 'en' : 'zh')
  }, [en])
  return (
    <English.Provider value={en}>
      <App lang={() => changeAppearance(() => language(!en))} />
    </English.Provider>
  )
}
function App({ lang }: { lang: () => void }) {
  const t = useT(),
    en = useContext(English)
  const [dark, night] = useState(pref('theme', 'light') === 'dark'),
    [offline, localOnly] = useState(pref('offline', 'true') !== 'false')
  const [origins, known] = useState(sources)
  const [reduced, reduce] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [takeVersion, refreshTakes] = useState(0)
  const [page, setPage] = useState<Page>(locationPage),
    [modal, panel] = useState<Modal>(),
    [pwa, pwaState] = useState<OfflineState>('loading'),
    [checks, retryCache] = useState(0),
    [online, connectivity] = useState(navigator.onLine)
  const [busy, taskName] = useState(''),
    [progress, update] = useState<Update>(),
    [note, say] = useState<Notice>(),
    [drag, over] = useState(false)
  const [status, state] = useState<'ready' | 'saving' | 'saved' | 'failed'>('ready')
  const [session, setSession] = useState<Session>(() => ({ project: newProject() }))
  const [recent, recents] = useState<Session[]>([]),
    [history, legacy] = useState<Entry[]>([]),
    [ready, initialized] = useState(false)
  const [selection, select] = useState<string[]>([]),
    [active, activate] = useState('')
  const [cache, analysis] = useState<Record<string, Summary>>({}),
    [voices, library] = useState<Voice[]>([]),
    [favorites, star] = useState<string[]>([])
  const [installing, setInstalling] = useState('')
  const installingRef = useRef('')
  const [model, inspect] = useState<Voice>(),
    [target, targetId] = useState(''),
    [preferred, prefer] = useState(pref('voice', ''))
  const [jobs, showJobs] = useState<Job[]>([]),
    [chosen, monitor] = useState<Source>(),
    [naming, rename] = useState('')
  const [consent, request] = useState<{ plan: DownloadConsent; settle: (ok: boolean) => void }>()
  const [gpu, gpuOk] = useState(false)
  const activeJob = jobs.find((j) => j.state === 'running')
  const blocked = !!busy || !!activeJob || !ready
  const e = useMemo(
      () => adapter(offline ? [] : origins.length ? origins : undefined),
      [offline, origins],
    ),
    caps = useMemo(() => e.getCapabilities(), [e])
  const ref = useRef(session),
    engine = useRef(e),
    historyRef = useRef<{ back: Session[]; forward: Session[]; group?: string; at: number }>({
      back: [],
      forward: [],
      at: 0,
    })
  const q = useRef<Queue | undefined>(undefined),
    controller = useRef<AbortController | undefined>(undefined),
    timer = useRef(0),
    toast = useRef(0)
  const localFile = useRef<HTMLInputElement>(null),
    zip = useRef<HTMLInputElement>(null),
    batch = useRef<HTMLInputElement>(null),
    home = useRef<HTMLDivElement>(null)
  const inputMode = useRef<'new' | 'track' | 'backing'>('new')
  const languageRef = useRef(t)
  const autoPending = useRef<Session | undefined>(undefined)
  engine.current = e
  languageRef.current = t
  const p = session.project
  const currentKey = useMemo(() => revision(p), [p])
  const b = session.bounce?.projectKey === currentKey ? session.bounce : undefined
  const selected = allClips(p).find((c) => c.id === selection[0])
  const first = selected ?? allClips(p)[0]
  const source = first ? sourceOf(p, first) : undefined
  const summary = source ? cache[source.id] : undefined
  const sorted = useMemo(() => sortedVoices(voices, favorites), [voices, favorites])
  const voice = voices.find((v) => v.id === (first ? first.voice : preferred))
  const pro = page === 'studio' || page === 'duet'
  const audio = chosen ?? b?.master ?? source
  const draft = pro && !b && !chosen && !!source
  const total = draft ? lengthSeconds(p) : audio ? audio.length / audio.rate : 0
  const toggle = () =>
    player.toggle(
      audio,
      false,
      player.current(),
      draft ? p : undefined,
      pro && p.loop ? p.region : undefined,
    )
  const openMic = () => {
    player.stop(true)
    panel('record')
  }
  const sayFor = useCallback((text: string, error = false) => {
    window.clearTimeout(toast.current)
    say({ text, error })
    if (!error) toast.current = window.setTimeout(() => say(undefined), 4500)
  }, [])
  const issue = useCallback((err: unknown) => {
    if ((err as Error)?.name === 'AbortError') return
    clearTimeout(toast.current)
    say(recovery(err, explain(err, languageRef.current), installingRef.current))
  }, [])
  const player = usePlayback(issue)
  const analyze = useCallback(
    (id: string, data: Summary) =>
      analysis((old) => ({ ...Object.fromEntries(Object.entries(old).slice(-11)), [id]: data })),
    [],
  )
  const refresh = useCallback(async () => {
    const api = engine.current
    const [vs, cs] = await Promise.all([api.listModels(), api.getCollections()])
    if (api !== engine.current) return
    library(vs)
    star(cs.find((x) => x.name === '♥')?.ids ?? [])
  }, [])
  const refreshProjects = useCallback(async () => {
    recents(await getProjects())
  }, [])
  function assign(next: Session) {
    ref.current = next
    setSession(next)
  }
  const persist = useCallback(async (s: Session, mark?: string) => {
    if (!s.project.sources.length && !s.project.tracks.length) return
    try {
      await save(
        s,
        mark,
        true,
        ref.current.project.id === s.project.id ? historyRef.current : undefined,
        tabOwner(),
      )
      if (ref.current === s) state('saved')
      if (autoPending.current === s) autoPending.current = undefined
      await refreshProjects()
    } catch (err) {
      state('failed')
      issue(err)
      throw err
    }
  }, [])
  const autosave = useCallback((s: Session) => {
    autoPending.current = s
    state('saving')
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      void persist(s).catch(() => {})
    }, 260)
  }, [])
  function flush() {
    if (!autoPending.current) return Promise.resolve()
    clearTimeout(timer.current)
    return persist(autoPending.current)
  }
  const approve = useCallback(
    (plan: DownloadConsent, signal?: AbortSignal) =>
      new Promise<boolean>((resolve) => {
        if (signal?.aborted) {
          resolve(false)
          return
        }
        const abort = () => settle(false)
        const settle = (ok: boolean) => {
          signal?.removeEventListener('abort', abort)
          request(undefined)
          resolve(ok)
        }
        signal?.addEventListener('abort', abort, { once: true })
        request({ plan, settle })
      }),
    [],
  )
  const switches = useRef<Promise<void>>(Promise.resolve())
  const openSession = (requested: Session, go: Page = 'studio', persistNow = true) => {
    const enter = async () => {
      await flush()
      const next = await claimSession(requested)
      if (requested !== next) {
        sayFor(
          languageRef.current(
            '其他标签页正在编辑，已打开独立副本',
            'Open in another tab. Working in a separate copy.',
          ),
        )
      }
      const memory = await readHistory(next.project.id)
      player.stop(true)
      monitor(undefined)
      panel(undefined)
      historyRef.current = { ...memory, at: 0 }
      clearTimeout(timer.current)
      autoPending.current = undefined
      assign(next)
      const first = allClips(next.project)[0]
      select(first ? [first.id] : [])
      activate(next.project.tracks[0]?.id ?? '')
      state(next.project.sources.length ? 'saved' : 'ready')
      if ((persistNow || requested !== next) && next.project.sources.length) autosave(next)
      setPage(go)
    }
    const pending = switches.current.then(enter)
    switches.current = pending.catch(issue)
    return pending
  }
  const load = (s: Session) => {
    const latest = recent.find((x) => x.project.id === s.project.id)
    if (latest && latest.project.updated > s.project.updated && s.bounce) {
      openSession({ ...s, project: restored(s.project) })
      return
    }
    openSession(s)
  }
  const fresh = () => openSession({ project: newProject() }, 'quick', false)
  const checkpoint = async () => {
    await persist(ref.current, t('手动保存', 'Saved version'))
    sayFor(t('恢复点已保存', 'Checkpoint saved'))
  }
  const edit: Edit = (fn, group) => {
    try {
      const old = ref.current,
        changed = change(old.project, fn)
      const memory = historyRef.current,
        now = performance.now()
      if (!group || memory.group !== group || now - memory.at > 650)
        memory.back = [...memory.back.slice(-79), old]
      memory.at = now
      memory.group = group
      memory.forward = []
      const next = {
        project: changed,
        bounce: old.bounce?.projectKey === revision(changed) ? old.bounce : undefined,
      }
      const different = revision(old.project) !== revision(changed)
      if ((old.bounce && !next.bounce) || (draft && different)) {
        player.stop()
        monitor(undefined)
      }
      assign(next)
      autosave(next)
      if (
        pro &&
        player.playing &&
        audio &&
        !different &&
        (old.project.loop !== changed.loop ||
          JSON.stringify(changed.region) !== JSON.stringify(old.project.region))
      )
        void player.toggle(
          audio,
          true,
          player.current(),
          draft ? changed : undefined,
          changed.loop ? changed.region : undefined,
          true,
        )
    } catch (err) {
      issue(err)
    }
  }
  function navigateHistory(back: boolean) {
    const { back: prev, forward } = historyRef.current
    const s = (back ? prev : forward).pop()
    if (!s) return
    ;(back ? forward : prev).push(ref.current)
    const next = {
      ...s,
      project: { ...s.project, updated: Math.max(ref.current.project.updated + 1, Date.now()) },
    }
    historyRef.current.group = undefined
    player.stop(true)
    monitor(undefined)
    assign(next)
    autosave(next)
    const keys = allClips(next.project)
    if (!keys.some((k) => selection.includes(k.id))) {
      select(keys[0] ? [keys[0].id] : [])
      activate(next.project.tracks[0]?.id ?? '')
    }
  }
  const run: Run = async (fn, label = t('本机处理中', 'Processing locally')) => {
    if (controller.current) return
    const ac = new AbortController()
    controller.current = ac
    taskName(label)
    update(undefined)
    say(undefined)
    try {
      await fn({
        signal: ac.signal,
        onProgress: (x) => {
          if (!ac.signal.aborted) update(x)
        },
      })
    } catch (e) {
      issue(e)
    } finally {
      if (ac === controller.current) {
        controller.current = undefined
        taskName('')
        update(undefined)
      }
    }
  }
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    keep('theme', dark ? 'dark' : 'light')
    document.title =
      (p.title ? p.title + ' · ' : '') +
      t('Vela Studio 3.0 · 极光计划 · 预览候选', 'Vela Studio 3.0 · Aurora Preview')
    document
      .querySelector('meta[name=theme-color]')
      ?.setAttribute('content', dark ? '#0c1923' : '#f2f7fa')
  }, [dark, p.title, en])
  useEffect(() => registerPwa(pwaState, checks > 0), [checks])
  useEffect(() => {
    const show = () => connectivity(navigator.onLine)
    window.addEventListener('online', show)
    window.addEventListener('offline', show)
    return () => {
      window.removeEventListener('online', show)
      window.removeEventListener('offline', show)
    }
  }, [])
  useEffect(() => {
    void refresh().catch(issue)
    void e.probeGPU?.().then(gpuOk)
  }, [e])
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)'),
      listener = () => reduce(media.matches)
    media.addEventListener('change', listener)
    const queue = new Queue({
      engine: () => engine.current,
      approve,
      notify: showJobs,
      warn: (err) => issue(err),
      complete: (job) => {
        const old = ref.current
        void refresh()
        void refreshProjects()
        if (
          job.result &&
          job.project.id === old.project.id &&
          revision(old.project) === job.result.projectKey
        ) {
          const next = { project: old.project, bounce: job.result }
          assign(next)
          monitor(job.result.master)
          autosave(next)
          sayFor(languageRef.current('生成完成，可试听与导出', 'Ready to play and export'))
        }
      },
    })
    q.current = queue
    void (async () => {
      try {
        await queue.restore()
        const migration = await migrateProjects().catch((err) => ({
          copied: 0,
          issues: [String(err)],
        }))
        if (migration.issues.length) issue(Error('V2 MIGRATION · ' + migration.issues[0]))
        else if (migration.copied)
          sayFor(
            languageRef.current(
              '已为 2.0 工程建立独立副本',
              'Separate copies created for 2.0 projects',
            ),
          )
        await refreshProjects()
        const last = await lastSession()
        if (last) await openSession(last, locationPage(), false)
        else await claimSession(ref.current)
      } catch (err) {
        issue(err)
      } finally {
        initialized(true)
      }
    })()
    const exit = () => {
      void flush().then(depart).catch(issue)
    }
    const resume = (e: PageTransitionEvent) => {
      if (e.persisted) void openSession(ref.current, locationPage(), false)
    }
    const background = () => {
      if (document.hidden) void flush().catch(() => {})
    }
    window.addEventListener('pagehide', exit)
    window.addEventListener('pageshow', resume)
    document.addEventListener('visibilitychange', background)
    return () => {
      queue.dispose()
      controller.current?.abort()
      media.removeEventListener('change', listener)
      window.removeEventListener('pagehide', exit)
      window.removeEventListener('pageshow', resume)
      document.removeEventListener('visibilitychange', background)
      clearTimeout(timer.current)
      clearTimeout(toast.current)
    }
  }, [])
  useEffect(() => {
    if (!source || summary) return
    const ac = new AbortController()
    analyzeSource(source, { signal: ac.signal })
      .then((x) => analyze(source.id, x))
      .catch(issue)
    return () => ac.abort()
  }, [source?.id])
  useEffect(() => {
    home.current?.scrollTo({ top: 0 })
    window.scrollTo({ top: 0 })
  }, [page])
  const go = (to: Page) => {
    if (to === 'quick') {
      const lane =
        ref.current.project.tracks.find((l) => l.role === 'lead' && l.clips.length) ??
        ref.current.project.tracks.find((l) => l.clips.length)
      if (lane) {
        select([lane.clips[0].id])
        activate(lane.id)
      }
    }
    if (pro !== ['duet', 'studio'].includes(to)) {
      player.stop(true)
      monitor(undefined)
    }
    panel(undefined)
    setPage(to)
  }
  useEffect(() => {
    const u = new URL(location.href)
    if (u.searchParams.has('view') || Object.hasOwn(labels, u.hash.slice(1))) {
      if (u.searchParams.has('view')) u.searchParams.set('view', page)
      if (Object.hasOwn(labels, u.hash.slice(1))) u.hash = page
      if (u.href !== location.href) window.history.replaceState(window.history.state, '', u)
    }
    const navigate = () => go(locationPage())
    window.addEventListener('hashchange', navigate)
    window.addEventListener('popstate', navigate)
    return () => {
      window.removeEventListener('hashchange', navigate)
      window.removeEventListener('popstate', navigate)
    }
  }, [page])
  const changeSource = (s: Source, start = false) => {
    monitor(s)
    if (player.playing || start)
      void player.toggle(
        s,
        true,
        player.current(),
        undefined,
        pro && p.loop ? p.region : undefined,
        player.playing,
      )
    else if (player.current() >= s.length / s.rate) player.seek(0)
  }
  const listen = (s: Source) => changeSource(s, true)
  const configure = (off: boolean, urls?: string[]) => {
    if (activeJob) {
      sayFor(t('请先暂停任务，再更换模型来源。', 'Pause the current job before changing sources.'))
      return
    }
    keep('offline', String(off))
    localOnly(off)
    if (urls) {
      known(urls)
      keep('licensed-origins', JSON.stringify(urls))
    }
  }
  const favorite = async (id: string) => {
    const next = favorites.includes(id) ? favorites.filter((v) => v !== id) : [id, ...favorites]
    try {
      await e.setCollection('♥', next)
      star(next)
    } catch (err) {
      issue(err)
    }
  }
  const pick = (id: string) => {
    keep('voice', id)
    prefer(id)
    if (first) {
      const ids = selection.length ? selection : [first.id]
      edit((p) =>
        allClips(p).forEach((c) => {
          if (ids.includes(c.id)) {
            c.voice = id
            // Voice changes invalidate the old revision, not the user's tuning.
            delete c.binding
          }
        }),
      )
    }
    if (modal === 'detail' || modal === 'voices') panel(undefined)
  }
  const modelReturn = useRef<Page>('quick')
  const openModels = (id = '') => {
    if (page !== 'models') modelReturn.current = page
    targetId(id)
    go('models')
  }
  const chooseVoice = () => panel('voices')
  const selectFile = (mode: 'new' | 'track' | 'backing') => {
    inputMode.current = mode
    localFile.current?.click()
  }
  const importNext = async (
    audio: AudioBuffer | Source,
    name: string,
    kind: Source['kind'],
    opts: Task,
    mode: 'new' | 'track' | 'backing' = 'new',
  ) => {
    const file = 'kind' in audio ? audio : await putAudio(audio, name, kind, opts)
    const report = await analyzeSource(file, opts)
    opts.signal?.throwIfAborted()
    analyze(file.id, report)
    const existing = ref.current.project
    const append = mode !== 'new' && !!existing.sources.length
    const defaultVoice = preferred
      ? sorted.find((v) => v.id === preferred && v.status?.ready)
      : undefined
    const role =
      mode === 'backing' ? 'backing' : kind === 'tts' ? 'narration' : append ? 'instrument' : 'lead'
    const create = (q: Project) => {
      const incompatible = report.kind === 'mixed' && defaultVoice?.group === 'Aurora'
      const inserted = addSource(
        q,
        file,
        role,
        append || incompatible ? '' : (defaultVoice?.id ?? ''),
      )
      inserted.mode = report.kind === 'mixed' && !append ? 'song' : 'voice'
      return inserted
    }
    if (append) {
      let id = ''
      edit((q) => {
        id = create(q).id
      })
      select([id])
      activate(ref.current.project.tracks.at(-1)!.id)
      monitor(undefined)
      go(mode === 'backing' && page === 'quick' ? 'quick' : page === 'duet' ? 'duet' : 'studio')
    } else {
      const q = newProject()
      create(q)
      await openSession(
        { project: q },
        pro || page === 'speech' ? (page === 'duet' ? 'duet' : 'studio') : 'quick',
      )
    }
    await persist(ref.current, t('导入音频', 'Imported audio'))
    const estimate = mixBudget(ref.current.project, voices)
    if (estimate && estimate.bytes >= 256 * 2 ** 20)
      sayFor(
        t('长工程请先备份，建议使用普通浏览窗口。预计分轨及母带约需 ', 'Back up long projects in a regular window. Stems and buses need about ') +
          Math.ceil(estimate.bytes / 2 ** 20) + ' MiB',
      )
  }
  const attachTake = (d: Recording, append = false) =>
    run(
      async (task) => {
        const name = t('本机录音', 'Take') + ' ' + new Date(d.start).toLocaleTimeString()
        const file = await recoverTake(d.key, name, task.signal)
        task.signal?.throwIfAborted()
        await importNext(file, name, 'recording', task, append ? 'track' : 'new')
        await discardTake(d.key)
        refreshTakes((x) => x + 1)
      },
      t('正在整理本机录音', 'Saving recording'),
    )
  const handleFiles = (files: File[], mode: 'new' | 'track' | 'backing') =>
    run(
      async (task) => {
        player.stop(true)
        for (const [i, file] of files.entries()) {
          task.signal?.throwIfAborted()
          const audio =
            (await importWave(file, file.name, task)) ?? (await e.decodeAudio(file, task.signal))
          await importNext(audio, file.name, 'input', task, i ? 'track' : mode)
        }
      },
      t('正在分析本机音频', 'Analyzing input'),
    )
  async function enqueue(project: Project, priority = 2) {
    if (!project.tracks.some((t) => t.clips.length)) {
      selectFile('new')
      return
    }
    if (!q.current) return
    try {
      player.stop(true)
      panel(undefined)
      await flush()
      const pinned = await pinRevisions(e, project)
      if (pinned !== project && ref.current.project === project) {
        const locked = { project: pinned }
        assign(locked)
        await persist(locked)
      }
      await q.current.add(pinned, priority)
    } catch (e) {
      issue(e)
    }
  }
  function render() {
    if (blocked) return
    const current = ref.current.project
    if (mixBudget(current, voices)?.exceeds) {
      issue(Error('MIX FRAME LIMIT'))
      return
    }
    if (
      allClips(current).some((c) => c.voice && !voices.find((v) => v.id === c.voice)?.status?.ready)
    ) {
      sayFor(
        t(
          '先在模型库补齐已获权的文件，工程会保留。',
          'Complete the licensed model set in Models. Your edits are saved.',
        ),
        true,
      )
      openModels()
      return
    }
    void enqueue(current)
  }
  const processBatch = (files: File[]) =>
    run(
      async (task) => {
        const queued = q.current
        if (!queued) return
        const failures: string[] = []
        const held = queued.isSuspended()
        let pauseOnPressure = false
        queued.suspend(true)
        try {
          for (const f of files) {
            task.signal?.throwIfAborted()
            try {
              const input =
                (await importWave(f, f.name, task)) ??
                (await putAudio(await e.decodeAudio(f, task.signal), f.name, 'input', task))
              const info = await analyzeSource(input, task)
              const project = newProject()
              project.master = structuredClone(p.master)
              const c = addSource(project, input, 'lead', first?.voice ?? '')
              c.scene = first?.scene ?? 'natural'
              c.controls = structuredClone(first?.controls ?? {})
              c.mode = first?.mode ?? (info.report.isSong ? 'song' : 'voice')
              const pinned = await pinRevisions(e, project)
              await save({ project: pinned }, undefined, false)
              await queued.add(pinned, 1)
            } catch (err) {
              if (task.signal?.aborted) throw err
              const pressure = pressureNotice(err)
              if (pressure) {
                pauseOnPressure = true
                throw Error(pressure)
              }
              failures.push(f.name)
            }
          }
        } finally {
          queued.suspend(held || pauseOnPressure)
          await refreshProjects()
        }
        if (failures.length)
          sayFor(
            t(
              '以下文件无法导入，其他任务继续。',
              'Import failed for these inputs. Other jobs will continue.',
            ) +
              ' ' +
              failures.join(', '),
            true,
          )
      },
      t('正在创建批量任务', 'Preparing batch'),
    )
  useEffect(() => {
    const keyboard = (ev: KeyboardEvent) => {
      if (
        ev.isComposing ||
        ev.keyCode === 229 ||
        ev.defaultPrevented ||
        modal ||
        consent ||
        /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test((ev.target as HTMLElement)?.tagName)
      )
        return
      if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'z') {
        ev.preventDefault()
        navigateHistory(!ev.shiftKey)
      }
      if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 's') {
        ev.preventDefault()
        void checkpoint()
      }
      if (ev.code === 'Space' && audio) {
        ev.preventDefault()
        void toggle()
      }
    }
    const drag = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes('Files')) return
      e.preventDefault()
      if (!blocked && !modal) over(true)
    }
    const leave = (e: DragEvent) => {
      if (!e.relatedTarget) over(false)
    }
    const drop = (ev: DragEvent) => {
      ev.preventDefault()
      over(false)
      if (blocked || modal || !ev.dataTransfer) return
      const files = Array.from(ev.dataTransfer.files)
      if (!files.length) return
      if (files[0].name.endsWith('.vela.zip')) loadZip(files[0])
      else if (files.some((f) => /\.(zip|onnx|pth|bin)$/i.test(f.name))) openModels()
      else void handleFiles(files, pro ? 'track' : 'new')
    }
    window.addEventListener('keydown', keyboard)
    window.addEventListener('dragover', drag)
    window.addEventListener('dragleave', leave)
    window.addEventListener('drop', drop)
    return () => {
      window.removeEventListener('keydown', keyboard)
      window.removeEventListener('dragover', drag)
      window.removeEventListener('dragleave', leave)
      window.removeEventListener('drop', drop)
    }
  })
  function loadZip(f: File) {
    void run(
      async (task) => {
        await flush()
        const next = await importZip(f, task)
        await openSession(next)
        analyzeInitial(next)
        await refreshProjects()
      },
      t('检查工程与样本摘要', 'Checking project integrity'),
    )
  }
  function analyzeInitial(s: Session) {
    const x = s.project.sources[0]
    if (x && !cache[x.id])
      void analyzeSource(x)
        .then((a) => analyze(x.id, a))
        .catch(issue)
  }
  const install = (v: Voice) => {
    if (blocked || !e.installVoice) return
    const from = page === 'models' ? modelReturn.current : page
    installingRef.current = v.id
    setInstalling(v.id)
    void run(
      async (task) => {
        try {
          if ((canLegacyInstall(v) || isPaimon(v)) && !v.status?.installed && !v.status?.downloadable) {
            const info = await e.getCacheStatus()
            const offer = legacyInstallOffer(v, info.items)
            if (!(await approve(offer.plan, task.signal)))
              throw new DOMException('Cancelled', 'AbortError')
            task.signal?.throwIfAborted()
            await e.authorizeSources!(offer.permits)
            if (offer.cachedKeys.length) await e.confirmCachedRights!(offer.cachedKeys)
            // The installation itself is limited to the confirmed original
            // publisher mirrors, exact digests and selected model resources.
            configure(false, [...new Set([...offer.sources, ...origins])])
            const installer = adapter(offer.sources)
            await installer.installVoice!(v, async (actual, signal) => {
              signal?.throwIfAborted()
              if (!actual.keys.every(key => offer.dryKeys.includes(key)) ||
                  !actual.sources?.every(source => offer.sources.includes(source)))
                throw Error('UNAPPROVED SOURCE')
              // No second confirmation for the same confirmed plan. If the
              // publisher disclosed a larger complete size, ask before GET.
              if (offer.plan.completeSize && actual.bytes > offer.plan.bytes)
                return approve(actual, signal)
              return true
            }, task)
          } else {
            await e.installVoice!(v, approve, task)
          }
          task.signal?.throwIfAborted()
          pick(v.id)
          go(from)
          sayFor(
            t('已安装并通过本机试算，已选中 ', 'Installed and tested. Selected ') + nameOf(v, en),
          )
        } finally {
          await refresh()
          if (modal === 'detail') inspect((await e.listModels()).find((x) => x.id === v.id))
        }
      },
      t('正在安装 ', 'Installing ') + nameOf(v, en),
    ).finally(() => {
      installingRef.current = ''
      setInstalling('')
    })
  }
  const base = {
    install,
    voices: sorted,
    selected: first?.voice ?? preferred,
    pick,
    inspect: (v: Voice) => {
      inspect(v)
      panel('detail')
    },
    favorites,
    favorite,
  }
  const shelf = (
    <Shelf
      {...base}
      open={() => openModels()}
      drawers={
        pro
          ? [
              <>
                <div className="row">
                  <h3>
                    {t('工程素材', 'Project media')} · {p.sources.length}
                  </h3>
                  <Icon title={t('添加音轨', 'Add audio')} onClick={() => selectFile('track')}>
                    <Plus />
                  </Icon>
                </div>
                <button className="mini" onClick={() => selectFile('backing')}>
                  {t('添加独立伴奏', 'Add backing')}
                </button>
                <div className="shelf-list">
                  {p.sources.map((s) => (
                    <div className="media-item" key={s.id}>
                      <b>{shortName(s.name)}</b>
                      <small>
                        {sr(s.rate)} · {secondsText(s.length / s.rate)} · {s.channels} ch
                      </small>
                      <div className="row">
                        <button className="mini" onClick={() => listen(s)}>
                          {t('监听', 'Listen')}
                        </button>
                        <button
                          className="mini"
                          data-testid="reuse"
                          disabled={p.tracks.length >= 128}
                          onClick={() => {
                            let id = ''
                            edit((q) => {
                              id = addSource(q, s, 'instrument', '', tick(player.current())).id
                            })
                            if (id) {
                              select([id])
                              activate(ref.current.project.tracks.at(-1)!.id)
                              panel(undefined)
                            }
                          }}
                        >
                          <Plus />
                          {t('插至播放头', 'Insert')}
                        </button>
                      </div>
                    </div>
                  ))}
                  {!p.sources.length && (
                    <button className="soft" onClick={() => selectFile('track')}>
                      {t('导入音频', 'Import audio')}
                    </button>
                  )}
                </div>
              </>,
              <>
                <div className="row">
                  <h3>{t('最近工程', 'Recent')}</h3>
                  <Icon title={t('新建工程', 'New project')} onClick={fresh}>
                    <Plus />
                  </Icon>
                </div>
                <div className="shelf-list">
                  {recent.slice(0, 30).map((s) => (
                    <button key={s.project.id} className="media-item" onClick={() => load(s)}>
                      <b>{shortName(s.project.title)}</b>
                      <small>
                        {s.project.tracks.length} {t('轨', 'tracks')} ·{' '}
                        {secondsText(lengthSeconds(s.project))}
                      </small>
                    </button>
                  ))}
                  {!recent.length && (
                    <small>
                      {t('导入音频后会保存到本机。', 'Import audio to start a local project.')}
                    </small>
                  )}
                </div>
                <button className="shelf-link" onClick={() => go('projects')}>
                  {t('打开工程库', 'All projects')}
                  <ChevronRight />
                </button>
              </>,
            ]
          : undefined
      }
    />
  )
  const inspector = (
    <Inspector
      p={p}
      edit={edit}
      sel={selection}
      select={select}
      active={active}
      activate={activate}
      voices={sorted}
      open={() => openModels()}
      summary={summary}
      bounce={b}
      notice={sayFor}
    />
  )
  const close = () => panel(undefined)
  const title = p.title || t('未命名工程', 'Untitled project')
  const effects =
    !blocked &&
    !reduced &&
    caps.webgl &&
    ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) > 2
  const statusLabel = {
    ready: t('本地处理', 'Local processing'),
    saving: t('保存中', 'Saving'),
    saved: t('已自动保存', 'Autosaved'),
    failed: t('未保存', 'Save failed'),
  }[status]
  const jobControl = (
    <button
      className="jobs-btn"
      aria-label={t('任务队列', 'Jobs')}
      title={t('任务队列', 'Jobs')}
      onClick={() => panel('jobs')}
      data-testid="jobs"
    >
      <ListMusic />
      <span>
        {activeJob ? Math.floor(activeJob.progress?.percent ?? 0) + '%' : t('任务', 'Jobs')}
      </span>
      {jobs.some((j) => j.state === 'paused' || j.state === 'failed') && <i />}
    </button>
  )
  const controls = (
    <>
      <Transfer
        update={progress ?? activeJob?.progress}
        label={busy || t('准备工程', 'Preparing session')}
      />
      <div className="row">
        {activeJob && !busy && (
          <button
            className="mini"
            data-testid="pause-job"
            onClick={() => q.current?.act(activeJob.id, 'pause')}
          >
            {t('暂停', 'Pause')}
          </button>
        )}
        <button
          className="mini"
          data-testid="cancel"
          onClick={() =>
            busy ? controller.current?.abort() : activeJob && q.current?.act(activeJob.id, 'cancel')
          }
        >
          {installing ? t('暂停安装', 'Pause install') : t('取消', 'Cancel')}
        </button>
      </div>
    </>
  )
  function repair(action: Remedy) {
    if (blocked) return
    const selected = note?.model ? voices.find((v) => v.id === note.model) : undefined
    say(undefined)
    close()
    switch (action) {
      case 'retry':
        if (selected) install(selected)
        else openModels()
        break
      case 'listen':
        if (audio) void toggle()
        else go('quick')
        break
      case 'mic':
        openMic()
        break
      case 'file':
        selectFile('new')
        break
      case 'space':
        openModels()
        requestAnimationFrame(() =>
          document.querySelector('.storage')?.scrollIntoView({ block: 'center' }),
        )
        break
      case 'models':
        openModels(selected?.id)
        break
      case 'restore':
        zip.current?.click()
        break
      case 'backup':
        void openSession({ ...session, project: restored(p) })
        break
      case 'projects':
      case 'speech':
      case 'studio':
        go(action)
        break
      case 'queue':
        panel('jobs')
        break
      case 'export':
        if (b) panel('delivery')
        else go('studio')
        break
      case 'settings':
        panel('settings')
        break
    }
  }
  const live =
    !consent &&
    modal &&
    (modal !== 'jobs' || busy || !activeJob) &&
    ((blocked && ready) || note?.error) ? (
      <div className="dialog-status">
        {blocked
          ? controls
          : note && <Recovery note={note} repair={repair} dismiss={() => say(undefined)} inside />}
      </div>
    ) : null
  return (
    <DialogStatus.Provider value={live}>
      <AudioClock.Provider value={player.feed}>
        <Power.Provider value={effects}>
          <GlassStyles />
          <div
            className={
              'resonance aurora ' +
              (blocked ? 'working ' : '') +
              (pro ? 'is-pro ' : '') +
              (dark ? 'is-dark' : '')
            }
            data-page={page}
            data-inferring={blocked}
            data-optics={effects ? 'active' : 'still'}
            data-empty={audio ? undefined : ''}
          >
            <div className="v-bg" aria-hidden>
              <i />
              <i />
              <i />
            </div>
            <header className="top">
              <button className="brand" onClick={() => go('quick')} aria-label="Vela Studio">
                <Mark />
                <b>
                  Vela<span> Studio</span>
                </b>
                <sup>{t('3.0 预览', '3.0 Preview')}</sup>
              </button>
              <nav aria-label={t('创作页面', 'Workspace pages')} role="tablist" data-glass-host="">
                {effects && <GlassLens value={page} orientation="horizontal" />}
                {tabs.map(([key, Glyph], i) => (
                  <button
                    data-page-link={key}
                    id={'nav-' + key}
                    role="tab"
                    aria-controls="workspace"
                    aria-selected={page === key}
                    tabIndex={page === key ? 0 : -1}
                    onKeyDown={(ev) => {
                      if (ev.nativeEvent.isComposing || ev.ctrlKey || ev.metaKey || ev.altKey)
                        return
                      const j =
                        ev.key === 'Home'
                          ? 0
                          : ev.key === 'End'
                            ? tabs.length - 1
                            : ev.key === 'ArrowRight'
                              ? (i + 1) % tabs.length
                              : ev.key === 'ArrowLeft'
                                ? (i + tabs.length - 1) % tabs.length
                                : -1
                      if (j < 0) return
                      ev.preventDefault()
                      const next = tabs[j][0]
                      go(next)
                      document.getElementById('nav-' + next)?.focus({ preventScroll: true })
                    }}
                    key={key}
                    aria-current={page === key ? 'page' : undefined}
                    onClick={() => go(key)}
                  >
                    {page === key && (
                      <span className="tab-crystal" data-glass-highlight="" aria-hidden />
                    )}
                    <Glyph />
                    <span className="tab-name">{labels[key][+en]}</span>
                  </button>
                ))}
              </nav>
              <div className="top-actions">
                {!audio && jobControl}
                <button
                  className="local-badge"
                  title={t('本机资源设置', 'Local settings')}
                  onClick={() => panel('settings')}
                >
                  <i />
                  {!online
                    ? t('已离线', 'Offline')
                    : offline
                      ? t('仅本机', 'Local only')
                      : t('授权源', 'Approved')}
                </button>
                <Icon
                  title={t('切换深浅色', 'Toggle theme')}
                  data-testid="theme"
                  onClick={() => changeAppearance(() => night(!dark))}
                >
                  {dark ? <Sun /> : <Moon />}
                </Icon>
                <Icon
                  title={t('设置', 'Settings')}
                  data-testid="settings"
                  onClick={() => panel('settings')}
                >
                  <Settings2 />
                </Icon>
              </div>
            </header>
            <input
              type="file"
              className="hidden-file"
              data-testid="audio-files"
              multiple
              ref={localFile}
              accept="audio/*,.wav,.flac,.m4a,.mp3,.ogg,.opus,.aac,.webm"
              onChange={(ev) => {
                const files = Array.from(ev.target.files ?? [])
                ev.target.value = ''
                if (files.length) void handleFiles(files, inputMode.current)
              }}
            />
            <input
              type="file"
              className="hidden-file"
              ref={zip}
              data-testid="zip-file"
              accept=".zip"
              onChange={(ev) => {
                const f = ev.target.files?.[0]
                ev.target.value = ''
                if (f) loadZip(f)
              }}
            />
            <input
              type="file"
              multiple
              ref={batch}
              data-testid="batch-files"
              className="hidden-file"
              accept="audio/*"
              onChange={(ev) => {
                const files = Array.from(ev.target.files ?? [])
                ev.target.value = ''
                if (files.length) void processBatch(files)
              }}
            />
            <main
              id="workspace"
              role="tabpanel"
              aria-labelledby={'nav-' + page}
              ref={home}
              className={'surface ' + page}
              key={page}
            >
              {page === 'quick' && (
                <Quick
                  session={{ project: p, bounce: b }}
                  summary={summary}
                  selected={first}
                  voice={voice}
                  roster={sorted}
                  timbres={sorted.filter((v) => v.group === 'Aurora')}
                  chooseTimbre={(v) => (v.status?.verified ? pick(v.id) : install(v))}
                  items={recent}
                  edit={edit}
                  open={load}
                  go={go}
                  record={openMic}
                  choose={chooseVoice}
                  importAudio={() => selectFile('new')}
                  addBacking={() => selectFile('backing')}
                  canUndo={!!historyRef.current.back.length}
                  undo={() => navigateHistory(true)}
                  example={() =>
                    run(
                      async (task) => {
                        await importNext(
                          await sample(e, 1, task),
                          t('合成元音练习', 'Synthetic vowel study'),
                          'signal',
                          task,
                        )
                      },
                      t('生成本地合成信号', 'Synthesizing local vowels'),
                    )
                  }
                  render={render}
                  busy={blocked}
                  preview={() => panel('preview')}
                  deliver={() => panel('delivery')}
                  seek={player.seek}
                  demo={source?.kind === 'signal'}
                  playing={player.playing}
                  play={() => {
                    if (!player.playing && source) monitor(source)
                    void player.toggle(source)
                  }}
                />
              )}
              {pro && (
                <>
                  <div className="project-strip">
                    <div className="row project-title">
                      <button
                        className="title-btn"
                        onClick={() => {
                          rename(p.title)
                          panel('name')
                        }}
                      >
                        <span>{title}</span>
                        <ChevronDown />
                      </button>
                      <span className="saved">
                        <i />
                        {statusLabel}
                      </span>
                    </div>
                    <div className="row toolbar-right">
                      <button className="text-btn hide-small" onClick={() => selectFile('backing')}>
                        <Plus />
                        {t('加伴奏', 'Backing')}
                      </button>
                      <Icon title={t('录音', 'Record')} onClick={openMic} disabled={blocked}>
                        <Mic />
                      </Icon>
                      <Icon
                        title={t('保存恢复点', 'Checkpoint')}
                        disabled={!p.tracks.length}
                        onClick={() => run(checkpoint)}
                      >
                        <Save />
                      </Icon>
                      <button
                        className="soft hide-small"
                        onClick={() => panel('preview')}
                        disabled={blocked || !first}
                      >
                        <Headphones />
                        {t('试听', 'Preview')}
                      </button>
                      <button
                        className="primary"
                        data-testid="render"
                        onClick={render}
                        disabled={blocked || !first}
                      >
                        <AudioLines />
                        {allClips(p).some((c) => c.voice)
                          ? t('开始生成', 'Render')
                          : t('混音', 'Mix')}
                      </button>
                      <button
                        className="soft export-top"
                        title={t('导出', 'Export')}
                        onClick={() => panel('delivery')}
                        disabled={!p.tracks.length}
                      >
                        <Download />
                        <span>{t('导出', 'Export')}</span>
                      </button>
                    </div>
                  </div>
                  <div className="pro-grid">
                    <div className="desktop-shelf">{shelf}</div>
                    <div className="center-panel">
                      <Timeline
                        p={p}
                        edit={edit}
                        sel={selection}
                        select={select}
                        active={active}
                        activate={activate}
                        voices={voices}
                        cursor={player.current}
                        seek={player.seek}
                        cache={cache}
                        store={analyze}
                        add={() => selectFile('track')}
                        choose={chooseVoice}
                        undo={() => navigateHistory(true)}
                        redo={() => navigateHistory(false)}
                        canUndo={!!historyRef.current.back.length}
                        canRedo={!!historyRef.current.forward.length}
                        duet={page === 'duet'}
                        issue={issue}
                        inspector={() => panel('tools')}
                        library={chooseVoice}
                      />
                      <section className="panel bus-row">
                        <div className="bus-icon">
                          <ActivityIcon />
                        </div>
                        <div>
                          <b>
                            {b
                              ? t('母带已就绪', 'Master ready')
                              : first
                                ? t('音频检查', 'Audio check')
                                : t('添加音频开始编辑', 'Add audio to edit')}
                          </b>
                          <small>
                            {b
                              ? sr(b.master.rate) +
                                ' · ' +
                                b.meter.lufs.toFixed(1) +
                                ' LUFS · ' +
                                b.meter.truePeak.toFixed(1) +
                                ' dBTP'
                              : summary && source
                                ? sr(source.rate) +
                                  ' · ' +
                                  summary.report.lufs.toFixed(1) +
                                  ' LUFS · ' +
                                  (summary.pitch.median
                                    ? summary.pitch.median + ' Hz'
                                    : t('无稳定基频', 'No stable F0'))
                                : t('在本机保留原音与编辑记录', 'Originals and edits stay local')}
                          </small>
                        </div>
                        <span className="flex-fill" />
                        <Compare
                          key={p.id}
                          session={{ project: p, bounce: b }}
                          source={source}
                          current={audio}
                          play={listen}
                          playing={player.playing}
                          stop={() => player.stop()}
                          restore={(s) => void openSession({ ...s, project: restored(s.project) })}
                          issue={issue}
                        />
                        {b ? (
                          <button
                            className="soft"
                            data-testid="open-delivery"
                            onClick={() => panel('delivery')}
                          >
                            {t('交付中心', 'Delivery')}
                            <ChevronRight />
                          </button>
                        ) : (
                          <button
                            className="mini"
                            onClick={() => panel('preview')}
                            disabled={!first || blocked}
                          >
                            <Headphones />
                            {t('对比试听', 'Compare')}
                          </button>
                        )}
                      </section>
                    </div>
                    <div className="desktop-inspector">{inspector}</div>
                  </div>
                </>
              )}
              {!pro && page !== 'quick' && (
                <div className="section-header">
                  <h1>{labels[page][+en]}</h1>
                  <button
                    className="text-btn"
                    onClick={() => go(p.tracks.length ? 'studio' : 'quick')}
                  >
                    <ChevronLeft />
                    {t('回到创作', 'Back to session')}
                  </button>
                </div>
              )}
              {page === 'speech' && (
                <Speech
                  e={e}
                  run={run}
                  busy={blocked}
                  record={openMic}
                  accept={(a, n, k, o) =>
                    importNext(a, n, k, o, p.sources.length ? 'track' : 'new')
                  }
                />
              )}
              {page === 'models' && (
                <Models
                  {...base}
                  engine={e}
                  run={run}
                  offline={offline}
                  configure={configure}
                  refresh={refresh}
                  target={target}
                  targetId={targetId}
                  busy={blocked}
                  notice={sayFor}
                  resume={() => go(modelReturn.current)}
                  onDone={(id) => {
                    if (id && (!first?.voice || target === first.voice)) pick(id)
                    targetId('')
                  }}
                />
              )}
              {page === 'projects' && (
                <Projects
                  onTake={(d) => void attachTake(d)}
                  takeVersion={takeVersion}
                  session={session}
                  items={recent}
                  fresh={fresh}
                  open={load}
                  restore={(s) => openSession({ ...s, project: restored(s.project) })}
                  run={run}
                  importFile={() => zip.current?.click()}
                  refresh={refreshProjects}
                  jobs={jobs}
                  q={q.current}
                  savePoint={checkpoint}
                  batch={() => batch.current?.click()}
                />
              )}
            </main>
            <footer hidden={!audio} className="transport-v2">
              <div className="now">
                <LiveMeter playing={player.playing} />
                <div>
                  {b ? (
                    <select
                      aria-label={t('监听轨道', 'Monitor')}
                      value={audio?.id}
                      onChange={(e) => {
                        const x = [
                          b.master,
                          ...(chosen ? [chosen] : []),
                          ...p.sources,
                          ...b.stems,
                          ...b.raw.flatMap((s) => (s.backing ? [s.vocal, s.backing] : [s.vocal])),
                        ].find((s) => s.id === e.target.value)
                        if (x) changeSource(x)
                      }}
                    >
                      <option value={b.master.id}>{t('混音母带', 'Master mix')}</option>
                      {chosen && chosen.name.startsWith('[') && chosen.id !== b.master.id && (
                        <option value={chosen.id}>{chosen.name}</option>
                      )}
                      {p.sources.map((s, i) => (
                        <option key={i} value={s.id}>
                          {t('原声', 'Source')} · {s.name}
                        </option>
                      ))}
                      {b.raw.map((r, i) => (
                        <optgroup label={r.voice.slice(0, 15)} key={i}>
                          <option value={r.vocal.id}>{r.vocal.name}</option>
                          {r.backing && <option value={r.backing.id}>{r.backing.name}</option>}
                        </optgroup>
                      ))}
                      {b.stems.map((s, i) => (
                        <option key={'s' + i} value={s.id}>
                          {t('分轨', 'Stem')} {i + 1} · {s.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <b>
                      {audio
                        ? draft
                          ? t('原声编排监听', 'Original arrangement')
                          : shortName(audio.name)
                        : t('未载入音频', 'No audio loaded')}
                    </b>
                  )}
                  <small>
                    {draft
                      ? t('含效果 · 未换声', 'FX · No conversion')
                      : audio
                        ? (audio.name.startsWith('[')
                            ? audio.name.slice(0, 3)
                            : b
                              ? 'Vela Studio'
                              : t('原音监听', 'Source')) +
                          ' · ' +
                          sr(audio.rate)
                        : t('本机工作台', 'Local workspace')}
                  </small>
                </div>
              </div>
              <div className="player">
                <Icon
                  title={t('回到开头', 'Rewind')}
                  disabled={!audio}
                  onClick={() => player.seek(0)}
                >
                  <SkipBack />
                </Icon>
                <Icon
                  title={player.playing ? t('暂停', 'Pause') : t('播放', 'Play')}
                  data-testid="play"
                  disabled={!audio}
                  kind="play-main"
                  onClick={toggle}
                >
                  {player.waiting ? (
                    <RefreshCcw className="spin" />
                  ) : player.playing ? (
                    <Pause />
                  ) : (
                    <Play />
                  )}
                </Icon>
                <Icon
                  title={t('前进 5 秒', 'Forward 5s')}
                  disabled={!audio}
                  onClick={() => audio && player.seek(Math.min(total, player.current() + 5))}
                >
                  <SkipForward />
                </Icon>
                <Elapsed />
                <Seek total={audio ? total : 0} seek={player.seek} />
                <small>{audio ? clock(total) : '00:00'}</small>
              </div>
              <div className="volume">
                <Icon
                  title={t('静音或恢复', 'Mute or unmute')}
                  onClick={() => player.level(player.volume ? 0 : 0.82)}
                >
                  {player.volume ? <Volume2 /> : <VolumeX />}
                </Icon>
                <input
                  aria-label={t('监听音量', 'Monitor volume')}
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={player.volume}
                  onChange={(ev) => player.level(+ev.target.value)}
                  style={{ '--pct': 100 * player.volume + '%' } as CSSProperties}
                />
                {audio && jobControl}
              </div>
            </footer>
            {drag && (
              <div className="drop-cover">
                <Upload />
                {t('松开以导入本机音频', 'Release to import audio')}
              </div>
            )}
            {note &&
              !modal &&
              !consent &&
              (note.error ? (
                !blocked && <Recovery note={note} repair={repair} dismiss={() => say(undefined)} />
              ) : (
                <button className="toast" onClick={() => say(undefined)} role="status">
                  <CheckCircle2 />
                  <span>{note.text}</span>
                  <X />
                </button>
              ))}
            {blocked && ready && !modal && !consent && <div className="task-float">{controls}</div>}
            {modal === 'record' && (
              <Recorder
                e={e}
                close={close}
                issue={issue}
                finish={(draft) => void attachTake(draft, pro)}
                saved={() => {
                  refreshTakes((x) => x + 1)
                  sayFor(t('录音草稿已存入项目库', 'Recording draft saved to Projects'))
                }}
              />
            )}
            {modal === 'voices' && (
              <Dialog title={t('为片段选择声线', 'Choose a voice')} close={close}>
                {shelf}
              </Dialog>
            )}
            {modal === 'tools' && (
              <Dialog title={t('调音与混音', 'Inspector')} close={close}>
                {inspector}
              </Dialog>
            )}
            {modal === 'detail' && model && (
              <Dialog title={t('声线详情', 'Voice details')} close={close}>
                <ModelDetail
                  v={model}
                  install={install}
                  apply={() => {
                    pick(model.id)
                    go(page === 'models' ? modelReturn.current : page)
                  }}
                  e={e}
                  run={run}
                  importFiles={() => openModels(model.id)}
                  favorites={favorites}
                  favorite={favorite}
                  confirm={() => {
                    if (
                      window.confirm(
                        t(
                          '确认对所选模型、检索文件、声音和训练来源拥有本地使用权？',
                          'Confirm private rights to these models, voices and training sources?',
                        ),
                      )
                    )
                      void run(async () => {
                        await e.confirmCachedRights?.([
                          model.id + '.onnx',
                          model.id + '/retrieval.bin',
                        ])
                        await refresh()
                        close()
                      })
                  }}
                  remove={(v) => {
                    if (
                      window.confirm(
                        t('已备份原件并确认移除？', 'Backed up this voice and ready to remove it?'),
                      )
                    )
                      void run(async () => {
                        await e.removeResource?.(v.id + '.onnx')
                        await refresh()
                        close()
                      })
                  }}
                />
              </Dialog>
            )}
            {modal === 'preview' && first && (
              <Preview
                p={p}
                c={first}
                e={e}
                voices={sorted}
                summary={summary}
                close={close}
                run={run}
                approve={approve}
                play={(audio) => player.playAudio(audio, 'preview')}
                stop={() => player.stop(true)}
                playing={player.playing}
                busy={blocked}
                use={(id) => {
                  edit((p) => {
                    const c = allClips(p).find((c) => c.id === first.id)
                    if (c) {
                      c.voice = id
                      delete c.binding
                    }
                  })
                  void enqueue(ref.current.project)
                }}
              />
            )}
            {modal === 'delivery' && (
              <Delivery
                session={{ project: p, bounce: b }}
                e={e}
                run={run}
                busy={blocked}
                close={close}
                listen={listen}
                rerun={render}
              />
            )}
            {modal === 'jobs' && (
              <Dialog title={t('任务队列', 'Jobs')} close={close}>
                <Jobs jobs={jobs} q={q.current} run={run} open={load} />
              </Dialog>
            )}
            {modal === 'name' && (
              <Dialog title={t('工程选项', 'Project')} close={close}>
                <div className="detail-stack">
                  <input
                    aria-label={t('工程名', 'Project title')}
                    value={naming}
                    maxLength={88}
                    onChange={(ev) => rename(ev.target.value)}
                    onKeyDown={(ev) => {
                      if (ev.key === 'Enter') {
                        edit((q) => (q.title = naming.trim() || title))
                        close()
                      }
                    }}
                  />
                  <button
                    className="primary"
                    onClick={() => {
                      edit((q) => (q.title = naming.trim() || title))
                      close()
                    }}
                  >
                    {t('保存名称', 'Rename')}
                  </button>
                  <button
                    className="soft"
                    onClick={() => openSession({ ...session, project: restored(p) })}
                  >
                    {t('另存为副本', 'Save a copy')}
                  </button>
                  <button className="soft" onClick={fresh}>
                    {t('新建工程', 'New project')}
                  </button>
                </div>
              </Dialog>
            )}
            {modal === 'settings' && (
              <Dialog title={t('工作台设置', 'Studio settings')} close={close}>
                <div className="detail-stack">
                  <Toggle on={offline} set={configure}>
                    {t('仅用本机文件', 'Local files only')}
                  </Toggle>
                  <Toggle on={dark} set={(v) => night(v)}>
                    {t('深色外观', 'Dark mode')}
                  </Toggle>
                  <button className="soft" data-testid="lang" onClick={lang}>
                    <Languages />
                    {t('English interface', '简体中文')}
                  </button>
                  <div className="note">
                    {caps.backend} ·{' '}
                    {gpu
                      ? t(
                          '已检测 GPU 适配器，按模型试运行',
                          'GPU adapter present · per-model check',
                        )
                      : t('兼容后端', 'Compatibility backend')}
                    <br />
                    {caps.webgl ? 'WebGL2' : t('静态玻璃', 'Static glass')} ·{' '}
                    {effects ? t('动态折射', 'Live refraction') : t('轻量显示', 'Lightweight')}
                    <br />
                    <span data-testid="offline-state" role="status">
                      {t('离线应用', 'Offline app')} ·{' '}
                      {pwa === 'ready'
                        ? t('已缓存', 'Cached')
                        : pwa === 'waiting'
                          ? t(
                              '新版本待切换。保存工程并关闭此站的全部 3.0 标签后重开。',
                              'Update pending. Save your work and close all 3.0 tabs before reopening.',
                            )
                          : pwa === 'loading'
                            ? t('正在校验应用文件', 'Checking app files')
                            : pwa === 'unsupported'
                              ? t(
                                  '此环境不支持离线安装，请使用 HTTPS 或本地启动器。',
                                  'Offline install unavailable. Use HTTPS or the local launcher.',
                                )
                              : pwa === 'previous'
                                ? t(
                                    '未能完成更新，当前缓存仍在使用。检查网络或空间后再试。',
                                    'Update unavailable. The previous cache is still in use. Check the network or storage.',
                                  )
                                : t(
                                    '未能完整缓存。连接网络、检查本机空间后重试。',
                                    'Incomplete cache. Check the network and local storage, then retry.',
                                  )}
                    </span>
                  </div>
                  {pwa !== 'unsupported' && pwa !== 'waiting' && (
                    <button
                      className="soft"
                      data-testid="check-offline"
                      disabled={!online || pwa === 'loading'}
                      onClick={() => retryCache((x) => x + 1)}
                    >
                      <RefreshCcw />
                      {!online
                        ? t('联网后可重试', 'Reconnect to retry')
                        : pwa === 'ready'
                          ? t('检查应用更新', 'Check for updates')
                          : t('重试离线缓存', 'Retry offline setup')}
                    </button>
                  )}
                  <button className="soft" onClick={() => openModels()}>
                    <HardDrive />
                    {t('模型、授权和空间', 'Models, rights & storage')}
                  </button>
                  <button
                    className="soft"
                    onClick={() =>
                      run(async () => {
                        legacy(await e.getHistory())
                        panel('history')
                      })
                    }
                  >
                    <History />
                    {t('旧版生成历史', 'Legacy renders')}
                  </button>
                  <button className="soft" onClick={() => panel('help')}>
                    <CircleHelp />
                    {t('快速帮助', 'Quick help')}
                  </button>
                  <div className="row">
                    <a
                      href="?classic&rvc"
                      className="text-btn"
                      onClick={() => {
                        void flush()
                      }}
                    >
                      {t('经典工作台', 'Classic studio')}
                      <ArrowUpRight />
                    </a>
                    <a className="text-btn" href="./licenses/" target="_blank" rel="noreferrer">
                      {t('许可声明', 'Licenses')}
                      <ArrowUpRight />
                    </a>
                  </div>
                </div>
              </Dialog>
            )}
            {modal === 'history' && (
              <Dialog title={t('历史成品', 'Past renders')} close={close}>
                <div className="detail-stack">
                  {!history.length && (
                    <p>{t('此浏览器还没有旧版历史。', 'No previous renders here.')}</p>
                  )}
                  {history.map((h) => (
                    <div key={h.id} className="row wrap">
                      <b>
                        {h.mode} · {new Date(h.created).toLocaleDateString()}
                      </b>
                      <button
                        className="mini"
                        onClick={() => {
                          close()
                          void run(async (task) =>
                            importNext(
                              await e.decodeAudio(h.audio, task.signal),
                              h.mode + ' · ' + h.id.slice(0, 6),
                              'input',
                              task,
                            ),
                          )
                        }}
                      >
                        {t('打开为新工程', 'Open as new')}
                      </button>
                      <Icon
                        title={t('下载', 'Download')}
                        onClick={() => download(h.audio, 'Vela-' + h.id + '.wav')}
                      >
                        <Download />
                      </Icon>
                    </div>
                  ))}
                </div>
              </Dialog>
            )}
            {modal === 'help' && (
              <Dialog title={t('开始创作', 'Getting started')} close={close}>
                <div className="detail-stack">
                  <h3>{t('用自己的声音开始', 'Start with your voice')}</h3>
                  <p>
                    {t(
                      '导入获权音频或录音。在模型库一次选择自有 ONNX、检索文件和所需基础模型。选声线，点开始生成。混音歌曲另需获权的分离模型。',
                      'Import your audio or record it. Add a licensed voice, index and base networks in Models. Select a voice and Generate. Mixed songs need a separator.',
                    )}
                  </p>
                  <h3>{t('无需权重的创作', 'Without a model')}</h3>
                  <p>
                    {t(
                      '选原声轨即可剪辑、叠轨、调音量、加入效果、导出。合成元音用于检查流程，不代表模型音色。',
                      'Use an original track to edit, layer, mix and export. The vowel sample is synthesized for testing.',
                    )}
                  </p>
                  <p>
                    {t(
                      '空格播放，S 分割，Shift 多选，Ctrl/Cmd + D 复制，Ctrl/Cmd + Z 撤销，Ctrl/Cmd + S 保存恢复点。',
                      'Space to play, S to split, Shift for multiple clips, Ctrl/Cmd + D to duplicate, Z to undo, S with Ctrl/Cmd for a checkpoint.',
                    )}
                  </p>
                  <p>
                    {t(
                      '工程 ZIP 包含音频与可编辑设置，不带权重。切换设备时需自行导入同一模型修订。',
                      'Project ZIPs contain editable audio and settings. Import matching models separately on other devices.',
                    )}
                  </p>
                </div>
              </Dialog>
            )}
            {consent && (
              <Dialog
                title={t('确认下载资源', 'Approve download')}
                close={() => consent.settle(false)}
              >
                <div className="detail-stack">
                  {installing && (
                    <strong>
                      {nameOf(
                        voices.find((v) => v.id === installing)!,
                        en,
                      )}{' '}
                      ·{' '}
                      {installing.startsWith('aurora-')
                        ? t('原创合成音色，仅处理独立干声', 'Synthetic timbre for isolated vocals')
                        : t('本地授权 RVC', 'Licensed local RVC')}
                    </strong>
                  )}
                  <h3>
                    {consent.plan.keys.length} {t('项资源', 'resources')} ·{' '}
                    {consent.plan.completeSize ? '' : t('至少 ', 'at least ')}
                    {fmt(consent.plan.bytes)}
                  </h3>
                  <p>
                    {t('已缓存', 'Cached')} {fmt(consent.plan.cachedBytes ?? 0)} ·{' '}
                    {t(
                      '需要网络、电量与本机空间。确认后校验并继续。音频不上传。',
                      'Uses bandwidth, storage and power. Verification and rendering resume automatically. Audio stays local.',
                    )}
                  </p>
                  <p className="break">{consent.plan.sources?.join(' · ')}</p>
                  <p>{consent.plan.licenses?.join(' · ')}</p>
                  <small>{consent.plan.keys.join(' / ')}</small>
                  <div className="row">
                    <button className="soft" onClick={() => consent.settle(false)}>
                      {t('取消', 'Cancel')}
                    </button>
                    <button
                      className="primary"
                      data-testid="approve-download"
                      onClick={() => consent.settle(true)}
                    >
                      {t('确认下载并继续', 'Download & resume')}
                    </button>
                  </div>
                </div>
              </Dialog>
            )}
          </div>
        </Power.Provider>
      </AudioClock.Provider>
    </DialogStatus.Provider>
  )
}
function ActivityIcon() {
  return <AudioWaveform />
}
createRoot(document.getElementById('root')!).render(<Root />)
