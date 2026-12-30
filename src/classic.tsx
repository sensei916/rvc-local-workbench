import { useState, useRef, useContext, useEffect, useLayoutEffect, useMemo } from 'react'
import { createRoot } from 'react-dom/client'
import {
  AudioLines,
  AudioWaveform,
  Mic,
  FileAudio2,
  History,
  Sun,
  Moon,
  ChevronDown,
  Upload,
  SlidersHorizontal,
  WandSparkles,
  Pause,
  Square,
  Play,
  Music2,
  Keyboard,
  Download,
  X,
  Check,
  ShieldCheck,
  Settings2,
  ArrowLeftRight,
  Feather,
  MicVocal,
  ChevronRight,
  Wind,
} from 'lucide-react'
import type {
  Voice,
  Mode,
  Scene,
  Settings,
  Update,
  Task,
  Capture,
  Health,
  Segment,
  Render,
  Mix,
  Format,
  Entry,
  Range,
  DownloadConsent,
} from './contracts/engine'
import { engine, selectEngine } from './adapters'
import { English, useT, message, clock, fmt } from './i18n'
import {
  Layer,
  Power,
  Glass,
  GlassStyles,
  GlassActionButton,
  Tabs,
  Toggle,
  Capsule,
  Sheet,
  Slider,
} from './components/glass'
import { Library, Timbre } from './components/studio/Library'
import { sample } from './components/studio/samples'
import {
  Advanced,
  Collections,
  History as Recent,
  Models,
  save,
  type Run,
} from './components/studio/Tools'
import { Tuner } from './components/scrolltide/Tuner'
import {
  Signal,
  cut,
  useTransport,
  shareCard,
} from './components/scrolltide/Signal'
import { Swell } from './components/scrolltide/Swell'
import { presets } from './engine/analysis/doctor'
import './font.css'
import { changeAppearance, MotionValue, Presence } from './components/studio/motion'
import './studio.css'
import './studio-motion.css'

const saved = (key: string, def: string) => {
  try {
    return localStorage.getItem('vela.v2.' + key) ?? def
  } catch {
    return def
  }
}
function keep(k: string, v: string) {
  try {
    localStorage.setItem('vela.v2.' + k, v)
  } catch {}
}
// Verified browser runs bind to the existing catalog identity and revision.
const verifiedVoiceRevisions: Readonly<Record<string, string>> = {
  arona: 'bf9a5293f3178734e40c5f9a5d9c1933434f7f9aff353c63bb277288fdc56e0e',
  hoshino: 'c72753b89ad18035827f8fc236c82722d6a4578bb8ec80ac353dfaa941c8635c',
  mika: 'ed88a9717474c866b5f30edae491f33a913ad3443640d079cf55ceb8b41063e4',
  ako: 'a0fc370bb8b8dff4a719109d533c3175dcac5b421067c7b5bb527f449a180295',
}
const isVerifiedVoice = (voice: Voice | undefined) => !!voice &&
  Object.hasOwn(verifiedVoiceRevisions, voice.id) && verifiedVoiceRevisions[voice.id] === voice.hash
const query = new URLSearchParams(location.search)
const firstDemo =
  query.has('demo') || (!query.has('rvc') && saved('mode', 'rvc') === 'demo')
// Browser storage displays binary units elsewhere; download estimates use decimal MB/GB.
const transferSize = (bytes: number) => {
  if (bytes < 1000) return bytes + ' B'
  if (bytes < 1e6) return (bytes / 1e3).toFixed(1) + ' KB'
  if (bytes < 1e9) return (bytes / 1e6).toFixed(bytes < 100e6 ? 1 : 0) + ' MB'
  return (bytes / 1e9).toFixed(2) + ' GB'
}
const mirrors = (v: string) => (v === 'local' ? [] : v ? [v] : undefined)
selectEngine(firstDemo,saved('offline','true')==='true'?[]:undefined)
type Panel =
  'models' | 'collections' | 'history' | 'advanced' | 'export' | 'engine' | 'model-download'
