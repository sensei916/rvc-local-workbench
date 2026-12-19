import { useEffect, useRef, useState, useMemo } from 'react'
import { createRoot } from 'react-dom/client'
import {
  AudioLines,
  AudioWaveform,
  FolderPlus,
  Star,
  SlidersHorizontal,
  Database,
  X,
  Search,
  Moon,
  Sun,
  Mic,
  FileAudio,
  MessageSquareText,
  Upload,
  Download,
  ArrowLeft,
  ChevronRight,
  Plus,
  Minus,
  WandSparkles,
  Trash2,
  Check,
  RotateCcw,
  HardDrive,
  LockKeyhole,
  CircleStop,
} from 'lucide-react'
import {
  Print,
  Tabs,
  Ruler,
  Slider,
  Lens,
  Player,
  time,
  type T,
} from './components'
import {
  cacheInfo,
  clear,
  importModels,
  packageVoice,
  modelKey,
  bookKey,
  voices,
  bases,
  type Voice,
} from './engine/store'
import { amp, check, type PCM, type Track } from './engine/dsp'
import { chorus, type Segment } from './engine/audio'
import { defaults, type Controls } from './engine/pitch'
import './style.css'
function persist<V>(key: string, fallback: V) {
  const [value, set] = useState<V>(
    () => JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback,
  )
  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value))
  }, [value, key])
  return [value, set] as const
}
function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob),
    link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
