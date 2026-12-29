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
import type { Voice as Model, Capture, VoiceStudioAdapter, Task } from '../contracts/engine'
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
import type { Run } from './Models'
import { MeterPanel } from './Inspector'
import { clamp } from '../engine/dsp'
const names = {
  quiet: ['低电平', 'Quiet'],
  mixed: ['可能含伴奏', 'Likely mixed'],
  speech: ['可能是语音', 'Likely speech'],
  vocal: ['可能是清唱', 'Likely vocal'],
}
type QuickProps = {
  session: Session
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
  example: () => void
  render: () => void
  busy: boolean
  preview: () => void
  deliver: () => void
  seek: (s: number) => void
  time: number
  demo: boolean
  playing: boolean
  play: () => void
}
export function Quick({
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
  example,
  render,
  busy,
  preview,
  deliver,
  seek,
  time,
  demo,
  playing,
  play,
}: QuickProps) {
  const { project: p, bounce: b } = session
  const en = useContext(English),
    t = useT(),
    s = c ? sourceOf(p, c) : undefined
  const isMulti = allClips(p).length > 1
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
                  '导入一段音频，选好声线，开始创作。',
                  'Start with audio, choose a voice and make it yours.',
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
          <section className={'hero panel ' + (s ? 'loaded' : '')}>
            <div className="stage-label">
              <span>01</span>
              {t('音频来源', 'Audio source')}
            </div>
            {!s ? (
              <>
                <Ribbon />
                <div className="hero-center">
                  <button
                    data-testid="import"
                    className="import-orb"
                    onClick={importAudio}
                    aria-label={t('选择音频文件', 'Choose audio file')}
                  >
                    <ArrowUpFromLine />
                  </button>
                  <h2>{t('把音频拖到这里', 'Drop audio here')}</h2>
                  <p>WAV · MP3 · FLAC · M4A · OGG</p>
                  <div className="row center">
                    <button className="primary" disabled={busy} onClick={importAudio}>
                      <FileAudio />
                      {t('选择音频', 'Choose audio')}
                    </button>
                    <Action className="soft" data-testid="record" disabled={busy} onClick={record}>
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
                      <div
                        className="wave-cursor"
                        style={{ left: 100 * clamp(time / (s.length / s.rate)) + '%' }}
                      />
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
                    <span>{t('输入类型', 'Input type')}</span>
                    <div className="segment">
                      {(['voice', 'song'] as const).map((m, i) => (
                        <button
                          key={m}
                          aria-pressed={c?.mode === m}
                          onClick={() =>
                            edit((q) => {
                              const clip = allClips(q).find((x) => c?.id === x.id)
                              if (clip) clip.mode = m
                            })
                          }
                        >
                          {i ? t('歌曲分离', 'Full song') : t('人声 / 干轨', 'Vocal')}
                        </button>
                      ))}
                    </div>
                  </div>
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
            </section>
            <section className="panel step">
              <div className="stage-label">
                <span>03</span>
                {t('生成作品', 'Render')}
              </div>
              <div className="generate-row">
                <button
                  className="primary"
                  data-testid="quick-render"
                  disabled={!s || busy}
                  onClick={() => (!v && !isMulti ? choose() : render())}
                >
                  <AudioLines />
                  {t('开始生成', 'Generate')}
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
                  ? Object.keys(c.controls).length
                    ? t('已应用手动调音', 'Manual controls')
                    : t('智能调音 · 原生采样率', 'Auto tune · Native rate')
                  : t('未选择声线，可保留原声混音', 'Select a voice or mix the original')}
              </small>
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
                  ? t('本地 RVC · 保留各轨原生结果', 'Local RVC · Native renders saved')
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
}: {
  e: VoiceStudioAdapter
  close: () => void
  finish: (b: AudioBuffer) => void
  issue: (e: unknown) => void
}) {
  const t = useT(),
    [capture, set] = useState<Capture>(),
    [state, level] = useState({ peak: 0, time: 0 }),
    [pause, paused] = useState(false),
    [done, ending] = useState(false)
  useEffect(() => {
    const ac = new AbortController()
    let handle: Capture | undefined
    e.recordMicrophone({ signal: ac.signal, onLevel: (peak, time) => level({ peak, time }) })
      .then((c) => {
        if (ac.signal.aborted) c.cancel()
        else {
          handle = c
          set(c)
        }
      })
      .catch((err) => {
        if (!ac.signal.aborted) {
          close()
          issue(err)
        }
      })
    return () => {
      ac.abort()
      handle?.cancel()
    }
  }, [])
  return (
    <Dialog title={t('录音', 'Recording')} close={close}>
      <div className="record-box">
        <span className={'record-mic ' + (pause ? 'paused' : '')}>
          <Mic />
        </span>
        <h2>{secondsText(state.time)}</h2>
        <progress value={Math.min(1, state.peak * 5)} max="1" />
        <p>
          {!capture
            ? t('请允许麦克风访问', 'Allow microphone access')
            : pause
              ? t('录音已暂停', 'Recording paused')
              : t('正在本机录音', 'Recording locally')}
        </p>
        <div className="row center">
          <button className="soft" onClick={close}>
            <Trash2Icon />
            {t('丢弃', 'Discard')}
          </button>
          <button
            className="soft"
            disabled={!capture || done}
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
            disabled={!capture || done || state.time <= 0}
            onClick={() => {
              ending(true)
              capture
                ?.stop()
                .then(finish)
                .catch((err) => {
                  close()
                  issue(err)
                })
            }}
          >
            <Square />
            {t('完成', 'Done')}
          </button>
        </div>
      </div>
    </Dialog>
  )
}
function Trash2Icon() {
  return <X />
}