function Root() {
  const [en, language] = useState(saved('language', 'zh') === 'en')
  useLayoutEffect(() => {
    document.documentElement.lang = en ? 'en' : 'zh-CN'
    document.title = en ? 'Vela · Voice studio' : 'Vela · 变声工作台'
    keep('language', en ? 'en' : 'zh')
  }, [en])
  return (
    <English.Provider value={en}>
      <Studio toggle={() => changeAppearance(() => language((was) => !was))} />
    </English.Provider>
  )
}
function Studio({ toggle }: { toggle: () => void }) {
  const en = useContext(English),
    t = useT(),
    p = useTransport(),
    test = useTransport()
  const [dark, theme] = useState(saved('theme', 'light') === 'dark'),
    [demo, demoMode] = useState(firstDemo),
    [mirror, source] = useState(saved('offline','true')==='true'?'local':''),
    [modelConsent, showConsent] = useState<DownloadConsent | null>(null),
    [modelIssue, reportModelIssue] = useState(''),
    [modelRetry, offerModelRetry] = useState<'convert' | 'full' | 'auto' | 'base'>(),
    [checkingModels, setCheckingModels] = useState(false),
    [voices, library] = useState<Voice[]>([]),
    [id, pick] = useState(saved('voice', 'arona')),
    [lists, collections] = useState<{ name: string; ids: string[] }[]>([])
  const [panel, show] = useState<Panel>(),
    [compare, group] = useState(false),
    [ids, roster] = useState<string[]>([]),
    [previewId, hearing] = useState('')
  const [busy, working] = useState(false),
    [progress, report] = useState<Update>(),
    [note, say] = useState(''),
    [drag, hover] = useState(false),
    [tab, selectTab] = useState<'file' | 'mic' | 'tts'>('file')
  const [mode, manual] = useState<Mode>('voice'),
    [scene, preset] = useState<Scene>('natural'),
    [over, set] = useState<Partial<Settings>>({}),
    [health, info] = useState<Health>(),
    [matched, match] = useState(0)
  const [input, put] = useState<AudioBuffer>(),
    [filename, title] = useState(''),
    [results, render] = useState<Render[]>([]),
    [index, number] = useState(0),
    [track, listen] = useState('source')
  const [range, start] = useState(0),
    [quick, clip] = useState(false),
    [mix, gain] = useState<Mix>({}),
    [dirty, mark] = useState(false),
    [cues, arrange] = useState<Segment[]>([]),
    [fade, fadeTo] = useState(60)
  const [example, exampleId] = useState(-1)
  const [speech, write] = useState(''),
    [lang, speak] = useState('cmn'),
    [tone, color] = useState('f3'),
    [speed, tempo] = useState(160),
    [style, express] = useState(50)
  const [mic, capture] = useState<Capture>(),
    [paused, pause] = useState(false),
    [level, meter] = useState([0, 0])
  const file = useRef<HTMLInputElement>(null),
    job = useRef<AbortController | null>(null),
    rec = useRef<Capture | undefined>(undefined),
    toast = useRef(0),
    touchedTabs = useRef(false),
    decideDownload = useRef<((accepted: boolean) => void) | null>(null)
  const [lightweight, reduce] = useState(
    () => matchMedia('(prefers-reduced-motion:reduce)').matches,
  )
  useEffect(() => {
    const m = matchMedia('(prefers-reduced-motion:reduce)'),
      update = () => reduce(m.matches)
    m.addEventListener('change', update)
    return () => m.removeEventListener('change', update)
  }, [])
  const [confirmedVideo,videoReady]=useState<string[]>([])
  useEffect(()=>{
    let live=true
    engine().inspectEncoders?.().then(s=>{
      if(live)videoReady((['webm','mp4'] as const).filter(k=>s[k]))
    }).catch(()=>{})
    return ()=>{live=false}
  },[])
  const v = voices.find((x) => x.id === id) ?? voices[0],
    out = results[index],
    caps = engine().getCapabilities(),
    fav = lists.find((l) => l.name === '♥')?.ids ?? []
  const settings: Settings = {
    ...presets[scene],
    pitch: 0,
    registerPitch: 0,
    ...over,
  }
  const name = (x: Voice) => (en ? x.en : x.zh)
  const duration = input?.duration ?? 0,
    locked = busy || !!mic
  const ref = useMemo(
    () =>
      out?.previewRangeSec && input
        ? cut(input, ...out.previewRangeSec)
        : input,
    [out, input],
  )
  const backing = useMemo(() => {
    if (!out?.stems.back.length) return
    const a = out.stems.back,
      b = new AudioBuffer({
        numberOfChannels: a.length,
        sampleRate: out.stems.rate,
        length: a[0].length,
      })
    a.forEach((x, i) => b.getChannelData(i).set(x))
    return b
  }, [out])
  const audio =
    track === 'source' ? ref : track === 'back' ? backing : out?.audio
  const refresh = async () => {
    const a = await engine().listModels()
    library(a)
    collections(await engine().getCollections())
    pick((old) => (a.some((x) => x.id === old) ? old : a[0].id))
  }
  function notify(s: string) {
    clearTimeout(toast.current)
    say(s)
    toast.current = window.setTimeout(() => say(''), 6500)
  }
  useEffect(() => {
    void refresh().catch((e) => notify(message(e, t)))
    return () => {
      rec.current?.cancel()
      job.current?.abort()
      clearTimeout(toast.current)
    }
  }, [])
  useLayoutEffect(() => {
    keep('theme', dark ? 'dark' : 'light')
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])
  useEffect(() => {
    keep('voice', id)
  }, [id])
  useEffect(() => {
    if (!test.playing) hearing('')
  }, [test.playing])
  const stop = () => {
    p.stop()
    test.stop()
    hearing('')
  }
  const reset = () => {
    stop()
    number(0)
    render([])
    listen('source')
    gain({})
    mark(false)
  }
  const run = async (fn: Parameters<Run>[0], retry?: 'convert' | 'full' | 'auto' | 'base') => {
    if (job.current) return
    const ac = new AbortController()
    job.current = ac
    working(true)
    say('')
    offerModelRetry(undefined)
    report(undefined)
    try {
      await fn({
        signal: ac.signal,
        onProgress: (update) => {
          if (!ac.signal.aborted) report(update)
        },
      })
      ac.signal.throwIfAborted()
    } catch (e) {
      const failure = String(e)
      if (ac.signal.aborted || /AbortError/.test(failure)) throw e
      const remote = /MODEL SOURCE |SOURCE (METADATA )?UNAVAILABLE|MODEL FETCH FAILED|HTTP \d{3}|(?:TIMEOUT|FETCH|INCOMPLETE) · /.test(failure)
      const approval = /LOCAL MODELS MISSING|MODEL DOWNLOAD NOT APPROVED|LICENSE PENDING|UNAPPROVED SOURCE|RIGHTS REQUIRED/.test(failure)
      if ((retry && (remote || approval)) || /MODEL SOURCE |LOCAL MODELS MISSING|SOURCE (METADATA )?UNAVAILABLE|MODEL DOWNLOAD NOT APPROVED|MODEL FETCH FAILED/.test(failure)) {
        const item = failure.match(/(?:models\/)?[a-z\d_./-]+\.(?:onnx|bin|json)\b/i)?.[0]?.slice(-110)
        const status = failure.match(/HTTP \d{3}|TIMEOUT|INCOMPLETE|FETCH/)?.[0]
        const detail = message(e, t)
        reportModelIssue([detail, status, item && !detail.includes(item) ? item : ''].filter(Boolean).join(' · '))
        if (remote) offerModelRetry(retry)
      } else notify(message(e, t))
      throw e
    } finally {
      job.current = null
      working(false)
      report(undefined)
    }
  }
  const approveFor = async (plan: Promise<DownloadConsent | null>, task: Task) => {
    setCheckingModels(true)
    let detail: DownloadConsent | null
    try { detail = await plan } finally { setCheckingModels(false) }
    task.signal?.throwIfAborted()
    if (!detail) return []
    await new Promise<void>((resolve, reject) => {
      const abort = () => finish(false)
      const finish = (accepted: boolean) => {
        task.signal?.removeEventListener('abort', abort)
        decideDownload.current = null
        showConsent(null)
        show(undefined)
        if (accepted && !task.signal?.aborted) resolve()
        else reject(task.signal?.reason || new DOMException('Cancelled', 'AbortError'))
      }
      decideDownload.current = finish
      task.signal?.addEventListener('abort', abort, { once: true })
      showConsent(detail)
      show('model-download')
    })
    return detail.keys
  }
  const act: Run = (fn) => run(fn).catch(() => {})
  const preloadBases = () => {
    if (job.current) return
    show(undefined)
    reportModelIssue('')
    void run(async (task) => {
      const e = engine()
      if (!e.inspectBaseAssets) throw Error('SOURCE UNAVAILABLE')
      const allowedModelDownloads = await approveFor(e.inspectBaseAssets(task), task)
      task.signal?.throwIfAborted()
      // The adapter rechecks access after confirmation, including local-only
      // policy. It never receives authority for a file omitted from the plan.
      await e.preloadBaseModels({ ...task, allowedModelDownloads })
      task.signal?.throwIfAborted()
      await refresh()
      show('models')
      notify(t('基础组件已保存在本机', 'Base components are on this device'))
    }, 'base').catch(() => {})
  }
  const choose = (x: Voice) => {
    reportModelIssue('')
    if (compare) {
      if (!ids.includes(x.id) && ids.length === 3)
        return notify(t('最多对比三个声线', 'Choose up to three voices'))
      roster(
        ids.includes(x.id) ? ids.filter((k) => k !== x.id) : [...ids, x.id],
      )
      reset()
      return
    }
    reset()
    pick(x.id)
    set({})
    match(0)
    if (mode !== 'chorus') arrange([{ id: x.id, start: 0 }])
  }
  const preview = (x: Voice) => {
    if (previewId === x.id) {
      test.stop()
      hearing('')
      return
    }
    stop()
    void act(async (task) => {
      const b = await engine().getPreviewAudio(x.id, task),
        a = await engine().decodeAudio(b, task.signal)
      hearing(x.id)
      test.play(a)
      if (demo)
        notify(
          t('演示提示音，不代表真实声线', 'Demo chime, not the actual voice'),
        )
    })
  }
  const setup = (d: boolean, m = mirror) => {
    stop()
    reset()
    selectEngine(d, mirrors(m))
    reportModelIssue('')
    source(m)
    keep('offline',String(m==='local'))
    demoMode(d)
    keep('mode', d ? 'demo' : 'rvc')
    set({})
    match(0)
  }
  const accept = async (
    b: AudioBuffer,
    n: string,
    task: Task,
    sampleIndex = -1,
  ) => {
    const h = await engine().inspectInput(b, task)
    task.signal?.throwIfAborted()
    reset()
    put(b)
    reportModelIssue('')
    title(n)
    exampleId(sampleIndex)
    info(h)
    manual(h.isSong ? 'song' : 'voice')
    arrange([{ id: v.id, start: 0 }])
    set({})
    match(0)
    start(h.bestStartSec)
    clip(false)
  }
  const load = (f: File) =>
    act(async (task) => {
      stop()
      selectTab('file')
      await accept(await engine().decodeAudio(f, task.signal), f.name, task)
    })
  useEffect(() => {
    const enter = (e: DragEvent) => {
      e.preventDefault()
      if (!locked && !panel) hover(true)
    }
    const leave = (e: DragEvent) => {
      if (!e.relatedTarget) hover(false)
    }
    const drop = (e: DragEvent) => {
      e.preventDefault()
      hover(false)
      const f = e.dataTransfer?.files[0]
      if (!locked && !panel && f) void load(f)
    }
    window.addEventListener('dragover', enter)
    window.addEventListener('dragleave', leave)
    window.addEventListener('drop', drop)
    return () => {
      window.removeEventListener('dragover', enter)
      window.removeEventListener('dragleave', leave)
      window.removeEventListener('drop', drop)
    }
  })
  async function record() {
    if (mic) {
      capture(undefined)
      rec.current = undefined
      await act(async (task) =>
        accept(await mic.stop(), t('麦克风录音', 'Mic take'), task),
      )
      return
    }
    stop()
    pause(false)
    meter([0, 0])
    await act(async (task) => {
      const device = await engine().recordMicrophone({
        ...task,
        onLevel: (v, time) => meter([v, time]),
      })
      rec.current = device
      capture(device)
    })
  }
  const adjust = (o: Partial<Settings>) => {
    set((old) => ({ ...old, ...o }))
    if (o.pitch !== undefined) match(0)
  }
  const auto = () =>
    input &&
    run(async (task) => {
      const e = engine()
      reportModelIssue('')
      const allowedModelDownloads = demo ? undefined :
        await approveFor(e.inspectAnalysisAssets(mode, task), task)
      const r = await e.computeAutoParameters(input, v.id, {
        ...task,
        scene,
        mode,
        allowedModelDownloads,
      })
      set(r.controls)
      match(r.source)
      notify(
        r.reliable
          ? t('已按输入音域匹配音高', 'Pitch matched to the source')
          : t(
              '有效基频较少，已保留原调',
              'Too little pitch data. Kept original key.',
            ),
      )
    }, 'auto').catch(() => {})
  const chooseTrack = (key: string, i = index) => {
    const b =
      key === 'source' ? ref : key === 'back' ? backing : results[i]?.audio
    if (!b) return
    if (i !== index) {
      if (dirty)
        return notify(
          t('请先应用混音', 'Apply the mix before switching voices'),
        )
      gain({})
    }
    test.stop()
    listen(key)
    number(i)
    if (p.playing) p.play(b, p.time)
  }
  const go = async (full = false) => {
    if (!input) {
      file.current?.click()
      return
    }
    if (compare && ids.length < 2) {
      notify(t('请再选一个声线', 'Choose another voice'))
      return
    }
    stop()
    await run(async (task) => {
      reportModelIssue('')
      const a = duration > 10 ? Math.max(0, Math.min(range, duration - 10)) : 0
      const previewRangeSec: Range | undefined =
        !full && (quick || compare)
          ? [a, Math.min(a + 10, duration)]
          : undefined
      const req = {
        ...task,
        input,
        modelId: full && out ? out.modelIds[0] : v.id,
        previewRangeSec,
        scene,
        overrides: over,
        segments: cues,
        crossfadeMs: fade,
      }
      const e = engine()
      const audition = compare && !full
      const selectedMode = audition && mode === 'chorus' ? 'voice' : mode
      const allowedModelDownloads = demo ? undefined :
        await approveFor(e.inspectConversionAssets(req, selectedMode, audition ? ids : undefined), task)
      const approvedRequest = { ...req, allowedModelDownloads }
      const items =
        audition
          ? await e.auditionMultipleVoices({
              ...approvedRequest,
              modelIds: ids,
              mode: mode === 'song' ? 'song' : 'voice',
            })
          : [
              await (
                mode === 'song'
                  ? e.convertSong
                  : mode === 'chorus'
                    ? e.convertChorus
                    : e.convertVoice
              )(approvedRequest),
            ]
      task.signal?.throwIfAborted()
      render(items)
      number(0)
      listen('render')
      gain({})
      mark(false)
      if (items[0].historyError)
        notify(
          t(
            '已生成，但本地空间不足，历史未保存',
            'Ready. History could not be saved.',
          ),
        )
      void refresh()
    }, full ? 'full' : 'convert')
  }
  const close = () => {
    if (panel === 'model-download' && decideDownload.current) decideDownload.current(false)
    else if (!busy) show(undefined)
  }
  const panelTitle = {
    advanced: t('进阶调音', 'Advanced tuning'),
    collections: t('管理合集', 'Collections'),
    models: t('引擎与模型', 'Engine & models'),
    engine: t('选择引擎', 'Choose engine'),
    history: t('本地历史', 'Local history'),
    export: t('导出成品', 'Export audio'),
    'model-download': t('下载所需模型', 'Download required models'),
  }
  const restore = (e: Entry) => {
    setup(e.mode.startsWith('demo'))
    group(false)
    clip(false)
    pick(e.modelIds[0])
    set(e.params[e.modelIds[0]])
    const m = e.mode.replace('demo-', '') as Mode
    manual(m)
    arrange(
      e.segments.length && e.segments.every((x) => x.start < duration)
        ? e.segments
        : [{ id: e.modelIds[0], start: 0 }],
    )
    close()
    notify(
      t(
        '声线和参数已恢复，请检查当前输入',
        'Voice and settings restored. Check your input.',
      ),
    )
  }
  const take = (format: Format | 'mp4' | 'webm') =>
    out &&
    act(async (task) => {
      const label =
        (demo ? 'Demo · ' : '') +
        (voices.find((x) => x.id === out.modelIds[0])?.en ?? 'Vela')
      let blob: Blob
      if (format === 'mp4' || format === 'webm') {
        const { canvas, draw } = shareCard(out.audio, label)
        blob = await engine().exportVideo(canvas, out.audio, format, {
          ...task,
          draw,
        })
      } else blob = await engine().exportAudio(out.audio, format, task)
      save(blob, label + '.' + (format === 'wav16' ? 'wav' : format))
      show(undefined)
    })
  const taskBox = (
    <Presence on={busy && !modelConsent}>
    {busy && !modelConsent && (
    <section className="task motion-enter">
      <div role="status">
        <strong>
          {checkingModels
            ? t('检查本地缓存和模型来源…', 'Checking the local cache and model sources…')
            : progress
            ? en
              ? progress.humanMessageEn
              : progress.humanMessageZh
            : t('正在本地处理…', 'Working on device…')}
        </strong>{' '}
        {progress ? progress.percent + '%' : ''}
        <small>
          {progress?.etaSec ? t('约 ', 'About ') + progress.etaSec + ' s ' : ''}
          {progress?.bytesLoaded ? t('已校验 ', 'Verified ') + fmt(progress.bytesLoaded) : ''}
          {progress?.bytesTotal ? ' / ' + fmt(progress.bytesTotal) : ''}
        </small>
        <div className="taskTrack" role="progressbar"
          aria-label={t('处理进度', 'Processing progress')}
          aria-valuenow={progress ? Math.max(0, Math.min(100, progress.percent)) : undefined}
          aria-valuemin={0} aria-valuemax={100}
          data-indeterminate={!progress || undefined}>
          <i style={{ transform: progress ? 'scaleX(' + Math.max(0, Math.min(1, progress.percent / 100)) + ')' : undefined }} />
        </div>
      </div>
      <button onClick={() => job.current?.abort()}>
        {t('取消', 'Cancel')}
      </button>
    </section>
    )}
    </Presence>
  )
  const toastBox = (
    <Presence on={!!note}>
      {note && <button role="status" className="notice motion-enter" onClick={() => say('')}>
        <MotionValue value={note}>{note}</MotionValue>
        <X />
      </button>}
    </Presence>
  )
  const voicePicker = useMemo(
    () =>
      v ? (
        <Library
          voices={voices}
          id={v.id}
          choose={choose}
          preview={preview}
          sounding={test.playing ? previewId : ''}
          fav={fav}
          favorite={(x) =>
            act(async () => {
              await engine().setCollection(
                '♥',
                fav.includes(x.id)
                  ? fav.filter((i) => i !== x.id)
                  : [...fav, x.id],
              )
              await refresh()
            })
          }
          compare={compare}
          compared={ids}
          comparison={() => {
            reset()
            if (mode === 'chorus') manual('voice')
            group(!compare)
            roster([v.id])
          }}
          collections={lists}
          manage={() => open('collections')}
          locked={locked}
        />
      ) : null,
    [
      voices,
      v,
      en,
      lists,
      compare,
      ids,
      locked,
      mode,
      previewId,
      test.playing,
      demo,
    ],
  )
  if (!v)
    return <main>{note || t('正在加载本地声线…', 'Loading voices…')}</main>
  const open = (s: Panel) => {
    stop()
    show(s)
  }
  const names = [
    t('男声朗读', 'Narration'),
    t('女声清唱', 'Vocal melody'),
    t('日语台词', 'Japanese line'),
  ]
  const effects = !(
    busy ||
    lightweight ||
    !caps.webgl ||
    ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) <=
      2
  )
  const active = compare
    ? ids
        .map((k) => voices.find((x) => x.id === k))
        .filter((x): x is Voice => !!x)
    : [v]
  const runtimeVoices = mode === 'chorus' && cues.length
    ? cues.map(({ id }) => voices.find((voice) => voice.id === id))
    : active
  const isRuntimeVerified = !!runtimeVoices.length && runtimeVoices.every(isVerifiedVoice)
  const status = health?.clipped
    ? t('存在削波，建议调低录音增益', 'Clipping detected. Lower the mic gain.')
    : health && health.lufs < -32
      ? t(
          '音量偏小，生成时会进行响度匹配',
          'Quiet take. Loudness matching is active.',
        )
      : health && health.noiseFloorDb > -38 && !health.isSong
        ? t('低电平段偏响，建议靠近麦克风', 'Try moving closer to the mic.')
        : t('音频已载入', 'Audio loaded')
  return (
    <Power.Provider value={effects}>
      <GlassStyles />
      <div className={'app ' + (busy ? 'busy' : '')} data-inferring={busy}>
        <header>
          <div className="brand">
            <svg width="38" height="35" viewBox="0 0 38 35" aria-hidden>
              <g
                stroke="currentColor"
                strokeWidth="4.8"
                strokeLinecap="round"
                transform="skewX(-12) translate(4 0)"
              >
                <path d="M3 13v7M10 7v19M17 4v27M24 9v15M31 12v7" />
              </g>
            </svg>
            Vela
          </div>
          <span className="subtitle">{t('变声工作台', 'Voice studio')}</span>
          <div className="actions">
            <Glass
              clear
              className="status"
              disabled={locked}
              onClick={() => open('engine')}
              title={t('切换引擎', 'Change engine')}
            >
              <i className={'dot ' + (demo ? 'amber' : '')} />
              {demo ? t('演示模式', 'Demo') : t('本地 RVC', 'Local RVC')}
              <ChevronDown />
            </Glass>
            <button
              className="topicon"
              title={t('引擎与模型', 'Engine & models')}
              disabled={locked}
              onClick={() => open('models')}
            >
              <Settings2 />
            </button>
            <button
              className="topicon"
              title={t('切换主题', 'Switch theme')}
              onClick={() => changeAppearance(() => theme((was) => !was))}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            <button
              className="topicon"
              title={t('切换语言', 'Language')}
              onClick={toggle}
            >
              {en ? '中' : 'EN'}
            </button>
            <button
              className="topicon recent"
              title={t('本地历史', 'Local history')}
              disabled={locked}
              onClick={() => open('history')}
            >
              <History />
              <span>{t('历史记录', 'History')}</span>
            </button>
          </div>
        </header>
        <main className="workspace" inert={busy}>
          {voicePicker}
          <div className="bench">
            <section className={'inputZone ' + (drag ? 'drag' : '')}>
              <Swell
                analyser={p.analyser}
                playing={p.playing}
                still={!effects}
              />
              <div className="inputTop">
                <Capsule>
                  <Tabs
                    kind="inputTabs"
                    label={t('输入来源', 'Input source')}
                    items={[
                      [
                        'file',
                        <>
                          <FileAudio2 />
                          {t('音频文件', 'File')}
                        </>,
                      ],
                      [
                        'mic',
                        <>
                          <Mic />
                          {t('录音', 'Record')}
                        </>,
                      ],
                      [
                        'tts',
                        <>
                          <Keyboard />
                          {t('文字转语音', 'Text to speech')}
                        </>,
                      ],
                    ]}
                    value={tab}
                    onChange={(val) => {
                      if (!locked && val !== tab) { touchedTabs.current = true; selectTab(val) }
                    }}
                  />
                </Capsule>
              </div>
              <input
                ref={file}
                className="hidden"
                type="file"
                accept="audio/*,.wav,.mp3,.flac,.ogg,.m4a"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) void load(f)
                  e.target.value = ''
                }}
              />
              <div key={tab} className={touchedTabs.current ? 'inputPane inputPane-enter' : 'inputPane'}>
              {tab === 'file' ? (
                <button
                  className="drop"
                  disabled={locked}
                  onClick={() => file.current?.click()}
                >
                  <span className="cloud" data-glass-host="">
                    <Layer clear backdrop=".inputZone" />
                    <Upload />
                  </span>
                  <strong>
                    {drag
                      ? t('松开导入音频', 'Drop to load')
                      : input
                        ? example >= 0
                          ? names[example] +
                            ' · ' +
                            t('合成示例', 'Synthesized')
                          : filename
                        : t(
                            '拖入音频，或点击上传',
                            'Drop audio or click to browse',
                          )}
                  </strong>
                  <span>
                    {input
                      ? clock(duration) +
                        ' · ' +
                        (input.sampleRate / 1000).toFixed(1) +
                        ' kHz · ' +
                        t('点击更换', 'Replace')
                      : 'WAV · MP3 · M4A · FLAC · OGG'}
                  </span>
                </button>
              ) : tab === 'mic' ? (
                <div className="recorder">
                  <div className="time">{clock(mic ? level[1] : 0)}</div>
                  <meter min="0" max=".35" value={mic ? level[0] : 0} />
                  <div className="line">
                    {mic && (
                      <Glass
                        onClick={() => {
                          if (paused) mic.resume()
                          else mic.pause()
                          pause(!paused)
                        }}
                      >
                        {paused ? <Play /> : <Pause />}
                        {paused ? t('继续', 'Resume') : t('暂停', 'Pause')}
                      </Glass>
                    )}
                    <Glass className="record" disabled={busy} onClick={record}>
                      <MotionValue value={!!mic} className="motionIcon" decorative>{mic ? <Square /> : <Mic />}</MotionValue>
                      <MotionValue value={!!mic}>{mic ? t('结束并使用', 'Stop & use') : t('开始录音', 'Record audio')}</MotionValue>
                    </Glass>
                  </div>
                </div>
              ) : (
                <div className="typebox">
                  <textarea
                    maxLength={1500}
                    value={speech}
                    placeholder={t(
                      '输入要朗读的文字…',
                      'Type a line to speak…',
                    )}
                    onChange={(e) => write(e.target.value)}
                  />
                  <div className="line">
                    <select
                      value={lang}
                      aria-label={t('语种', 'Language')}
                      onChange={(e) => speak(e.target.value)}
                    >
                      {engine()
                        .listTtsVoices()
                        .map((o) => (
                          <option value={o.language} key={o.name}>
                            {o.name}
                          </option>
                        ))}
                    </select>
                    <select
                      aria-label={t('声音', 'Voice')}
                      value={tone}
                      onChange={(e) => color(e.target.value)}
                    >
                      <option value="f3">{t('女声', 'Feminine')}</option>
                      <option value="m3">{t('男声', 'Masculine')}</option>
                    </select>
                    <Glass
                      disabled={busy || !speech.trim()}
                      onClick={() =>
                        act(async (task) => {
                          const b = await engine().synthesizeLocalTts(speech, {
                            ...task,
                            language: lang,
                            voice: tone,
                            style,
                            speed,
                          })
                          await accept(b, t('本地合成', 'Local TTS'), task)
                          p.play(b)
                        })
                      }
                    >
                      {t('合成试听', 'Speak')}
                    </Glass>
                  </div>
                  <div className="line">
                    <Slider
                      name={t('语速', 'Speed')}
                      v={speed}
                      min={90}
                      max={300}
                      step={1}
                      set={tempo}
                    />
                    <Slider
                      name={t('语调', 'Style')}
                      v={style}
                      min={5}
                      max={95}
                      step={1}
                      set={express}
                    />
                  </div>
                </div>
              )}
              {tab === 'file' && (
                <div className="samples">
                  <small>{t('试试示例', 'Samples')}</small>
                  {names.map((label, i) => (
                    <Glass
                      key={i}
                      clear
                      backdrop=".inputZone"
                      disabled={busy}
                      title={t('本地合成示例', 'Synthesized sample')}
                      onClick={() =>
                        act(async (task) => {
                          stop()
                          const b = await sample(engine(), i, task)
                          await accept(b, label, task, i)
                          p.play(b)
                        })
                      }
                    >
                      {i === 1 ? <Music2 /> : <AudioLines />}
                      {label}
                    </Glass>
                  ))}
                </div>
              )}
              </div>
            </section>
            <Presence on={!!input && !!health}>
            {input && health && (
              <div className="doctor motion-enter">
                <Check />
                <strong>
                  {mode === 'song'
                    ? t('翻唱', 'Song')
                    : mode === 'chorus'
                      ? t('合唱', 'Chorus')
                      : t('语音', 'Voice')}
                </strong>
                <span>
                  {status} · {health.lufs.toFixed(1)} LUFS
                </span>
                <button
                  onClick={() => {
                    reset()
                    manual(mode === 'voice' ? 'song' : 'voice')
                  }}
                >
                  <ArrowLeftRight />
                  {mode === 'voice'
                    ? t('改为翻唱', 'Use Song')
                    : t('改为语音', 'Use Voice')}
                </button>
              </div>
            )}
            </Presence>
            <section className="tone panel">
              <div className="toneTop">
                <h2>{t('声音调校', 'Voice settings')}</h2>
                <button
                  disabled={locked}
                  className="link"
                  onClick={() => open('advanced')}
                >
                  <SlidersHorizontal />
                  {t('进阶调音', 'Advanced')}
                </button>
              </div>
              <div className="scene">
                <Tabs
                  label={t('场景', 'Preset')}
                  value={scene}
                  onChange={(key) => {
                    preset(key)
                    set((o) =>
                      o.pitch === undefined ? {} : { pitch: o.pitch },
                    )
                  }}
                  items={[
                    [
                      'natural',
                      <>
                        <Feather />
                        {t('自然像原角', 'Natural')}
                      </>,
                    ],
                    [
                      'smooth',
                      <>
                        <Wind />
                        {t('极致防电音', 'Smooth')}
                      </>,
                    ],
                    [
                      'song',
                      <>
                        <MicVocal />
                        {t('K 歌翻唱感', 'Karaoke')}
                      </>,
                    ],
                    [
                      'subtle',
                      <>
                        <AudioWaveform />
                        {t('原声微调', 'Subtle')}
                      </>,
                    ],
                  ]}
                />
              </div>
              <div className="pitchHead">
                <strong>{t('变调', 'Pitch')}</strong>
                <b>
                  {settings.pitch > 0 ? '+' : ''}{settings.pitch}
                </b>
                <small>{t('半音', 'st')}</small>
                <div className="mini">
                  {([-12, 0, 12] as const).map((x, i) => (
                    <button
                      key={x}
                      aria-pressed={settings.pitch === x}
                      onClick={() => adjust({ pitch: x })}
                    >
                      {
                        [
                          t('女转男 −12', '−12'),
                          t('原调', 'Original'),
                          t('男转女 +12', '+12'),
                        ][i]
                      }
                    </button>
                  ))}
                </div>
                <button
                  className="link"
                  disabled={locked || !input}
                  onClick={auto}
                >
                  <WandSparkles />
                  {matched
                    ? Math.round(matched) + ' Hz'
                    : t('智能匹配', 'Auto pitch')}
                </button>
              </div>
              <Tuner pitch={settings.pitch} set={(n) => adjust({ pitch: n })} />
              <div className="runRow">
                <div className="picked">
                  <Timbre voice={active[0] ?? v} />
                  <div>
                    <strong>
                      <MotionValue value={active.map((voice) => voice.id).join('/')}>
                    {active.length ? active.map(name).join(' / ') : t('选择声线', 'Choose voices')}
                  </MotionValue>
                    </strong>
                    <small>
                      {demo
                        ? t('演示移调', 'Demo effect')
                        : (mode === 'chorus'
                            ? t('合唱', 'Chorus')
                            : mode === 'song'
                              ? t('翻唱', 'Song')
                              : t('语音', 'Voice')) +
                          ' · ' +
                          v.rate / 1000 +
                          ' kHz'}
                    </small>
                  </div>
                </div>
                {!compare && (
                  <Toggle
                    label={t('先试听 10 秒', 'Preview 10s')}
                    on={quick}
                    change={() => {
                      if (locked) return
                      clip(!quick)
                      if (out) reset()
                    }}
                  />
                )}
                {!effects ? (
                  <button
                    className="convert basic"
                    disabled={locked || !input || (compare && ids.length < 2)}
                    onClick={() => go().catch(() => {})}
                  >
                    {busy
                      ? t('处理中', 'Working')
                      : compare
                        ? t('生成对比', 'Compare')
                        : quick
                          ? t('生成试听', 'Preview')
                          : demo
                            ? t('演示变声', 'Demo effect')
                            : t('一键变声', 'Convert')}
                  </button>
                ) : (
                  <GlassActionButton
                    key={panel === 'engine' ? 'change' : demo ? 'demo' : 'real'}
                    material="tinted"
                    size="lg"
                    disabled={locked || !input || (compare && ids.length < 2)}
                    onAction={() => go()}
                    onActionError={() => {}}
                    pendingLabel={t('处理中', 'Working')}
                    successLabel={t('已完成', 'Done')}
                    resetAfter={1350}
                    className="convert bg-blue-600 text-white"
                  >
                    {compare
                      ? t('生成对比', 'Compare')
                      : quick
                        ? t('生成试听', 'Preview')
                        : demo
                          ? t('演示变声', 'Demo effect')
                          : t('一键变声', 'Convert')}
                  </GlassActionButton>
                )}
              </div>
              {!input && !demo && (
                <button className="subtleHelp" onClick={() => open('engine')}>
                  <ShieldCheck />
                  {t(
                    '音频仅在本机处理 · 可导入自有模型，或体验免模型演示',
                    'On-device audio · Import licensed files or try Demo',
                  )}
                  <ChevronRight />
                </button>
              )}
              {demo && (
                <small className="subtleHelp">
                  {t(
                    '演示使用合成提示音和移调效果，不代表角色音色',
                    'Demo uses chimes and pitch effects, not a trained voice.',
                  )}
                </small>
              )}
              {input && !demo && !out && (
                <small className="subtleHelp">
                  {t(
                    '仅处理已获授权的音频与模型 · 首次按所选声线准备本地资源',
                    'Authorized use only · First run prepares local files for the selected voice',
                  )}
                </small>
              )}
              {!demo && !!runtimeVoices.length && (
                <small className="subtleHelp" data-voice-validation={isRuntimeVerified ? 'historical' : 'pending'}>
                  {isRuntimeVerified
                    ? t('该版本有历史技术记录。授权、安装和本机试算需另行确认。',
                      'Historical test only. Check permission, installation and a local trial separately.')
                    : t('部分声线缺少历史记录。使用前请确认授权并导入完整文件。',
                      'At least one selected revision is not browser-tested. File availability does not establish inference compatibility.')}
                </small>
              )}
            </section>
            {!!modelIssue && (
              <section className="modelIssue motion-enter" role="status">
                <div><strong>{t('模型尚未就绪', 'Model files not ready')}</strong><span>{modelIssue}</span></div>
                {modelRetry && <button className="link" disabled={locked || (!input && modelRetry !== 'base')}
                  onClick={() => {
                    if (modelRetry === 'base') preloadBases()
                    else if (modelRetry === 'auto') void auto()?.catch(() => {})
                    else void go(modelRetry === 'full').catch(() => {})
                  }}>
                  {t('重试检查', 'Retry check')}
                </button>}
                <button className="link" onClick={() => open('models')}>{t('导入已授权模型', 'Import authorized models')}</button>
              </section>
            )}
            <section className="deck panel">
              <div className="deckHead">
                <h2>{t('试听台', 'Listen')}</h2>
                <div className="tracks">
                  <button
                    disabled={!ref}
                    aria-pressed={track === 'source'}
                    onClick={() => chooseTrack('source')}
                  >
                    {t('原声', 'Original')}
                  </button>
                  {(mode !== 'voice' || backing) && (
                    <button
                      disabled={!backing}
                      aria-pressed={track === 'back'}
                      onClick={() => chooseTrack('back')}
                    >
                      {t('伴奏', 'Backing')}
                    </button>
                  )}
                  {(results.length ? results : [undefined]).map((r, i) => (
                    <button
                      key={i}
                      disabled={!r}
                      aria-pressed={track === 'render' && index === i}
                      onClick={() => chooseTrack('render', i)}
                    >
                      {results.length > 1 ? 'ABC'[i] : t('变声', 'Result')}
                    </button>
                  ))}
                </div>
                <button
                  className="export"
                  disabled={!out || busy || dirty}
                  onClick={() => open('export')}
                >
                  <Download />
                  {t('导出', 'Export')}
                  <ChevronDown />
                </button>
              </div>
              <Presence on={!!out && !!out.params[out.modelIds[0]]}>
              {out && out.params[out.modelIds[0]] && (
                <small className="resultMeta motion-enter">
                  {t('已生成', 'Rendered')} ·{' '}
                  {name(voices.find((x) => x.id === out.modelIds[0]) ?? v)} ·{' '}
                  {out.audio.sampleRate / 1000} kHz ·{' '}
                  {out.params[out.modelIds[0]].pitch > 0 ? '+' : ''}
                  {out.params[out.modelIds[0]].pitch} {t('半音', 'st')}
                </small>
              )}
              </Presence>
              <Signal
                p={p}
                audio={audio}
                range={
                  input && duration > 10 && !out && (quick || compare)
                    ? range
                    : undefined
                }
                setRange={start}
                busy={busy}
              />
              {input && duration > 10 && !out && (quick || compare) && (
                <small>
                  {t(
                    '拖动波形选取 10 秒试听片段',
                    'Drag to select a 10-second clip',
                  )}
                </small>
              )}
              {out?.previewRangeSec && (
                <button
                  className="link full"
                  disabled={locked}
                  onClick={() => {
                    const selected = out.modelIds[0]
                    void go(true)
                      .then(() => {
                        group(false)
                        clip(false)
                        pick(selected)
                      })
                      .catch(() => {})
                  }}
                >
                  {t('选用当前声线生成完整版', 'Use this voice for full track')}
                  <ChevronRight />
                </button>
              )}
              {dirty && (
                <button className="link" onClick={() => open('advanced')}>
                  {t('请先应用混音', 'Apply your mix first')}
                </button>
              )}
            </section>
          </div>
        </main>
        {!panel && (
          <>
            {toastBox}
            {taskBox}
          </>
        )}
        <Sheet view={panel} title={panel ? panelTitle[panel] : undefined} close={close}>
            {panel === 'model-download' && modelConsent && (
              <div className="modelConsent">
                <p>
                  {t('将下载下列缺少的文件。完成后自动继续本次操作，音频只在本机处理，不会上传。',
                    'Download the missing files below and resume this operation. Audio stays on this device.')}
                </p>
                <div className="readout">
                  <div>{modelConsent.keys.join(' · ')}</div>
                  <div>{modelConsent.sources?.join(' · ')}</div>
                  <div>{modelConsent.licenses?.join(' · ')}</div>
                  {t('缺少 ', 'Missing ')}{modelConsent.keys.length}{t(' 项模型资源', ' model resources')}
                  {modelConsent.bytes ? ' · ' + t(modelConsent.completeSize ? '约 ' : '已知至少 ', modelConsent.completeSize ? 'about ' : 'at least ') + transferSize(modelConsent.bytes) : ''}
                  <br />
                  {modelConsent.completeSize ? t('网络用量不含重试。', 'Transfer estimate excludes retries.') :
                    t('部分文件的大小没有公布，实际下载可能更多。', 'Some file sizes are not published, so the download may be larger.')}
                  {modelConsent.paired && <> {t('包含旧资源的双来源校验。', 'Includes two-source verification for legacy files.')}</>}
                </div>
                <p>{t('请确认你有权使用所选模型。校验通过的完整模型会保存在此浏览器，之后可以复用。',
                  'Confirm you are authorized to use these models. Verified files are cached in this browser for reuse.')}</p>
                <div className="line">
                  <button data-model-cancel="" onClick={close}>{t('取消', 'Cancel')}</button>
                  <Glass className="modelApprove" data-model-approve="" onClick={() => decideDownload.current?.(true)}>
                    {t('确认下载并继续', 'Download and continue')}
                  </Glass>
                </div>
              </div>
            )}
            {panel === 'engine' && (
              <>
                <p>
                  {t(
                    '选择本次工作方式，可随时切换。',
                    'Choose how to process audio. Switch any time.',
                  )}
                </p>
                {[false, true].map((d) => (
                  <button
                    key={String(d)}
                    className="choice"
                    aria-pressed={demo === d}
                    onClick={() => {
                      setup(d)
                      close()
                    }}
                  >
                    <strong>
                      {d
                        ? t('免模型演示', 'Try demo')
                        : t('本地 RVC', 'Local RVC')}
                    </strong>
                    <span>
                      {d
                        ? t(
                            '用本地移调体验流程，无需下载声线权重。',
                            'Pitch effects for the workflow. No voice weights required.',
                          )
                        : t(
                            '使用已获授权的模型。历史声线需要自行导入合法文件。',
                            'Import files you are licensed to use for legacy voices.',
                          )}
                    </span>
                  </button>
                ))}
                <button className="link" onClick={() => show('models')}>
                  {t('管理本地模型', 'Manage models')}
                  <ChevronRight />
                </button>
              </>
            )}
            {panel === 'collections' && (
              <Collections
                all={voices}
                refresh={refresh}
                lists={lists}
                run={act}
              />
            )}
            {panel === 'history' && (
              <Recent
                run={act}
                voices={voices}
                restore={restore}
                play={(b) => {
                  show(undefined)
                  test.play(b)
                }}
              />
            )}
            {panel === 'models' && (
              <Models
                all={voices}
                voice={v}
                refresh={refresh}
                select={(k) => {
                  reset()
                  pick(k)
                }}
                run={act}
                mirror={mirror}
                configure={(s) => {
                  setup(demo, s)
                  notify(t('已应用到本次会话', 'Applied to this session'))
                }}
                demo={demo}
                switchDemo={() => setup(!demo)}
                preload={preloadBases}
              />
            )}
            {panel === 'advanced' && (
              <Advanced
                all={voices}
                voice={v}
                mode={mode}
                setMode={(m) => {
                  if (m !== mode) reset()
                  manual(m)
                  if (m === 'chorus') group(false)
                }}
                settings={settings}
                adjust={adjust}
                reset={() => {
                  set({})
                  match(0)
                }}
                duration={duration}
                cues={cues}
                setCues={arrange}
                fade={fade}
                setFade={fadeTo}
                output={out}
                mix={mix}
                dirty={dirty}
                remix={(m) => {
                  gain(m)
                  mark(true)
                }}
                scene={scene}
                apply={() =>
                  out &&
                  act(async (task) => {
                    const audio = await engine().renderMix(out.stems, mix, task)
                    render(
                      results.map((x, i) =>
                        i === index ? { ...x, audio } : x,
                      ),
                    )
                    mark(false)
                    notify(t('混音已更新', 'Mix updated'))
                  })
                }
              />
            )}
            {panel === 'export' && out && (
              <>
                <p>
                  {clock(out.audio.duration)} · {out.audio.sampleRate / 1000}{' '}
                  kHz ·{' '}
                  {demo ? t('演示效果', 'Demo') : t('本地变声', 'Local RVC')}
                </p>
                {(['wav', 'wav16', 'mp3', 'webm', 'mp4'] as const).map(
                  (f, i) => (
                    <button
                      disabled={busy || (i > 2 && !confirmedVideo.includes(f))}
                      key={f}
                      className="choice"
                      onClick={() => take(f)}
                    >
                      <strong>
                        {
                          [
                            'WAV · Float32',
                            'WAV · PCM16',
                            'MP3 · 320 kbps',
                            'WebM',
                            'MP4',
                          ][i]
                        }
                      </strong>
                      <span>
                        {i < 2
                          ? t('原生采样率', 'Native rate')
                          : i === 2
                            ? t('高码率音频', 'High bitrate')
                            : confirmedVideo.includes(f)
                              ? t(
                                  '动态波形视频，按时长录制',
                                  'Waveform video, real-time recording',
                                )
                              : t(
                                  '此浏览器不支持',
                                  'Unsupported in this browser',
                                )}
                      </span>
                    </button>
                  ),
                )}
              </>
            )}
            {toastBox}
            {taskBox}
        </Sheet>
      </div>
    </Power.Provider>
  )
}
createRoot(document.getElementById('root')!).render(<Root />)
