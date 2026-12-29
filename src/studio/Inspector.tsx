import { useContext, useLayoutEffect, useEffect, useRef, useState } from 'react'
import { Plus, Trash2, RotateCcw, Bookmark, Layers } from 'lucide-react'
import { English, useT } from '../i18n'
import type { Summary } from '../engine/analysis/contour'
import { clamp } from '../engine/dsp'
import {
  audioRoles,
  colors,
  uid,
  allClips,
  seconds,
  sourceOf,
  tick,
  duplicate,
  newLane,
  pitchOffset,
  type Project,
  type FX,
  type Effect,
  type Clip,
  type Lane,
  type Source,
  type Bounce,
} from '../timeline/model'
import { Slider, Toggle, NumberBox, statusOf, sr, nameOf, shortName, type Edit } from './ui'
import type { Voice, Scene, Settings } from '../contracts/engine'
const effects: [
  Effect,
  string,
  string,
  [keyof Omit<FX, 'on' | 'bypass'>, string, string, number, number, number, string][],
][] = [
  ['hp', '高通滤波', 'High pass', [['hp', '截止', 'Cutoff', 20, 500, 1, ' Hz']]],
  [
    'eq',
    '参数均衡',
    'Parametric EQ',
    [
      ['eqHz', '频率', 'Frequency', 50, 18000, 10, ' Hz'],
      ['eqDb', '增益', 'Gain', -15, 15, 0.1, ' dB'],
      ['eqQ', '带宽 Q', 'Q', 0.1, 12, 0.1, ''],
    ],
  ],
  ['deess', '去齿音', 'De-esser', [['deess', '强度', 'Amount', 0, 1, 0.01, '']]],
  ['compress', '压缩', 'Compressor', [['compress', '阈值', 'Threshold', -48, 0, 1, ' dB']]],
  ['gate', '降噪门', 'Noise gate', [['gate', '门限', 'Threshold', -80, -15, 1, ' dB']]],
  ['saturate', '饱和', 'Saturation', [['saturate', '驱动', 'Drive', 0, 1, 0.01, '']]],
  ['reverb', '空间混响', 'Room reverb', [['reverb', '湿声', 'Wet', 0, 1, 0.01, '']]],
  [
    'delay',
    '延时',
    'Delay',
    [
      ['delay', '湿声', 'Wet', 0, 1, 0.01, ''],
      ['delayMs', '时长', 'Time', 20, 1200, 5, ' ms'],
    ],
  ],
]
function Processor({
  fx,
  update,
}: {
  fx: FX
  update: (change: (f: FX) => void, group?: string) => void
}) {
  const t = useT()
  return (
    <div className="fx">
      <div className="row">
        <h4>{t('效果链', 'Effects')}</h4>
        <button
          className="mini"
          aria-pressed={fx.bypass}
          onClick={() => update((f) => (f.bypass = !f.bypass))}
        >
          {t('全部旁路', 'Bypass all')}
        </button>
      </div>
      {effects.map(([key, zh, en, params]) => (
        <div className="fx-item" key={key}>
          <Toggle
            on={fx.on.includes(key)}
            set={(v) => update((f) => (f.on = v ? [...f.on, key] : f.on.filter((k) => k !== key)))}
          >
            {t(zh, en)}
          </Toggle>
          {fx.on.includes(key) &&
            params.map(([k, zh, en, min, max, step, unit]) => (
              <Slider
                key={k}
                label={t(zh, en)}
                value={fx[k]}
                min={min}
                max={max}
                step={step}
                unit={unit}
                disabled={fx.bypass}
                set={(v) => update((f) => (f[k] = v), 'fx-' + k)}
              />
            ))}
        </div>
      ))}
    </div>
  )
}
function PitchEditor({
  s,
  c,
  summary,
  apply,
}: {
  s: Source
  c: Clip
  summary?: Summary
  apply: (f: (x: Clip) => void, key?: string) => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    t = useT(),
    pitch = summary?.pitch
  const [pos, index] = useState(0)
  const points = c.curve.filter((p) => p.sample >= c.from && p.sample <= c.until)
  const chosen = points[Math.min(pos, points.length - 1)]
  useLayoutEffect(() => {
    const el = canvas.current!,
      ctx = el.getContext('2d')!
    const draw = () => {
      const w = el.clientWidth,
        h = el.clientHeight
      el.width = 2 * w
      el.height = 2 * h
      ctx.scale(2, 2)
      if (w < 2) return
      for (let y = 1; y < 6; y++) {
        ctx.fillStyle = y === 3 ? '#8391ae77' : '#8391ae26'
        ctx.fillRect(0, (h * y) / 6, w, 1)
      }
      const toX = (a: number) => (w * (a - c.from)) / (c.until - c.from)
      if (pitch) {
        let last = -1,
          ly = 0
        for (let i = 0; i < pitch.hz.length; i++) {
          const sample = i * pitch.hop * s.rate
          if (sample < c.from || sample > c.until) continue
          const hz = pitch.hz[i],
            x = toX(sample)
          if (!hz) {
            last = -1
            continue
          }
          const y = h * clamp(0.5 - Math.log2(hz / (pitch.median || 220)) * 0.3, 0.05, 0.95)
          if (last >= 0) {
            ctx.strokeStyle = 'rgba(11,171,177,' + pitch.confidence[i] + ')'
            ctx.lineWidth = 1.7
            ctx.beginPath()
            ctx.moveTo(last, ly)
            ctx.lineTo(x, y)
            ctx.stroke()
          }
          last = x
          ly = y
        }
      }
      ctx.strokeStyle = '#9672f8'
      ctx.lineWidth = 2
      ctx.beginPath()
      for (let x = 0; x <= w; x++)
        ctx.lineTo(x, h * (0.5 - pitchOffset(c.curve, c.from + (x / w) * (c.until - c.from)) / 24))
      ctx.stroke()
      points.forEach((pt) => {
        ctx.fillStyle = pt === chosen ? '#f68b51' : '#8050ee'
        ctx.beginPath()
        ctx.arc(toX(pt.sample), h * (0.5 - pt.steps / 24), 4.5, 0, Math.PI * 2)
        ctx.fill()
      })
    }
    const ro = new ResizeObserver(draw)
    ro.observe(el)
    draw()
    return () => ro.disconnect()
  }, [pitch, c, pos])
  function add(sample: number, steps: number) {
    const corrected = clamp(Math.round(sample), c.from, c.until)
    const curve = c.curve
      .filter((p) => Math.abs(p.sample - corrected) > Math.max(1, s.rate * 0.005))
      .concat({ sample: corrected, steps: clamp(steps, -12, 12) })
      .sort((a, b) => a.sample - b.sample)
    apply((a) => (a.curve = curve))
    index(Math.max(0, curve.filter((x) => x.sample >= c.from && x.sample < corrected).length))
  }
  return (
    <div className="pitch-editor">
      <h4>{t('音高曲线', 'Pitch curve')}</h4>
      <canvas
        ref={canvas}
        aria-label={t('估算基频与可编辑移调曲线', 'Estimated pitch and bend curve')}
        onPointerDown={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          add(
            c.from + ((c.until - c.from) * (e.clientX - r.x)) / r.width,
            Math.round((0.5 - (e.clientY - r.y) / r.height) * 240) / 10,
          )
        }}
      />
      <small>
        {t(
          '青色为估算音高，深浅表示置信度。点按添加紫色弯音点。',
          'Teal shows estimated pitch and confidence. Tap to add a violet bend point.',
        )}
      </small>
      <div className="row">
        <button className="mini" onClick={() => add((c.from + c.until) / 2, 0)}>
          <Plus />
          {t('控制点', 'Point')}
        </button>
        <button
          className="mini"
          disabled={!points.length}
          onClick={() => apply((x) => (x.curve = []))}
        >
          {t('清除', 'Clear')}
        </button>
      </div>
      {chosen && (
        <>
          <select
            aria-label={t('选取控制点', 'Select point')}
            value={Math.min(pos, points.length - 1)}
            onChange={(e) => index(+e.target.value)}
          >
            {points.map((p, i) => (
              <option key={p.sample} value={i}>
                {((p.sample - c.from) / s.rate).toFixed(3)} s · {p.steps.toFixed(1)} st
              </option>
            ))}
          </select>
          <Slider
            label={t('弯音', 'Bend')}
            min={-12}
            max={12}
            step={0.1}
            value={chosen.steps}
            unit=" st"
            set={(v) =>
              apply((x) => {
                const p = x.curve.find((k) => k.sample === chosen.sample)
                if (p) p.steps = v
              }, 'bend')
            }
          />
          <button
            className="mini"
            onClick={() =>
              apply((x) => (x.curve = x.curve.filter((k) => k.sample !== chosen.sample)))
            }
          >
            {t('移除该点', 'Remove point')}
          </button>
        </>
      )}
      <Slider
        label={t('颤音深度', 'Vibrato')}
        min={0}
        max={1}
        step={0.01}
        unit=" st"
        value={c.vibrato}
        set={(v) => apply((a) => (a.vibrato = v), 'vibrato')}
      />
    </div>
  )
}
export function VoicePicker({
  voices,
  value,
  choose,
  open,
}: {
  voices: Voice[]
  value: string
  choose: (id: string) => void
  open: () => void
}) {
  const t = useT(),
    en = useContext(English)
  const available = voices.filter((v) => v.status?.ready || v.group === 'local' || v.id === value)
  return (
    <div className="voice-select">
      <select
        aria-label={t('片段声线', 'Clip voice')}
        value={value}
        onChange={(e) => (e.target.value === '+' ? open() : choose(e.target.value))}
      >
        <option value="">{t('原声 · 不换声', 'Original · No conversion')}</option>
        {available.map((v) => (
          <option key={v.id} value={v.id}>
            {nameOf(v, en)} · {sr(v.rate)}
            {v.status?.ready ? '' : ' · ' + statusOf(v, t)}
          </option>
        ))}
        <option value="+">{t('＋ 导入获权声线', '+ Import voice')}</option>
      </select>
    </div>
  )
}
type Props = {
  p: Project
  edit: Edit
  sel: string[]
  select: (ids: string[]) => void
  active: string
  activate: (id: string) => void
  voices: Voice[]
  open: () => void
  summary?: Summary
  bounce?: Bounce
  notice: (s: string) => void
}
export function Inspector({
  p,
  edit,
  sel,
  select,
  active,
  activate,
  voices,
  open,
  summary,
  bounce,
  notice,
}: Props) {
  const t = useT(),
    [tab, change] = useState<'clip' | 'track' | 'master'>('clip')
  const lane = p.tracks.find((l) => l.id === active) ?? p.tracks[0]
  const c = allClips(p).find((c) => sel[0] === c.id),
    s = c ? sourceOf(p, c) : undefined
  useEffect(() => {
    if (c) change('clip')
    else if (lane) change('track')
  }, [sel[0], active])
  const clips = (f: (x: Clip) => void, group?: string, one = false) =>
    edit((q) => {
      for (const x of allClips(q)) if (one ? x.id === sel[0] : sel.includes(x.id)) f(x)
    }, group)
  const track = (f: (x: Lane) => void, key?: string) =>
    edit((q) => {
      const a = q.tracks.find((l) => l.id === lane.id)
      if (a) f(a)
    }, key)
  const control = (key: keyof Settings, v: number) => clips((c) => (c.controls[key] = v), key)
  const roles = ['主唱', '伴奏', '和声', '复唱', '旁白', '乐器', '效果']
  function harmony() {
    if (!c) return
    let newId = '',
      lid = ''
    edit((q) => {
      const l = newLane(
        t('和声', 'Harmony') + ' ' + (p.tracks.length + 1),
        'harmony',
        q.tracks.length,
      )
      lid = l.id
      l.pan = 0.28
      l.gain = -6
      q.tracks.push(l)
      const newClip = duplicate(q, c.id, l.id)
      // The lead already carries the separated accompaniment.
      newClip.includeBacking = false
      if (newClip.voice) newClip.controls.pitch = clamp((c.controls.pitch ?? 0) + 4, -24, 24)
      else newClip.at += tick(0.028)
      newId = newClip.id
    })
    activate(lid)
    select([newId])
  }
  return (
    <aside className="panel inspector">
      <div className="segment">
        {(['clip', 'track', 'master'] as const).map((k, i) => (
          <button
            key={k}
            aria-pressed={tab === k}
            data-testid={'inspector-' + k}
            onClick={() => change(k)}
          >
            {t(['片段', '轨道', '母带'][i], ['Clip', 'Track', 'Master'][i])}
          </button>
        ))}
      </div>
      <div className="inspector-body" key={tab}>
        {tab === 'clip' &&
          (!c || !s ? (
            <p className="empty-copy">
              {t('在时间线上点选一个片段。', 'Select a clip on the timeline.')}
            </p>
          ) : (
            <>
              <div className="row">
                <h3>{sel.length > 1 ? sel.length + t(' 个片段', ' clips') : shortName(c.name)}</h3>
                <small>{sr(s.rate)}</small>
              </div>
              <VoicePicker
                voices={voices}
                value={c.voice}
                choose={(id) =>
                  clips((x) => {
                    x.voice = id
                    delete x.binding
                  })
                }
                open={open}
              />
              {!!c.voice && (
                <>
                  <Toggle
                    on={c.mode === 'song'}
                    set={(yes) => clips((x) => (x.mode = yes ? 'song' : 'voice'))}
                  >
                    {t('分离混合歌曲', 'Separate full mix')}
                  </Toggle>
                  {c.mode === 'song' && (
                    <>
                      <Toggle
                        on={c.includeBacking}
                        set={(yes) => clips((x) => (x.includeBacking = yes))}
                      >
                        {t('保留伴奏', 'Keep backing')}
                      </Toggle>
                      {c.includeBacking && (
                        <Slider
                          label={t('伴奏', 'Backing')}
                          min={-48}
                          max={12}
                          step={0.5}
                          unit=" dB"
                          value={c.backingDb}
                          set={(v) => clips((x) => (x.backingDb = v), 'backing')}
                        />
                      )}
                    </>
                  )}
                  <label className="field">
                    {t('智能调音风格', 'Auto tuning')}
                    <select
                      value={c.scene}
                      onChange={(e) => clips((x) => (x.scene = e.target.value as Scene))}
                    >
                      {['natural', 'smooth', 'subtle', 'song'].map((k, i) => (
                        <option key={k} value={k}>
                          {t(['自然', '柔和', '轻微', '翻唱'][i], k)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="row">
                    <small>
                      {Object.keys(c.controls).length
                        ? t('手动覆盖', 'Manual overrides')
                        : t('智能调音', 'Automatic')}
                    </small>
                    <button className="mini" onClick={() => clips((x) => (x.controls = {}))}>
                      {t('恢复智能', 'Reset auto')}
                    </button>
                  </div>
                  <Slider
                    label={t('移调', 'Transpose')}
                    value={c.controls.pitch ?? 0}
                    min={-24}
                    max={24}
                    unit=" st"
                    set={(v) => control('pitch', v)}
                  />
                  <Slider
                    label={t('检索强度', 'Retrieval')}
                    value={c.controls.indexRate ?? 0.35}
                    min={0}
                    max={1}
                    step={0.01}
                    set={(v) => control('indexRate', v)}
                  />
                  <Slider
                    label={t('辅音保护', 'Protection')}
                    value={c.controls.protect ?? 0.12}
                    min={0}
                    max={0.5}
                    step={0.01}
                    set={(v) => control('protect', v)}
                  />
                  <Slider
                    label={t('动态跟随', 'RMS blend')}
                    value={c.controls.rmsMixRate ?? 0.9}
                    min={0}
                    max={1}
                    step={0.01}
                    set={(v) => control('rmsMixRate', v)}
                  />
                  <details>
                    <summary>{t('音域与音色', 'Register')}</summary>
                    <Slider
                      label={t('音域适配', 'Adaptation')}
                      value={c.controls.registerAdaptation ?? 0.25}
                      min={0}
                      max={1}
                      step={0.01}
                      set={(v) => control('registerAdaptation', v)}
                    />
                    <Slider
                      label={t('音域修正', 'Register pitch')}
                      value={c.controls.registerPitch ?? 0}
                      min={0}
                      max={1}
                      step={0.01}
                      set={(v) => control('registerPitch', v)}
                    />
                    <Slider
                      label={t('滤波半径', 'Filter radius')}
                      value={c.controls.filterRadius ?? 1}
                      min={0}
                      max={7}
                      set={(v) => control('filterRadius', v)}
                    />
                  </details>
                  <details>
                    <summary>{t('编辑音高与颤音', 'Edit pitch & vibrato')}</summary>
                    <PitchEditor
                      s={s}
                      c={c}
                      summary={summary}
                      apply={(f, k) => clips(f, k, true)}
                    />
                  </details>
                  <div className="row">
                    <button
                      className="mini"
                      onClick={() => {
                        localStorage.setItem(
                          'vela.preset.2',
                          JSON.stringify({ controls: c.controls, scene: c.scene }),
                        )
                        notice(t('已记住调音参数', 'Tuning preset saved'))
                      }}
                    >
                      <Bookmark />
                      {t('存预设', 'Save preset')}
                    </button>
                    <button
                      className="mini"
                      onClick={() => {
                        const x = localStorage.getItem('vela.preset.2')
                        if (!x) return notice(t('请先保存预设', 'Save a preset first'))
                        const d = JSON.parse(x)
                        clips((z) => {
                          z.scene = d.scene
                          z.controls = structuredClone(d.controls)
                        })
                      }}
                    >
                      {t('套用预设', 'Apply')}
                    </button>
                  </div>
                </>
              )}
              <Slider
                label={t('片段增益', 'Clip gain')}
                value={c.gain}
                min={-48}
                max={18}
                step={0.5}
                unit=" dB"
                set={(v) => clips((x) => (x.gain = v), 'clipgain')}
              />
              <Slider
                label={t('速度 · 保持音高', 'Speed · preserve pitch')}
                value={c.speed}
                min={0.5}
                max={2}
                step={0.01}
                unit="×"
                set={(v) => clips((x) => (x.speed = v), 'speed')}
              />
              <div className="fields">
                <NumberBox
                  label={t('淡入 ms', 'Fade in ms')}
                  min={0}
                  max={30000}
                  value={c.fadeIn}
                  set={(v) => clips((x) => (x.fadeIn = v))}
                />
                <NumberBox
                  label={t('淡出 ms', 'Fade out ms')}
                  min={0}
                  max={30000}
                  value={c.fadeOut}
                  set={(v) => clips((x) => (x.fadeOut = v))}
                />
              </div>
              <NumberBox
                label={t('开始位置 · 秒', 'Start · seconds')}
                min={0}
                max={14399}
                value={seconds(c.at)}
                set={(v) => clips((x) => (x.at = tick(v)), undefined, true)}
              />
              <div className="fields">
                <NumberBox
                  label={t('源起点 s', 'Source in')}
                  min={0}
                  max={(c.until - 1) / s.rate}
                  value={c.from / s.rate}
                  set={(v) => clips((x) => (x.from = Math.round(v * s.rate)), undefined, true)}
                />
                <NumberBox
                  label={t('源终点 s', 'Source out')}
                  min={(c.from + 1) / s.rate}
                  max={s.length / s.rate}
                  value={c.until / s.rate}
                  set={(v) => clips((x) => (x.until = Math.round(v * s.rate)), undefined, true)}
                />
              </div>
              <div className="row">
                <button
                  className="mini"
                  onClick={() =>
                    clips(
                      (x) => {
                        x.from = 0
                        x.until = s.length
                      },
                      undefined,
                      true,
                    )
                  }
                >
                  <RotateCcw />
                  {t('恢复原长', 'Untrim')}
                </button>
                <button className="mini" onClick={harmony}>
                  <Layers />
                  {c.voice ? t('叠唱 +4', 'Harmony +4') : t('复唱 28 ms', 'Double 28 ms')}
                </button>
              </div>
              {summary && (
                <div className="note">
                  {t('估算音域', 'Estimated range')} · {summary.pitch.low}–{summary.pitch.high} Hz
                  <br />
                  {summary.report.lufs.toFixed(1)} LUFS · {s.length.toLocaleString()}{' '}
                  {t('样本', 'frames')}
                </div>
              )}
            </>
          ))}
        {tab === 'track' &&
          (!lane ? (
            <p>{t('先添加轨道', 'Add a track first')}</p>
          ) : (
            <>
              <input
                aria-label={t('轨道名', 'Track name')}
                value={lane.name}
                onChange={(e) => track((x) => (x.name = e.target.value.slice(0, 128)), 'trackname')}
              />
              <div className="colors">
                {colors.map((v, i) => (
                  <button
                    key={i}
                    aria-label={t('颜色', 'Color') + (i + 1)}
                    aria-pressed={i === lane.color}
                    style={{ background: v }}
                    onClick={() => track((x) => (x.color = i))}
                  />
                ))}
              </div>
              <select
                aria-label={t('轨道类型', 'Track type')}
                value={lane.role}
                onChange={(e) => track((x) => (x.role = e.target.value as Lane['role']))}
              >
                {audioRoles.map((r, i) => (
                  <option key={r} value={r}>
                    {t(roles[i], r)}
                  </option>
                ))}
              </select>
              <Slider
                label={t('音量', 'Gain')}
                value={lane.gain}
                min={-48}
                max={12}
                unit=" dB"
                step={0.5}
                set={(v) => track((x) => (x.gain = v), 'gain')}
              />
              <Slider
                label={t('声像', 'Pan')}
                value={lane.pan}
                min={-1}
                max={1}
                step={0.01}
                set={(v) => track((x) => (x.pan = v), 'pan')}
              />
              <Slider
                label={t('混响发送', 'Room send')}
                value={lane.send}
                min={0}
                max={1}
                step={0.01}
                set={(v) => track((x) => (x.send = v), 'send')}
              />
              <label className="field">
                {t('轨道编组', 'Group')}
                <select
                  value={lane.group}
                  onChange={(e) => {
                    const value = e.target.value
                    if (value === '+') {
                      edit((q) => {
                        const group = {
                          id: uid(),
                          name: t('组', 'Bus') + ' ' + (q.groups.length + 1),
                          gain: 0,
                          mute: false,
                        }
                        q.groups.push(group)
                        q.tracks.find((v) => v.id === lane.id)!.group = group.id
                      })
                    } else track((x) => (x.group = value))
                  }}
                >
                  <option value="">{t('无编组', 'None')}</option>
                  {p.groups.map((g) => (
                    <option value={g.id} key={g.id}>
                      {g.name}
                    </option>
                  ))}
                  <option value="+">{t('＋ 新组', '+ New bus')}</option>
                </select>
              </label>
              {lane.group && (
                <>
                  <Slider
                    label={t('组音量', 'Group gain')}
                    unit=" dB"
                    min={-48}
                    max={12}
                    step={0.5}
                    value={p.groups.find((g) => g.id === lane.group)!.gain}
                    set={(v) =>
                      edit((q) => (q.groups.find((g) => g.id === lane.group)!.gain = v), 'group')
                    }
                  />
                  <Toggle
                    on={p.groups.find((g) => g.id === lane.group)!.mute}
                    set={(v) => edit((q) => (q.groups.find((g) => g.id === lane.group)!.mute = v))}
                  >
                    {t('编组静音', 'Mute group')}
                  </Toggle>
                </>
              )}
              <Processor fx={lane.fx} update={(f, k) => track((x) => f(x.fx), k)} />
              <button
                className="danger text-btn"
                onClick={() => {
                  edit((q) => (q.tracks = q.tracks.filter((v) => v.id !== lane.id)))
                  activate('')
                  select([])
                }}
              >
                <Trash2 />
                {t('移除轨道', 'Remove track')}
              </button>
            </>
          ))}
        {tab === 'master' && (
          <>
            {bounce && <MeterPanel b={bounce} />}
            <label className="field">
              {t('母带采样率', 'Mix rate')}
              <select
                value={p.master.rate}
                onChange={(e) => edit((q) => (q.master.rate = +e.target.value))}
              >
                <option value={0}>{t('最高原生率', 'Highest native')}</option>
                {[32000, 40000, 44100, 48000, 88200, 96000, 192000].map((r) => (
                  <option key={r} value={r}>
                    {sr(r)}
                  </option>
                ))}
              </select>
            </label>
            <Toggle on={p.master.normalize} set={(v) => edit((q) => (q.master.normalize = v))}>
              {t('响度归一', 'Normalize')}
            </Toggle>
            {p.master.normalize && (
              <Slider
                label={t('目标响度', 'Target')}
                min={-30}
                max={-8}
                step={0.5}
                value={p.master.target}
                unit=" LUFS"
                set={(v) => edit((q) => (q.master.target = v), 'target')}
              />
            )}
            <Toggle on={p.master.limit} set={(v) => edit((q) => (q.master.limit = v))}>
              {t('真峰限幅 −1 dBTP', 'Limit −1 dBTP')}
            </Toggle>
            <div className="fields">
              <NumberBox
                label="BPM"
                value={p.bpm}
                min={30}
                max={300}
                step={1}
                set={(v) => edit((q) => (q.bpm = v))}
              />
              <NumberBox
                label={t('每小节拍数', 'Beats / bar')}
                value={p.meter}
                min={1}
                max={16}
                step={1}
                set={(v) => edit((q) => (q.meter = Math.round(v)))}
              />
            </div>
            <Processor fx={p.master.fx} update={(f, k) => edit((q) => f(q.master.fx), k)} />
          </>
        )}
      </div>
    </aside>
  )
}
export function MeterPanel({ b }: { b: Bounce }) {
  const t = useT(),
    m = b.meter
  return (
    <div className="meter">
      <div className="spectrum" aria-label={t('全曲抽样频谱', 'Sampled spectrum')}>
        {m.spectrum.map((x, i) => (
          <i key={i} style={{ height: clamp((x + 85) * 1.15, 2, 100) + '%' }} />
        ))}
      </div>
      <div className="meter-readouts">
        <span>
          <b>{m.lufs.toFixed(1)}</b>LUFS-I
        </span>
        <span>
          <b>{m.truePeak.toFixed(1)}</b>dBTP
        </span>
        <span>
          <b>{m.peak.toFixed(1)}</b>dBFS
        </span>
        <span>
          <b>{m.clips}</b>Clip
        </span>
      </div>
    </div>
  )
}
