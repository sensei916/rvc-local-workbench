import { useContext, useEffect, useState } from 'react'
import {
  ArrowUpFromLine,
  Mic,
  AudioLines,
  Headphones,
  CheckCircle2,
  ChevronRight,
  SlidersHorizontal,
  Layers3,
  ShieldCheck,
  Clock3,
  FolderOpen,
  Play,
  Pause,
  RotateCcw,
  X,
  Square,
  FileAudio,
  ArrowRight,
  UsersRound,
  ArrowUpRight,
  Mic2,
  Download,
} from 'lucide-react'
import { English, useT, clock } from '../i18n'
import type { Summary } from '../engine/analysis/contour'
import type { Microphone, TakeDevice } from '../engine/runtime/take'
import type { Recording } from '../projects/takes'
import type { Voice as Model, VoiceStudioAdapter, Task } from '../contracts/engine'
import {
  allClips,
  lengthSeconds,
  sourceOf,
  type Source,
  type Session,
  type Clip,
} from '../timeline/model'
import {
  Action,
  VoiceDot,
  Ribbon,
  Slider,
  Wave,
  Dialog,
  secondsText,
  nameOf,
  sr,
  shortName,
  statusOf,
  type Page,
  type Edit,
} from './ui'
import { Recent } from './Delivery'
import { SpaceHint } from './SpaceHint'
import { FastSettings } from './FastSettings'
import type { Run } from './Models'
import { MeterPanel } from './Inspector'
import { WaveCursor } from './ClockView'
import { AuroraArt } from './AuroraArt'
import { Layer } from '../components/glass'
const names = {
  quiet: ['低电平', 'Quiet'],
  mixed: ['可能含伴奏', 'Likely mixed'],
  speech: ['可能是语音', 'Likely speech'],
  vocal: ['可能是清唱', 'Likely vocal'],
}
type QuickProps = {
  session: Session
  roster: Model[]
  summary?: Summary
  selected?: Clip
  voice?: Model
  items: Session[]
  edit: Edit
  open: (s: Session) => void
  go: (p: Page) => void
  record: () => void
  choose: () => void
  importAudio: () => void
  addBacking: () => void
  canUndo: boolean
  undo: () => void
  example: () => void
  render: () => void
  busy: boolean
  preview: () => void
  deliver: () => void
  seek: (s: number) => void
  demo: boolean
  playing: boolean
  play: () => void
}
export function Quick({
  timbres,
  roster,
  chooseTimbre,
  session,
  summary,
  selected: c,
  voice: v,
  items,
  edit,
  open,
  go,
  record,
  choose,
  importAudio,
  addBacking,
  canUndo,
  undo,
  example,
  render,
  busy,
  preview,
  deliver,
  seek,
  demo,
  playing,
  play,
}: QuickProps & { timbres: Model[]; chooseTimbre: (v: Model) => void }) {
  const { project: p, bounce: b } = session
  const en = useContext(English),
    t = useT(),
    s = c ? sourceOf(p, c) : undefined
  const isMulti = allClips(p).length > 1
  const hasBacking = p.tracks.some((l) => l.role === 'backing')
  const needsDry = c?.mode === 'song' && v?.group === 'Aurora'
  const setMode = (mode: 'song' | 'voice') =>
    edit((q) => {
      const clip = allClips(q).find((x) => c?.id === x.id)
      if (clip) clip.mode = mode
    })
  const hasColor = b?.raw.some((x) => x.voice.startsWith('aurora-'))
  const hasVoice = b?.raw.some((x) => !x.voice.startsWith('aurora-'))
  return (
    <div className="home">
      <div className="hero-title">
        <div>
          <h1>{s ? shortName(p.title) : t('快速翻唱', 'Quick cover')}</h1>
          <p>
            {s
              ? p.tracks.length +
                ' ' +
                t('条轨道', 'tracks') +
                '   ·   ' +
                secondsText(lengthSeconds(p)) +
                '   ·   ' +
                t('本机工程', 'Local project')
              : t(
                  '选音频、选声音，在本机生成试听。',
                  'Add audio, pick a voice and listen. Processed on this device.',
                )}
          </p>
        </div>
        {s ? (
          <button className="soft" onClick={() => go('studio')}>
            <SlidersHorizontal />
            {t('进入专业 Studio', 'Open Studio')}
            <ArrowUpRight />
          </button>
        ) : (
          <button className="text-btn" onClick={() => go('projects')}>
            <FolderOpen />
            {t('打开工程', 'Open project')}
          </button>
        )}
      </div>
      <div className="quick-grid">
        <div className="home-main">
          <section className={'hero panel ' + (s ? 'loaded' : 'empty-take')}>
            <div className="stage-label">
              <span>01</span>
              {t('音频来源', 'Audio source')}
            </div>
            {!s ? (
              <>
                <AuroraArt />
                <div className="hero-center">
                  <button
                    data-testid="import"
                    className="import-orb"
                    data-glass-host=""
                    disabled={busy}
                    onClick={importAudio}
                    aria-label={t('选择音频文件', 'Choose audio file')}
                  >
                    <Layer still clear backdrop=".empty-take" />
                    <ArrowUpFromLine />
                  </button>
                  <h2>{t('把音频拖到这里', 'Drop audio here')}</h2>
                  <p>WAV · MP3 · FLAC · M4A · OGG</p>
                  <div className="row center">
                    <button className="primary" disabled={busy} onClick={importAudio}>
                      <FileAudio />
                      {t('选择音频', 'Choose audio')}
                    </button>
                    <Action
                      className="soft"
                      data-testid="record"
                      disabled={busy}
                      onClick={record}
                      backdrop=".empty-take"
                    >
                      <Mic />
                      {t('录音', 'Record')}
                    </Action>
                  </div>
                </div>
                <button
                  className="example-link"
                  data-testid="signal"
                  disabled={busy}
                  onClick={example}
                >
                  <Play />
                  {t('试用合成元音示例', 'Try the synthetic vowel sample')}
                </button>
              </>
            ) : (
              <>
                <div className="hero-audio">
                  <div className="row">
                    <h2>{shortName(c!.name)}</h2>
                    <button className="mini" onClick={importAudio} disabled={busy}>
                      <RotateCcw />
                      {t('另开音频', 'New input')}
                    </button>
                  </div>
                  <div className="audio-meta">
                    <span>{sr(s.rate)}</span>
                    <span>{s.channels === 1 ? t('单声道', 'Mono') : t('立体声', 'Stereo')}</span>
                    <span>{secondsText(s.length / s.rate)}</span>
                    {demo && <span>{t('合成信号', 'Synthetic')}</span>}
                  </div>
                  <div className="wave-block">
                    <button
                      title={t('播放或暂停', 'Play or pause')}
                      className="play-main"
                      onClick={play}
                    >
                      {playing ? <Pause /> : <Play />}
                    </button>
                    <div
                      className="wave-area"
                      aria-label={t('原音波形', 'Input waveform')}
                      onPointerDown={(e) => {
                        const box = e.currentTarget.getBoundingClientRect()
                        seek((((e.clientX - box.left) / box.width) * s.length) / s.rate)
                      }}
                    >
                      <Wave summary={summary} source={s} />
                      <WaveCursor length={s.length / s.rate} />
                      {!summary && (
                        <small className="analyzing">{t('正在分析音频…', 'Analyzing…')}</small>
                      )}
                    </div>
                  </div>
                  <div className="wave-row">
                    <span>00:00</span>
                    <span>{clock(s.length / s.rate)}</span>
                  </div>
                  {summary && (
                    <div className="stats-strip">
                      <div>
                        <span>{t('输入判断', 'Input')}</span>
                        <b>{t(names[summary.kind][0], names[summary.kind][1])}</b>
                      </div>
                      <div>
                        <span>{t('综合响度', 'Loudness')}</span>
                        <b>{summary.report.lufs.toFixed(1)} LUFS</b>
                      </div>
                      <div>
                        <span>{t('估算音域', 'Est. range')}</span>
                        <b>
                          {summary.pitch.median
                            ? summary.pitch.low + '–' + summary.pitch.high + ' Hz'
                            : '—'}
                        </b>
                      </div>
                      <div>
                        <span>{t('样本峰值', 'Sample peak')}</span>
                        <b>
                          {(20 * Math.log10(Math.max(1e-9, summary.report.peak))).toFixed(1)} dB
                        </b>
                      </div>
                    </div>
                  )}
                  <div className="row type-choice">
                    <button
                      className="mini"
                      data-testid="quick-backing"
                      disabled={busy}
                      onClick={addBacking}
                    >
                      <Layers3 />
                      {hasBacking
                        ? t('另加伴奏', 'Add more backing')
                        : t('加独立伴奏', 'Add backing')}
                    </button>
                    <div className="segment">
                      {(['voice', 'song'] as const).map((m, i) => (
                        <button
                          key={m}
                          aria-pressed={c?.mode === m}
                          data-input={m}
                          onClick={() => setMode(m)}
                          disabled={busy}
                        >
                          {i ? t('歌曲分离', 'Full song') : t('人声 / 干轨', 'Vocal')}
                        </button>
                      ))}
                    </div>
                  </div>
                  {hasBacking && (
                    <small>
                      {t(
                        '独立伴奏已加入混音，可在自定义里调节。',
                        'A separate backing track is in the mix. Adjust it in Customize.',
                      )}
                    </small>
                  )}
                  {summary?.report.clipped && (
                    <small className="error">
                      {t(
                        '音频已接近削波，建议检查原始录音。',
                        'Near clipping. Check your source level.',
                      )}
                    </small>
                  )}
                </div>
              </>
            )}
          </section>
          <div className="quick-steps">
            <section className="panel step">
              <div className="stage-label">
                <span>02</span>
                {t('选择声线', 'Choose a voice')}
              </div>
              <button className="picked-voice" data-testid="pick" onClick={choose}>
                <VoiceDot v={v} large />
                <span>
                  <b>{v ? nameOf(v, en) : t('选择或导入声线', 'Select or import')}</b>
                  <small>
                    {v
                      ? sr(v.rate) + '  ·  ' + statusOf(v, t)
                      : t('本机 RVC · 私人模型', 'Local RVC · Private models')}
                  </small>
                </span>
                <ChevronRight />
              </button>
              <div className="palette-options">
                {timbres.map((m) => (
                  <button
                    data-tone={m.id}
                    key={m.id}
                    aria-pressed={v?.id === m.id}
                    onClick={() => chooseTimbre(m)}
                    disabled={busy}
                  >
                    <span>
                      <i aria-hidden />
                      {nameOf(m, en)}
                    </span>
                    <small>
                      {m.status?.verified
                        ? v?.id === m.id
                          ? t('已选', 'Selected')
                          : t('使用', 'Use')
                        : m.status?.reason === 'resume'
                          ? t('继续安装', 'Resume')
                          : t('安装', 'Install')}
                    </small>
                  </button>
                ))}
              </div>
              <small className="palette-caption">
                {t('原创合成音色 · 仅用于干声', 'Original timbres · Dry vocals')}
              </small>
            </section>
            <section className="panel step">
              <div className="stage-label">
                <span>03</span>
                {t('生成作品', 'Render')}
              </div>
              {c && (
                <FastSettings
                  key={c.id}
                  session={session}
                  c={c}
                  edit={edit}
                  v={v}
                  summary={summary}
                  canUndo={canUndo}
                  undo={undo}
                />
              )}
              {s && <SpaceHint p={p} voices={roster} />}
              <div className="generate-row">
                <button
                  className="primary"
                  data-testid="quick-render"
                  disabled={!s || busy || needsDry}
                  onClick={() => (!v && !isMulti ? choose() : render())}
                >
                  <AudioLines />
                  {!s
                    ? t('请先导入音频', 'Add audio first')
                    : !v && !isMulti
                      ? t('选择声线', 'Pick a voice')
                      : t('开始生成', 'Generate')}
                </button>
                <button
                  className="soft"
                  data-testid="preview"
                  disabled={!s || busy}
                  onClick={preview}
                >
                  <Headphones />
                  {t('试听', 'Preview')}
                </button>
              </div>
              <small>
                {c?.voice
                  ? c.voice.startsWith('aurora-')
                    ? c.mode === 'song'
                      ? t(
                          '此音色仅处理干声，请改选人声或更换声线。',
                          'Choose Vocal or switch voices for a full mix.',
                        )
                      : t('AFM1 · 合成音色 · 48 kHz', 'AFM1 · Synthetic timbre · 48 kHz')
                    : Object.keys(c.controls).length
                      ? t('已应用手动调音', 'Manual controls')
                      : t('智能调音 · 原生采样率', 'Auto tune · Native rate')
                  : t(
                      '未选声线，原声剪辑和混音可直接使用。',
                      'Select a voice or edit and mix the original',
                    )}
              </small>
              {needsDry && (
                <button
                  data-testid="use-dry-input"
                  className="text-btn"
                  disabled={busy}
                  onClick={() => setMode('voice')}
                >
                  {t('这是独立干声，切换到人声模式', 'This is an isolated vocal. Switch to Vocal')}
                  <ArrowRight />
                </button>
              )}
            </section>
          </div>
          {s && !c?.voice && (
            <div className="row quick-original">
              <span>{t('只想剪辑或混音？', 'Editing or mixing only?')}</span>
              <button
                className="text-btn"
                data-testid="mix-original"
                disabled={busy}
                onClick={render}
              >
                {t('生成原声混音', 'Mix original')}
                <ArrowRight />
              </button>
            </div>
          )}
        </div>
        <aside className="side-stack">
          {b ? (
            <section className="panel side-card success">
              <div className="row">
                <h3>
                  <CheckCircle2 />
                  {t('生成完成', 'Render complete')}
                </h3>
                <small>{sr(b.master.rate)}</small>
              </div>
              <MeterPanel b={b} />
              <button className="primary" data-testid="delivery" onClick={deliver}>
                <Download />
                {t('试听与导出', 'Listen & export')}
              </button>
              <small>
                {b.raw.length
                  ? hasColor
                    ? hasVoice
                      ? t('AFM1 + RVC · 保留各轨原生结果', 'AFM1 + RVC · Native renders saved')
                      : t(
                          'AFM1 · 合成音色 · 保留各轨原生结果',
                          'AFM1 · Synthetic timbre · Native renders saved',
                        )
                    : t('本地 RVC · 保留各轨原生结果', 'Local RVC · Native renders saved')
                  : t('原声混音 · 未执行换声', 'Original mix · No conversion')}
              </small>
            </section>
          ) : (
            <section className="panel side-card">
              <div className="row">
                <h3>
                  <Clock3 />
                  {t('最近工程', 'Recent projects')}
                </h3>
                <button className="text-btn" onClick={() => go('projects')}>
                  {t('全部', 'View all')}
                  <ChevronRight />
                </button>
              </div>
              {items.length ? (
                <Recent items={items.slice(0, 3)} open={open} />
              ) : (
                <button className="first-card" onClick={() => go('projects')}>
                  <span>
                    <FolderOpen />
                  </span>
                  <b>{t('还没有工程', 'No projects yet')}</b>
                  <small>
                    {t('导入后自动保存到这台设备', 'Autosaved on this device after import')}
                  </small>
                </button>
              )}
            </section>
          )}
          <section className="panel side-card guide">
            <h3>
              <Layers3 />
              {t('创作工具', 'Create more')}
            </h3>
            {(
              [
                [
                  'studio',
                  SlidersHorizontal,
                  t('专业 Studio', 'Studio'),
                  t('多轨剪辑、效果与母带', 'Timeline, effects & mastering'),
                ],
                [
                  'duet',
                  UsersRound,
                  t('多人合唱', 'Duet'),
                  t('分段接唱、和声与叠唱', 'Handoffs, layers & harmonies'),
                ],
                [
                  'speech',
                  Mic2,
                  t('语音工作台', 'Speech'),
                  t('本地朗读与麦克风录制', 'Local speech & recording'),
                ],
              ] as const
            ).map(([key, Glyph, title, detail]) => (
              <button className="guide-item" onClick={() => go(key)} key={key}>
                <span>
                  <Glyph />
                </span>
                <span>
                  <b>{title}</b>
                  <small>{detail}</small>
                </span>
                <ChevronRight />
              </button>
            ))}
          </section>
          <div className="local-foot">
            <ShieldCheck />
            <p>
              {t(
                '音频只留在本机。请仅处理你有权使用的声音与音乐。',
                'Audio stays on this device. Use only voices and music you have rights to.',
              )}
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}
export function Speech({
  e,
  run,
  record,
  accept,
  busy,
}: {
  e: VoiceStudioAdapter
  run: Run
  record: () => void
  accept: (s: AudioBuffer, name: string, kind: Source['kind'], task: Task) => Promise<void>
  busy: boolean
}) {
  const t = useT(),
    [text, write] = useState(''),
    [lang, language] = useState('cmn'),
    [voice, tone] = useState('f3'),
    [speed, tempo] = useState(160),
    [style, intonation] = useState(50)
  return (
    <section className="speech page-grid">
      <article className="panel import-card">
        <div className="row">
          <h2>{t('本地朗读', 'Local speech')}</h2>
          <small>eSpeak NG</small>
        </div>
        <p>
          {t(
            '用本机语音合成生成一条可编辑的旁白轨。',
            'Create an editable narration track on this device.',
          )}
        </p>
        <textarea
          aria-label={t('朗读文字', 'Speech text')}
          value={text}
          placeholder={t('写下你想要朗读的内容…', 'Write something to read aloud…')}
          maxLength={3000}
          onChange={(e) => write(e.target.value)}
        />
        <div className="row">
          <button
            className="text-btn"
            onClick={() =>
              write(
                t(
                  '窗外的雨停了，街角传来风铃的声音。',
                  'The rain has stopped. Wind chimes ring around the corner.',
                ),
              )
            }
          >
            {t('填入示例', 'Use sample text')}
          </button>
          <small>{text.length} / 3000</small>
        </div>
        <div className="fields">
          <label className="field">
            {t('语言', 'Language')}
            <select value={lang} onChange={(ev) => language(ev.target.value)}>
              {e.listTtsVoices().map((v) => (
                <option key={v.language} value={v.language}>
                  {v.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            {t('声调', 'Voice')}
            <select value={voice} onChange={(e) => tone(e.target.value)}>
              {['f1', 'f2', 'f3', 'f4', 'm1', 'm2', 'm3', 'm4'].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        </div>
        <Slider label={t('语速', 'Speed')} min={80} max={320} value={speed} set={tempo} />
        <Slider label={t('语调', 'Expression')} min={0} max={99} value={style} set={intonation} />
        <button
          className="primary"
          data-testid="speak"
          disabled={!text.trim() || busy}
          onClick={() =>
            run(
              async (task) =>
                accept(
                  await e.synthesizeLocalTts(text, {
                    ...task,
                    language: lang,
                    speed,
                    style,
                    voice,
                  }),
                  t('本地旁白', 'Narration') + ' · ' + lang,
                  'tts',
                  task,
                ),
              t('正在合成本机语音', 'Synthesizing speech'),
            )
          }
        >
          <AudioLines />
          {t('生成旁白轨', 'Create track')}
        </button>
      </article>
      <section className="panel speech-mic">
        <Ribbon />
        <div className="hero-center">
          <div className="import-orb">
            <Mic />
          </div>
          <h2>{t('录制你的声音', 'Record your voice')}</h2>
          <p>
            {t(
              '录音在本机完成，可暂停、续录或丢弃。',
              'Pause, resume or discard your local recording.',
            )}
          </p>
          <button className="primary" disabled={busy} onClick={record}>
            <Mic2 />
            {t('打开麦克风', 'Open microphone')}
          </button>
        </div>
      </section>
    </section>
  )
}
export function Recorder({
  e,
  close,
  finish,
  issue,
  saved,
}: {
  e: VoiceStudioAdapter
  close: () => void
  finish: (take: Recording) => void
  issue: (e: unknown) => void
  saved: () => void
}) {
  const t = useT()
  const [capture, set] = useState<TakeDevice>()
  const [state, level] = useState({ peak: 0, time: 0 })
  const [pause, paused] = useState(false),
    [done, ending] = useState(false)
  const [inputs, choices] = useState<Microphone[]>([]),
    [current, device] = useState('')
  const [wait, switching] = useState(false),
    [lost, disconnected] = useState(false),
    [problem, hint] = useState(false)
  useEffect(() => {
    const ac = new AbortController()
    const failed = (err: unknown) => {
      if (!ac.signal.aborted) {
        close()
        issue(err)
      }
    }
    if (!e.recordTake) {
      failed(Error('CAPTURE WORKLET'))
      return
    }
    e.recordTake({
      signal: ac.signal,
      onLevel: (peak, time) => level({ peak, time }),
      onInputs: (devices, id) => {
        choices(devices)
        device(id)
      },
      disconnected: () => {
        disconnected(true)
        paused(true)
      },
      failed,
    })
      .then((handle) => {
        if (ac.signal.aborted) void handle.finish().catch(() => {})
        else set(handle)
      })
      .catch(failed)
    return () => ac.abort()
  }, [])
  async function change(id: string) {
    if (!capture || wait || done) return
    switching(true)
    try {
      await capture.change(id)
      disconnected(false)
      hint(false)
    } catch {
      hint(true)
    } finally {
      switching(false)
    }
  }
  function stop(op: 'keep' | 'attach' | 'discard') {
    if (done) return
    if (!capture) {
      close()
      return
    }
    ending(true)
    void capture
      .finish(op === 'discard' || (op === 'keep' && !state.time))
      .then((draft) => {
        close()
        if (draft) {
          if (op === 'attach') finish(draft)
          else saved()
        }
      })
      .catch((err) => {
        close()
        issue(err)
      })
  }
  return (
    <Dialog title={t('录音', 'Recording')} close={() => stop('keep')}>
      <div className="record-box">
        <span className={'record-mic ' + (pause || !capture ? 'paused' : '')}>
          <Mic />
        </span>
        <h2>{secondsText(state.time)}</h2>
        <progress
          aria-label={t('录音电平', 'Input level')}
          value={pause ? 0 : Math.min(1, state.peak * 5)}
          max="1"
        />
        <p role="status">
          {done
            ? t('正在保存录音…', 'Saving the take…')
            : !capture
              ? t('请允许麦克风访问', 'Allow microphone access')
              : lost
                ? t(
                    '麦克风已断开，可保留已录部分或重新连接。',
                    'Microphone disconnected. Keep this take or reconnect.',
                  )
                : pause
                  ? t('录音已暂停', 'Recording paused')
                  : t('正在本机录音', 'Recording locally')}
        </p>
        {capture && (
          <label className="field">
            {t('输入设备', 'Input device')}
            <select
              data-testid="record-device"
              value={current}
              disabled={done || wait}
              onChange={(e) => void change(e.target.value)}
            >
              {!inputs.some((x) => x.id === current) && (
                <option value={current}>{t('当前麦克风', 'Current microphone')}</option>
              )}
              {inputs.map((x, i) => (
                <option value={x.id} key={x.id}>
                  {x.label || t('麦克风', 'Microphone') + ' ' + (i + 1)}
                </option>
              ))}
            </select>
          </label>
        )}
        {problem && (
          <small role="alert" className="error">
            {t(
              '切换失败。请检查设备和麦克风权限。',
              'Could not switch. Check the device and microphone permissions.',
            )}
          </small>
        )}
        {lost && (
          <button className="mini" disabled={wait || done} onClick={() => void change('')}>
            {t('重新连接默认输入', 'Reconnect default input')}
          </button>
        )}
        <small>
          {t(
            '录音分段存到本机。关闭窗口保留草稿，可从项目库恢复。',
            'Saved locally in packets. Closing keeps a draft in Projects.',
          )}
        </small>
        <div className="row center">
          <button
            className="soft"
            data-testid="discard-record"
            disabled={done}
            onClick={() => stop('discard')}
          >
            <X />
            {t('丢弃', 'Discard')}
          </button>
          <button
            className="soft"
            disabled={!capture || done || wait || lost}
            onClick={() => {
              pause ? capture?.resume() : capture?.pause()
              paused(!pause)
            }}
          >
            {pause ? <Play /> : <Pause />}
            {pause ? t('继续', 'Resume') : t('暂停', 'Pause')}
          </button>
          <button
            className="primary"
            data-testid="stop-record"
            disabled={!capture || done || wait || state.time <= 0}
            onClick={() => stop('attach')}
          >
            <Square />
            {t('完成', 'Done')}
          </button>
        </div>
        <button
          className="text-btn"
          disabled={!capture || done || wait || !state.time}
          data-testid="save-take"
          onClick={() => stop('keep')}
        >
          {t('仅保存录音草稿', 'Save as draft')}
        </button>
      </div>
    </Dialog>
  )
}