const schools: Record<string, string> = {
  三一: 'Trinity',
  千年: 'Millennium',
  格黑娜: 'Gehenna',
  什亭之匣: 'Shittim Chest',
  阿拜多斯: 'Abydos',
  日语: 'Jujutsu Kaisen',
  铁道: 'Highlander',
  SRT: 'SRT',
  local: 'Local',
}
type Stems = { rate: number; vocal: PCM; back: PCM[]; reference: PCM[] }
const empty = { name: '', input: undefined as Track | undefined }
function App() {
  const [en, language] = persist('en', false),
    [light, theme] = persist('light', false),
    t: T = (z, e) => (en ? e : z)
  const [groups, setGroups] = persist<Record<string, string[]>>('collections', {
      '★': [],
    }),
    [current, setCurrent] = persist('selected', 'arona')
  const [group, filter] = useState(''),
    [collection, list] = useState(''),
    [query, search] = useState(''),
    [open, library] = useState(false)
  const [cache, store] = useState<Awaited<ReturnType<typeof cacheInfo>>>({
    items: [],
    custom: [],
  })
  const all = [...voices, ...cache.custom],
    v = all.find((x) => x.id === current) ?? all[0],
    keys = cache.items.map((e) => e.key)
  const [controls, tune] = useState<Controls>({
      ...defaults,
      indexRate: v.index,
    }),
    [mode, setMode] = useState(0),
    [source, setSource] = useState(0)
  const [mirror, setMirror] = useState(''),
    [encoder, setEncoder] = useState('hubert.onnx'),
    [rate, setRate] = useState(40000),
    [asNew, newModel] = useState(true)
  const [gpu, useGPU] = useState(false),
    [backend, setBackend] = useState(''),
    [busy, working] = useState(false),
    [message, status] = useState(''),
    [progress, report] = useState({ stage: '', fraction: 0, detail: '' })
  const [modal, show] = useState(''),
    dialog = useRef<HTMLDialogElement>(null),
    [confirm, slide] = useState(0),
    [title, rename] = useState('')
  const worker = useRef<{ w: Worker; cancel: () => void } | null>(null),
    pick = useRef<HTMLInputElement>(null),
    [drag, dragging] = useState(false)
  const [{ name, input }, load] = useState(empty),
    [result, output] = useState<Track>(),
    [stems, split] = useState<Stems>(),
    [segments, arrange] = useState<Segment[]>([])
  const [levels, setLevels] = useState([0, 0]),
    [muted, mute] = useState([false, false]),
    [stale, changed] = useState(false)
  const [words, type] = useState(''),
    [lang, choose] = useState('cmn'),
    [color, voice] = useState('f3'),
    [style, express] = useState(50),
    [speed, tempo] = useState(160)
  const [record, rec] = useState(''),
    mic = useRef<MediaRecorder | null>(null),
    [meter, meterSet] = useState([0, 0])
  const backing = useMemo(
    () =>
      stems?.back.length
        ? { rate: stems.rate, channels: stems.back }
        : undefined,
    [stems],
  )
  const duration = input ? input.channels[0].length / input.rate : 0
  const stats = cache.items.reduce((s, x) => s + x.size, 0)
  const groupName = (g: string) =>
    g === 'local'
      ? t('我的模型', 'Local')
      : g === '日语'
        ? t('咒术回战', 'Jujutsu Kaisen')
        : t(g, schools[g] || g)
  const label = (x: Voice) => (en ? x.en : x.zh)
  const filtered = all.filter(
    (x) =>
      (!group || x.group === group) &&
      (!collection || groups[collection]?.includes(x.id)) &&
      [x.en, x.zh, x.id, groupName(x.group)]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  )
  const cached = (x: Voice) =>
    keys.includes(modelKey(x)) && keys.includes(bookKey(x))
  function toggle(id: string, g = '★') {
    const a = groups[g]
    setGroups({
      ...groups,
      [g]: a.includes(id) ? a.filter((x) => x !== id) : [...a, id],
    })
  }
  const refresh = async () => {
    try {
      store(await cacheInfo())
    } catch {
      status(t('无法打开本地缓存', 'Cannot open local storage'))
    }
  }
  const provider =
    backend ||
    (gpu
      ? 'WebGPU'
      : crossOriginIsolated
        ? 'WASM SIMD × ' + Math.min(navigator.hardwareConcurrency, 4)
        : 'WASM SIMD × 1')
  const stages: Record<string, string> = {
    load: t('加载模型', 'Loading models'),
    uvr: t('人声分离', 'Vocal separation'),
    pitch: t('提取基频', 'Pitch analysis'),
    rvc: t('分窗推理', 'Voice inference'),
    master: t('修复与母带', 'Mastering'),
    decode: t('解码音频', 'Decoding'),
    tts: t('合成语音', 'Synthesizing'),
    export: t('编码音频', 'Encoding'),
  }
  useEffect(() => {
    document.documentElement.lang = en ? 'en' : 'zh-CN'
    document.documentElement.dataset.theme = light ? 'light' : 'dark'
    document.title = t('Vela · 本地变声台', 'Vela · Voice studio')
  }, [light, en])
  useEffect(() => {
    void refresh()
    ;(
      navigator as Navigator & {
        gpu?: { requestAdapter: () => Promise<unknown> }
      }
    ).gpu
      ?.requestAdapter()
      .then((a) => useGPU(!!a))
      .catch(() => {})
    return () => {
      mic.current?.stream.getTracks().forEach((x) => x.stop())
      worker.current?.cancel()
    }
  }, [])
  useEffect(() => {
    if (modal) dialog.current?.showModal()
    else dialog.current?.close()
    slide(0)
  }, [modal])
  function reset() {
    output(undefined)
    split(undefined)
    changed(false)
    setLevels([0, 0])
    mute([false, false])
    status('')
  }
  function select(x: Voice) {
    if (mode === 2 && segments.length === 1) arrange([{ id: x.id, start: 0 }])
    setCurrent(x.id)
    tune({ ...defaults, indexRate: x.index })
    library(false)
    reset()
    if (matchMedia('(max-width:800px)').matches)
      setTimeout(
        () =>
          document.querySelector<HTMLButtonElement>('.mobileVoice')?.focus(),
        0,
      )
  }
  function accept(input: Track, name: string) {
    reset()
    load({ input, name })
    arrange([{ start: 0, id: v.id }])
  }
  async function task(stage: string, fn: () => Promise<void>) {
    if (busy) return
    working(true)
    status('')
    report({ stage, fraction: 0, detail: '' })
    try {
      await fn()
    } catch (e) {
      const err = String(e).replace(/^(Error: )+/, '')
      const prefix = err.includes('SHA-256')
        ? t('校验失败，文件未保存', 'Integrity check failed, file not saved')
        : err.includes('MISSING') || err.includes('DIGEST')
          ? t(
              '请在模型管理中导入文件或配置可信镜像',
              'Import files or set a trusted mirror in Models',
            )
          : err.includes('PPRI')
            ? t(
                '需要兼容的 retrieval.bin',
                'A compatible retrieval.bin is required',
              )
            : err.includes('NO_PITCH')
              ? t('有效基频不足', 'Too few voiced frames')
              : err === 'CANCEL'
                ? t('已取消', 'Cancelled')
                : t('操作未完成', 'Action failed')
      status(prefix + ' · ' + err.slice(0, 230))
    } finally {
      working(false)
      void refresh()
    }
  }
  function run(job: Record<string, unknown>): Promise<any> {
    return new Promise((resolve, reject) => {
      const w = new Worker(
        new URL('./engine/render.worker.ts', import.meta.url),
        { type: 'module' },
      )
      const stop = () => {
        w.terminate()
        worker.current = null
      }
      report((old) => ({ ...old }))
      worker.current = {
        w,
        cancel: () => {
          stop()
          reject(Error('CANCEL'))
        },
      }
      w.onerror = (e) => {
        stop()
        reject(Error(e.message))
      }
      w.onmessage = ({ data: d }) => {
        if (d.stage === 'backend') setBackend(d.detail)
        else if (d.stage) report(d)
        else {
          stop()
          if (d.error) reject(Error(d.error))
          else resolve(d.result)
        }
      }
      w.postMessage({
        ...job,
        root: new URL('./runtime/', document.baseURI).href,
        mirror,
        gpu,
      })
    })
  }
  async function decode(file: Blob, name: string) {
    const data = await file.arrayBuffer()
    const view = new DataView(data)
    const candidate =
      data.byteLength >= 28 &&
      view.getUint32(0) === 0x52494646 &&
      view.getUint32(8) === 0x57415645 &&
      view.getUint32(12) === 0x666d7420
        ? view.getUint32(24, true)
        : 48000
    const ac = new OfflineAudioContext(
      2,
      1,
      candidate >= 8000 && candidate <= 96000 ? candidate : 48000,
    )
    const b = await ac.decodeAudioData(data)
    accept(
      {
        rate: b.sampleRate,
        channels: Array.from(
          { length: Math.min(2, b.numberOfChannels) },
          (_, c) => check(b.getChannelData(c).slice()),
        ),
      },
      name,
    )
  }
  const add = (f?: File) =>
    f && !record && task('decode', () => decode(f, f.name))
  useEffect(() => {
    const over = (e: DragEvent) => {
      e.preventDefault()
      if (!busy && !record && !modal) dragging(true)
    }
    const drop = (e: DragEvent) => {
      e.preventDefault()
      dragging(false)
      if (!modal) add(e.dataTransfer?.files[0])
    }
    const leave = (e: DragEvent) => {
      if (!e.relatedTarget) dragging(false)
    }
    window.addEventListener('dragover', over)
    window.addEventListener('drop', drop)
    window.addEventListener('dragleave', leave)
    return () => {
      window.removeEventListener('dragover', over)
      window.removeEventListener('drop', drop)
      window.removeEventListener('dragleave', leave)
    }
  })
  async function capture() {
    let stream: MediaStream | undefined
    try {
      rec('pending')
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          autoGainControl: false,
          noiseSuppression: false,
          echoCancellation: false,
        },
      })
      const ctx = new AudioContext(),
        an = ctx.createAnalyser(),
        m = (mic.current = new MediaRecorder(stream)),
        chunks: Blob[] = []
      ctx.createMediaStreamSource(stream).connect(an)
      const a = new Float32Array(1024)
      let elapsed = 0,
        last = performance.now()
      m.ondataavailable = (e) => chunks.push(e.data)
      const clock = setInterval(() => {
        let now = performance.now()
        if (m.state === 'recording') elapsed += (now - last) / 1000
        last = now
        an.getFloatTimeDomainData(a)
        meterSet([elapsed, m.state === 'recording' ? Math.max(...a) : 0])
      }, 100)
      m.onstop = () => {
        clearInterval(clock)
        ctx.close()
        stream?.getTracks().forEach((x) => x.stop())
        rec('')
        task('decode', () =>
          decode(
            new Blob(chunks, { type: m.mimeType }),
            t('麦克风录音', 'Microphone recording'),
          ),
        )
      }
      m.start()
      rec('recording')
    } catch (e) {
      stream?.getTracks().forEach((x) => x.stop())
      rec('')
      status(
        t('请检查麦克风权限', 'Check microphone access') + ' · ' + String(e),
      )
    }
  }
  async function mix(s: Stems, db = levels, m = muted) {
    const result = await run({
      kind: 'mix',
      ...s,
      gains: db.map((g, i) => (m[i] ? 0 : amp(g))),
      match: db.every((x) => x === 0) && !m.some(Boolean),
    })
    output(result)
    changed(false)
  }
  useEffect(() => {
    if (!stale || !stems || busy) return
    const timer = setTimeout(() => task('master', () => mix(stems)), 200)
    return () => clearTimeout(timer)
  }, [levels, muted, stale, stems, busy])
  function convert(auto = false) {
    if (!input) return
    task('load', async () => {
      const line = mode === 2 ? segments : [{ id: v.id, start: 0 }]
      if (
        !auto &&
        line.some(
          (x, i) =>
            !Number.isFinite(x.start) ||
            x.start >= duration ||
            (i && x.start <= line[i - 1].start),
        )
      )
        throw Error(
          t(
            '分段时间应递增且小于总时长',
            'Use increasing times below the duration',
          ),
        )
      const ids = auto ? [v.id] : [...new Set(line.map((x) => x.id))]
      const chosen = ids.map((id) => all.find((x) => x.id === id))
      if (chosen.includes(undefined)) throw Error('VOICE')
      const data = await run({ input, mode, voices: chosen, controls, auto })
      if (auto) {
        tune(data.controls)
        status(
          'RMVPE · ' +
            Math.round(data.source) +
            ' Hz → ' +
            (data.target
              ? data.target + ' Hz'
              : t('目标未知，保持原调', 'Unknown target, original key')) +
            (data.wide
              ? t(' · 宽音域保留原调', ' · Wide range, original key')
              : '') +
            ' · ' +
            data.controls.pitch +
            ' st',
        )
        return
      }
      const { tracks, rate, back, reference } = data,
        first = tracks.get(ids[0])
      const vocal =
        mode === 2 ? await chorus(tracks, line, rate, first.length) : first
      const s = { vocal, rate, back, reference }
      await mix(s, [0, 0], [false, false])
      split(s)
      setLevels([0, 0])
      mute([false, false])
      status(t('已生成成品', 'Mix ready') + ' · ' + rate + ' Hz · Float32')
    })
  }
  const params: [keyof Controls, string, number, number][] = [
    ['indexRate', t('特征检索', 'Retrieval'), 1, 0.01],
    ['protect', t('辅音保护', 'Consonant protection'), 0.5, 0.01],
    ['rmsMixRate', t('响度包络', 'RMS blend'), 1, 0.01],
    ['filterRadius', t('中值滤波半径', 'Median radius'), 7, 1],
    ['registerAdaptation', t('音域适配', 'Register adaptation'), 1, 0.01],
    ['registerPitch', t('音域补偿', 'Register compensation'), 1, 0.01],
  ]
  const update = (key: keyof Controls, n: number) => {
    tune((x) => ({ ...x, [key]: n }))
    reset()
  }
  const pitch = (n: number) => update('pitch', Math.max(-24, Math.min(24, n)))
  const feedback = (
    <div className="feedback" role="status">
      {busy ? (
        <>
          <span>
            {stages[progress.stage]} {progress.detail} ·{' '}
            {Math.round(progress.fraction * 100)}%
          </span>
          <progress value={progress.fraction} max="1" />
          <button
            onClick={() => worker.current?.cancel()}
            disabled={!worker.current}
          >
            {t('取消', 'Cancel')}
          </button>
        </>
      ) : (
        message
      )}
    </div>
  )
  return (
    <div
      className={
        'app' +
        (busy ? ' busy' : '') +
        (open ? ' browse' : '') +
        (drag ? ' drag' : '')
      }
    >
      <header className="flex items-center gap-3">
        <AudioLines className="logo" />
        <strong>Vela</strong>
        <span className="wide">{t('本地变声台', 'Voice studio')}</span>
        <div className="grow" />
        <small className="wide">
          <LockKeyhole />
          {t('本地处理', 'On device')} · {provider}
        </small>
        <button
          disabled={busy || !!record}
          onClick={() => {
            status('')
            show('models')
          }}
        >
          <Database />
          {t('模型', 'Models')}
        </button>
        <button title={t('切换主题', 'Theme')} onClick={() => theme(!light)}>
          {light ? <Moon /> : <Sun />}
        </button>
        <button
          onClick={() => {
            language(!en)
            status('')
          }}
        >
          {en ? '中文' : 'EN'}
        </button>
      </header>
      <div className="layout">
        <aside inert={busy || !!record}>
          <div className="flex items-center gap-2">
            <button className="mobile" onClick={() => library(false)}>
              <ArrowLeft />
              {t('返回', 'Back')}
            </button>
            <h2>{t('声线库', 'Voices')}</h2>
            <em>
              {filtered.length} / {all.length}
            </em>
            <div className="grow" />
            <button
              title={t('管理合集', 'Collections')}
              onClick={() => show('groups')}
            >
              <FolderPlus />
            </button>
          </div>
          <label className="search">
            <Search />
            <input
              type="search"
              aria-label={t('搜索声线', 'Search voices')}
              value={query}
              placeholder={t('搜索中英文名称', 'Search voices')}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <div className="filters grid grid-cols-2 gap-2">
            <select
              aria-label={t('学园', 'School')}
              value={group}
              onChange={(e) => filter(e.target.value)}
            >
              <option value="">{t('全部分类', 'All groups')}</option>
              {[...new Set(all.map((x) => x.group))].map((g) => (
                <option key={g} value={g}>
                  {groupName(g)}
                </option>
              ))}
            </select>
            <select
              aria-label={t('合集', 'Collection')}
              value={collection}
              onChange={(e) => list(e.target.value)}
            >
              <option value="">{t('全部合集', 'All lists')}</option>
              {Object.keys(groups).map((g) => (
                <option key={g} value={g}>
                  {g === '★' ? t('我的收藏', 'Favorites') : g}
                </option>
              ))}
            </select>
          </div>
          <div className="roster">
            {!filtered.length && (
              <p>
                {t('没有匹配的声线', 'No matching voices')}{' '}
                <button
                  onClick={() => {
                    filter('')
                    list('')
                    search('')
                  }}
                >
                  {t('重置', 'Reset')}
                </button>
              </p>
            )}
            {filtered.map((x) => (
              <div
                key={x.id}
                className={'row ' + (x.id === v.id ? 'selected' : '')}
              >
                <button aria-pressed={x.id === v.id} onClick={() => select(x)}>
                  <Print name={x.id} />
                  <span>
                    <b>{label(x)}</b>
                    <small>
                      {en ? x.zh : x.en} ·{' '}
                      {x.center ? x.center + ' Hz' : x.rate / 1000 + ' kHz'}
                    </small>
                  </span>
                  {cached(x) && <HardDrive />}
                </button>
                <button
                  aria-label={t('收藏', 'Favorite') + ' ' + label(x)}
                  aria-pressed={groups['★'].includes(x.id)}
                  onClick={() => toggle(x.id)}
                >
                  <Star
                    fill={groups['★'].includes(x.id) ? 'currentColor' : 'none'}
                  />
                </button>
              </div>
            ))}
          </div>
        </aside>
        <main>
          <fieldset disabled={busy || !!record}>
            <div className="strip flex items-center justify-between gap-3">
              <h1>{t('变声工作台', 'Workbench')}</h1>
              <Tabs
                labels={[
                  t('语音', 'Voice'),
                  t('翻唱', 'Song'),
                  t('合唱', 'Chorus'),
                ]}
                value={mode}
                set={(n) => {
                  setMode(n)
                  if (n === 2 && segments.length < 2)
                    arrange([{ start: 0, id: v.id }])
                  reset()
                }}
              />
            </div>
            <button
              className="mobile mobileVoice"
              onClick={() => library(true)}
            >
              <Print name={v.id} />
              <span>
                {label(v)} <em>{v.rate / 1000} kHz</em>
              </span>
              <ChevronRight />
            </button>
          </fieldset>
          <section className="deck">
            <fieldset
              disabled={busy || !!record}
              className="import flex items-center justify-between gap-2"
            >
              <Tabs
                labels={[
                  <>
                    <FileAudio />
                    {t('音频文件', 'File')}
                  </>,
                  <>
                    <Mic />
                    {t('录音', 'Mic')}
                  </>,
                  <>
                    <MessageSquareText />
                    {t('文字转语音', 'Text to speech')}
                  </>,
                ]}
                value={source}
                set={setSource}
              />
              <input
                ref={pick}
                hidden
                type="file"
                accept="audio/*,.wav,.mp3,.ogg,.m4a,.flac"
                onChange={(e) => {
                  add(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
              {input && (
                <button
                  title={t('移除输入', 'Remove input')}
                  onClick={() => {
                    reset()
                    load(empty)
                  }}
                >
                  <X />
                </button>
              )}
            </fieldset>
            {source === 0 && (
              <button
                className={'drop ' + (input ? 'compact' : '')}
                disabled={busy}
                onClick={() => pick.current?.click()}
              >
                {!input && <Lens busy={busy} />}
                <Upload />
                <b>
                  {input
                    ? t('更换音频', 'Replace audio')
                    : t('拖入音频，或点击选择', 'Drop audio or choose a file')}
                </b>
                {!input && <small>WAV · MP3 · OGG · M4A · FLAC</small>}
              </button>
            )}
            {source === 1 && (
              <div className="record flex items-center justify-center gap-3">
                <meter min={0} max={1} value={meter[1]} />
                {time(meter[0])}
                {!record ? (
                  <button className="primary" disabled={busy} onClick={capture}>
                    <Mic />
                    {t('开始录音', 'Record')}
                  </button>
                ) : record === 'pending' ? (
                  t('请求权限中', 'Requesting access')
                ) : (
                  <>
                    <button
                      onClick={() => {
                        if (record === 'paused') {
                          mic.current?.resume()
                          rec('recording')
                        } else {
                          mic.current?.pause()
                          rec('paused')
                        }
                      }}
                    >
                      {record === 'paused'
                        ? t('继续', 'Resume')
                        : t('暂停', 'Pause')}
                    </button>
                    <button onClick={() => mic.current?.stop()}>
                      <CircleStop />
                      {t('结束', 'Stop')}
                    </button>
                  </>
                )}
              </div>
            )}
            {source === 2 && (
              <fieldset className="tts" disabled={busy}>
                <textarea
                  maxLength={3000}
                  placeholder={t(
                    '输入要合成的文字',
                    'Enter text to synthesize',
                  )}
                  value={words}
                  onChange={(e) => type(e.target.value)}
                />
                <div className="flex flex-wrap gap-2">
                  <select
                    aria-label="Language"
                    value={lang}
                    onChange={(e) => choose(e.target.value)}
                  >
                    {['cmn', 'en-us', 'ja', 'fr', 'es', 'de'].map((l, i) => (
                      <option key={l} value={l}>
                        {
                          [
                            '普通话',
                            'English',
                            '日本語',
                            'Français',
                            'Español',
                            'Deutsch',
                          ][i]
                        }
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Voice"
                    value={color}
                    onChange={(e) => voice(e.target.value)}
                  >
                    <option value="f3">{t('明亮', 'Bright')}</option>
                    <option value="m3">{t('低沉', 'Deep')}</option>
                  </select>
                  <button
                    className="primary"
                    disabled={!words.trim()}
                    onClick={() =>
                      task('tts', async () =>
                        accept(
                          await run({
                            kind: 'tts',
                            text: words,
                            language: lang,
                            voice: color,
                            style,
                            speed,
                          }),
                          t('合成干声', 'Synthesized voice'),
                        ),
                      )
                    }
                  >
                    {t('合成干声', 'Synthesize')}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-5">
                  <Slider
                    title={t('语速', 'Speed')}
                    min={90}
                    max={260}
                    step={1}
                    value={speed}
                    set={tempo}
                  />
                  <Slider
                    title={t('语调起伏', 'Expression')}
                    max={95}
                    step={1}
                    value={style}
                    set={express}
                  />
                </div>
              </fieldset>
            )}
            {input && (
              <p className="filename">
                {name} · {time(duration)}
              </p>
            )}
            <Player tracks={[input, backing, result]} busy={busy} t={t} />
          </section>
          <fieldset disabled={busy || !!record}>
            {mode === 2 && (
              <section className="segments">
                <h2>{t('分段编排', 'Chorus timeline')}</h2>
                {segments.map((s, i) => (
                  <div className="flex items-center gap-2" key={i}>
                    <input
                      aria-label={t('起点秒数', 'Start time')}
                      type="number"
                      min={0}
                      step={0.01}
                      max={duration}
                      disabled={!i}
                      value={s.start}
                      onChange={(e) => {
                        reset()
                        arrange(
                          segments.map((z, j) =>
                            i === j ? { ...s, start: +e.target.value } : z,
                          ),
                        )
                      }}
                    />
                    s
                    <select
                      aria-label={t('片段声线', 'Part voice')}
                      value={s.id}
                      onChange={(e) => {
                        reset()
                        arrange(
                          segments.map((z, j) =>
                            i === j ? { ...s, id: e.target.value } : z,
                          ),
                        )
                      }}
                    >
                      {all.map((o) => (
                        <option key={o.id} value={o.id}>
                          {label(o)}
                        </option>
                      ))}
                    </select>
                    {i > 0 && (
                      <button
                        aria-label={t('删除', 'Delete')}
                        onClick={() => {
                          reset()
                          arrange(segments.filter((_, j) => j !== i))
                        }}
                      >
                        <Trash2 />
                      </button>
                    )}
                  </div>
                ))}
                <button
                  disabled={!input}
                  onClick={() => {
                    reset()
                    arrange([
                      ...segments,
                      {
                        id: v.id,
                        start: +(
                          ((segments.at(-1)?.start ?? 0) + duration) /
                          2
                        ).toFixed(2),
                      },
                    ])
                  }}
                >
                  <Plus />
                  {t('拆分末段', 'Split last part')}
                </button>
              </section>
            )}
            <section className="editor">
              <div className="flex items-center gap-3">
                <Print name={v.id} />
                <div className="grow min-w-0">
                  <h2>
                    {label(v)} <em>{en ? v.zh : v.en}</em>
                  </h2>
                  <small>
                    {groupName(v.group)} · {v.rate / 1000} kHz ·{' '}
                    {v.center
                      ? v.center + ' Hz'
                      : t('音域未知', 'No reference')}{' '}
                    ·{' '}
                    {cached(v)
                      ? t('已缓存', 'Cached')
                      : t('待导入', 'Not cached')}
                  </small>
                </div>
                <button
                  className="auto"
                  disabled={!input}
                  onClick={() => convert(true)}
                >
                  <WandSparkles />
                  {t('自动调参', 'Auto tune')}
                </button>
              </div>
              <div className="pitch flex items-center gap-2">
                <b>{t('变调', 'Pitch')}</b>
                <button
                  aria-label={t('降低半音', 'Down one semitone')}
                  onClick={() => pitch(controls.pitch - 1)}
                >
                  <Minus />
                </button>
                <output>
                  {controls.pitch > 0 ? '+' : ''}
                  {controls.pitch} <em>st</em>
                </output>
                <button
                  aria-label={t('升高半音', 'Up one semitone')}
                  onClick={() => pitch(controls.pitch + 1)}
                >
                  <Plus />
                </button>
                <div className="grow" />
                {[-12, 0, 12].map((n, i) => (
                  <button
                    key={n}
                    aria-pressed={controls.pitch === n}
                    onClick={() => pitch(n)}
                  >
                    {['−12', '0', '+12'][i]}
                  </button>
                ))}
              </div>
              <Ruler value={controls.pitch} set={pitch} t={t} />
              <div className="knobs grid grid-cols-2 gap-x-8 gap-y-4">
                {params.slice(0, 2).map(([k, title, max, step]) => (
                  <Slider
                    key={k}
                    {...{ title, max, step }}
                    value={controls[k]}
                    set={(n) => update(k, n)}
                  />
                ))}
              </div>
              <details>
                <summary>
                  <SlidersHorizontal />
                  {t('高级参数', 'Advanced controls')}{' '}
                  <small>RMVPE · Float32</small>
                </summary>
                <p>
                  {v.group === 'local'
                    ? t('自导入声线', 'Imported model')
                    : t('社区声线', 'Community voice')}{' '}
                  · {v.encoder.includes('v1') ? 'RVC v1' : 'RVC v2'} ·{' '}
                  {v.center
                    ? v.center > 300
                      ? t('高声区', 'Upper register')
                      : v.center > 180
                        ? t('中声区', 'Middle register')
                        : t('低声区', 'Low register')
                    : t('无匹配音域', 'No matched reference')}{' '}
                  · {t('原生采样率', 'Native rate')} {v.rate} Hz
                </p>
                <p>
                  {t(
                    '基频锁定 RMVPE，默认检索率',
                    'F0 locked to RMVPE. Default retrieval',
                  )}{' '}
                  {v.index} · {v.encoder}
                </p>
                <div className="knobs grid grid-cols-2 gap-x-8 gap-y-4">
                  {params.slice(2).map(([k, title, max, step]) => (
                    <Slider
                      key={k}
                      {...{ title, max, step }}
                      value={controls[k]}
                      set={(n) => update(k, n)}
                    />
                  ))}
                </div>
                <small>
                  {t('已配置', 'Configured')} · OCTAVE_FIX · HARSH · BS.1770 ·
                  −1 dBTP
                </small>
              </details>
            </section>
            {stems && mode !== 0 && (
              <section className="mixer">
                <h2>{t('混音', 'Mix')}</h2>
                {levels.map((db, i) => (
                  <div key={i} className="flex items-center gap-4">
                    <Slider
                      title={i ? t('伴奏', 'Backing') : t('人声', 'Voice')}
                      min={-36}
                      max={12}
                      step={0.1}
                      value={db}
                      unit=" dB"
                      set={(x) => {
                        setLevels(levels.map((g, j) => (i === j ? x : g)))
                        changed(true)
                      }}
                    />
                    <button
                      aria-pressed={muted[i]}
                      onClick={() => {
                        mute(muted.map((m, j) => (i === j ? !m : m)))
                        changed(true)
                      }}
                    >
                      {t('静音', 'Mute')}
                    </button>
                  </div>
                ))}
                <button
                  onClick={() => {
                    setLevels([0, 0])
                    mute([false, false])
                    changed(true)
                  }}
                >
                  <RotateCcw />
                  {t('重置', 'Reset')}
                </button>
              </section>
            )}
          </fieldset>
          {!modal && feedback}
          <fieldset
            className="actions flex items-center gap-3"
            disabled={busy || !!record}
          >
            <button
              className="primary ts-button"
              disabled={!input}
              onClick={() => convert()}
            >
              <AudioWaveform />
              {t('开始本地变声', 'Convert locally')}
            </button>
            {['wav', 'mp3'].map((kind) => (
              <button
                key={kind}
                disabled={!result || stale}
                onClick={() =>
                  task('export', async () =>
                    save(
                      await run({ kind, track: result }),
                      'Vela-' + v.id + '.' + kind,
                    ),
                  )
                }
              >
                <Download />
                {kind.toUpperCase()}
              </button>
            ))}
          </fieldset>
        </main>
      </div>
      <dialog
        ref={dialog}
        onCancel={(e) => {
          if (busy) e.preventDefault()
        }}
        onClose={() => show('')}
      >
        <div className="flex items-center justify-between">
          <h2>
            {modal === 'groups'
              ? t('管理合集', 'Collections')
              : t('本地模型', 'Local models')}
          </h2>
          <button
            title={t('关闭', 'Close')}
            disabled={busy}
            onClick={() => show('')}
          >
            <X />
          </button>
        </div>
        {modal === 'groups' ? (
          <>
            <p>
              {label(v)} ·{' '}
              {t('选择要加入的合集', 'Choose lists for this voice')}
            </p>
            {Object.keys(groups).map((g) => (
              <button
                className="collection"
                key={g}
                aria-pressed={groups[g].includes(v.id)}
                onClick={() => toggle(v.id, g)}
              >
                {groups[g].includes(v.id) && <Check />}
                {g === '★' ? t('我的收藏', 'Favorites') : g}
              </button>
            ))}
            <form
              className="flex gap-2 mt-4"
              onSubmit={(e) => {
                e.preventDefault()
                setGroups({ ...groups, [title.trim()]: [v.id] })
                rename('')
              }}
            >
              <input
                className="grow"
                value={title}
                maxLength={28}
                onChange={(e) => rename(e.target.value)}
                placeholder={t('新合集名称', 'New list name')}
              />
              <button disabled={!title.trim() || title.trim() in groups}>
                <Plus />
                {t('创建', 'Create')}
              </button>
            </form>
          </>
        ) : (
          <fieldset disabled={busy} className="settings">
            <small>
              {t('推理后端', 'Execution provider')} · {provider}
            </small>
            <p>
              {t(
                '只导入你获准使用的模型。声线目录不含权重。',
                'Only use authorized models. No weights are bundled.',
              )}
            </p>
            <div className="flex gap-2 flex-wrap">
              <select
                aria-label="Import"
                value={Number(asNew)}
                onChange={(e) => newModel(!!+e.target.value)}
              >
                <option value="1">{t('新建声线', 'New voice')}</option>
                <option value="0">{label(v)}</option>
              </select>
              <select
                aria-label="Rate"
                disabled={!asNew}
                value={rate}
                onChange={(e) => setRate(+e.target.value)}
              >
                {[40000, 48000, 32000].map((r) => (
                  <option key={r} value={r}>
                    {r} Hz
                  </option>
                ))}
              </select>
              <select
                aria-label="HuBERT"
                disabled={!asNew}
                value={encoder}
                onChange={(e) => setEncoder(e.target.value)}
              >
                {bases
                  .filter((x) => x.startsWith('hubert'))
                  .map((x) => (
                    <option key={x}>{x}</option>
                  ))}
              </select>
            </div>
            <p>
              {t(
                '可导入基础模型、声线 ZIP，或同时选择声线 ONNX 与 retrieval.bin。',
                'Import base models, a voice ZIP, or select voice ONNX and retrieval.bin together.',
              )}
            </p>
            <input
              aria-label={t('导入模型', 'Import models')}
              type="file"
              accept=".onnx,.bin,.zip"
              multiple
              onChange={(e) => {
                const files = Array.from(e.target.files ?? [])
                e.target.value = ''
                if (files.length)
                  task('load', async () => {
                    let x = await importModels(files, v, rate, encoder, asNew)
                    if (x) select(x)
                    status(t('已导入', 'Imported'))
                  })
              }}
            />
            <button
              disabled={!cached(v)}
              onClick={() =>
                task('export', async () =>
                  save(await packageVoice(v), v.id + '.zip'),
                )
              }
            >
              <Download />
              {t('导出声线包', 'Export pack')} · {label(v)}
            </button>
            <label>
              {t(
                '可信静态镜像，留空仅使用本地文件',
                'Trusted static mirror, blank for local files only',
              )}
              <input
                type="url"
                placeholder="https://…"
                value={mirror}
                onChange={(e) => setMirror(e.target.value.trim())}
              />
            </label>
            <div className="flex gap-2 flex-wrap">
              <button
                disabled={!mirror}
                onClick={() =>
                  task('load', async () => {
                    await run({ kind: 'warm' })
                    status(t('预热完成', 'Ready'))
                  })
                }
              >
                {t('预热基础模型', 'Preload base models')}
              </button>
              <button
                disabled={!mirror}
                onClick={() =>
                  task('load', async () => {
                    await run({ kind: 'warm', keys: [modelKey(v), bookKey(v)] })
                    status(t('已缓存', 'Cached'))
                  })
                }
              >
                {t('缓存', 'Cache')} · {label(v)}
              </button>
            </div>
            <h3>
              {t('缓存', 'Storage')} · {(stats / 1048576).toFixed(2)} MiB
            </h3>
            <div className="files">
              {[...new Set([...bases, ...keys])].map((k) => (
                <small key={k}>
                  {k} ·{' '}
                  {keys.includes(k)
                    ? (
                        cache.items.find((x) => x.key === k)!.size / 1048576
                      ).toFixed(2) + ' MiB'
                    : '—'}
                </small>
              ))}
            </div>
            <label>
              {t(
                '滑到最右并确认清除模型和本地声线',
                'Slide right and confirm to erase models and local voices',
              )}
              <input
                type="range"
                min={0}
                max={100}
                value={confirm}
                onChange={(e) => slide(+e.target.value)}
              />
            </label>
            <button
              className="danger"
              disabled={confirm < 100 || !stats}
              onClick={() =>
                task('load', async () => {
                  await clear()
                  select(voices[0])
                  arrange([{ start: 0, id: voices[0].id }])
                  setGroups(
                    Object.fromEntries(
                      Object.entries(groups).map(([key, ids]) => [
                        key,
                        ids.filter((id) => !id.startsWith('local-')),
                      ]),
                    ),
                  )
                  slide(0)
                  status(t('缓存已清除', 'Cache cleared'))
                })
              }
            >
              <Trash2 />
              {t('确认清除', 'Confirm removal')}
            </button>
          </fieldset>
        )}
        {feedback}
      </dialog>
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
