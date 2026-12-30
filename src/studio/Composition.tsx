import { useContext, useState } from 'react'
import { usePlayTime } from './ClockView'
import { Layers, Plus } from 'lucide-react'
import { English, useT } from '../i18n'
import { seconds, tick, type Clip, type Project, type Lane } from '../timeline/model'
import { stack, align, sourceTime, type Part } from '../timeline/composition'
import { NumberBox, Slider, Toggle, nameOf, type Edit } from './ui'
import type { Voice } from '../contracts/engine'
import type { Summary } from '../engine/analysis/contour'

type Common = { p: Project; c: Clip; edit: Edit; select: (ids: string[]) => void }
export function Harmony({
  p,
  c,
  edit,
  voices,
  select,
  activate,
}: Common & { voices: Voice[]; activate: (id: string) => void }) {
  const t = useT(),
    en = useContext(English)
  const [rows, update] = useState<Part[]>([
    { voice: c.voice, delay: 28, interval: 0, pan: 0.28, gain: -6 },
  ])
  const valid = voices.filter(
    (v) => v.status?.ready && !(c.mode === 'song' && v.id.startsWith('aurora-')),
  )
  const missing = rows.some((r) =>
    r.voice ? !valid.find((v) => v.id === r.voice) : c.mode === 'song',
  )
  const base = c.controls.pitch ?? 0
  const invalid = rows.some(
    (r) => Math.abs(base + r.interval) > 24 || c.at + tick(r.delay / 1000) < 0,
  )
  function create() {
    let next: { lane: string; clip: string }[] = []
    edit((q) => {
      next = stack(q, c.id, rows, t('和声', 'Harmony'))
    })
    if (next.length) {
      activate(next[0].lane)
      select([next[0].clip])
    }
  }
  return (
    <details className="harmonies">
      <summary data-testid="open-harmony">{t('和声与复唱', 'Harmony & doubles')}</summary>
      <div className="compose-stack">
        <small>
          {t(
            '每个声部独立成轨。音程相对当前片段，0 为复唱。',
            'Separate tracks. Set intervals relative to this clip. Zero doubles the lead.',
          )}
        </small>
        <div className="segment">
          {[1, 2, 3].map((i) => (
            <button
              key={i}
              aria-pressed={rows.length === i}
              onClick={() =>
                update(
                  Array.from(
                    { length: i },
                    (_, j) =>
                      rows[j] ?? {
                        voice: c.voice,
                        delay: 12 + 11 * j,
                        interval: 0,
                        pan: j === 1 ? -0.36 : 0.54,
                        gain: -9,
                      },
                  ),
                )
              }
            >
              {i}
              {t(' 声部', ' parts')}
            </button>
          ))}
        </div>
        {rows.map((r, i) => {
          const patch = (v: Partial<Part>) =>
            update(rows.map((a, k) => (i === k ? { ...a, ...v } : a)))
          return (
            <div className="compose-stack" key={i}>
              <select
                value={r.voice}
                aria-label={t('和声音色', 'Part voice') + (i + 1)}
                onChange={(e) => patch({ voice: e.target.value })}
              >
                {c.mode !== 'song' && <option value="">{t('原声', 'Original')}</option>}
                {r.voice && !valid.some((v) => v.id === r.voice) && (
                  <option disabled value={r.voice}>
                    {t('需要安装声线', 'Install voice')}
                  </option>
                )}
                {valid.map((v) => (
                  <option key={v.id} value={v.id}>
                    {nameOf(v, en)}
                  </option>
                ))}
              </select>
              <div className="fields">
                <NumberBox
                  label={t('音程 st', 'Interval st')}
                  min={-24 - base}
                  max={24 - base}
                  step={0.1}
                  value={r.interval}
                  set={(interval) => patch({ interval })}
                />
                <NumberBox
                  label={t('偏移 ms', 'Offset ms')}
                  min={Math.max(-250, -seconds(c.at) * 1000)}
                  max={250}
                  step={1}
                  value={r.delay}
                  set={(delay) => patch({ delay })}
                />
              </div>
              <div className="fields">
                <NumberBox
                  label={t('声部 dB', 'Level dB')}
                  min={-48}
                  max={6}
                  step={0.5}
                  value={r.gain}
                  set={(gain) => patch({ gain })}
                />
                <NumberBox
                  label={t('声像 ±1', 'Pan ±1')}
                  min={-1}
                  max={1}
                  step={0.01}
                  value={r.pan}
                  set={(pan) => patch({ pan })}
                />
              </div>
            </div>
          )
        })}
        {missing && (
          <small>
            {t(
              '请先导入独立人声，或选用可分离歌曲的已安装声线。',
              'Use isolated vocals or an installed separation-capable voice.',
            )}
          </small>
        )}
        {invalid && <small>{t('检查音程和时间偏移。', 'Check intervals and offsets.')}</small>}
        <button
          className="soft"
          data-testid="add-harmony"
          disabled={invalid || missing || p.tracks.length + rows.length > 128}
          onClick={create}
        >
          <Layers />
          {t('创建声部', 'Create parts')}
        </button>
      </div>
    </details>
  )
}
export function Rhythm({ p, c, edit, select, summary }: Common & { summary?: Summary }) {
  const t = useT(),
    points = summary?.attacks.filter((a) => a >= c.from && a < c.until) ?? []
  const [index, pick] = useState(0),
    [target, choose] = useState('beat'),
    [elastic, stretch] = useState(false)
  const at = points[Math.min(points.length - 1, index)] ?? c.from,
    time = sourceTime(p, c, at)
  const beat = 60 / p.bpm
  const marker = p.markers.find((m) => m.id === target)
  const to = marker?.at ?? tick(Math.round(seconds(time) / beat) * beat)
  const drift = seconds(to - time) * 1000
  function apply() {
    let next: string | undefined
    edit((q) => {
      next = align(q, c.id, at, to, elastic)
    })
    if (next) select([next])
  }
  return (
    <details className="rhythm">
      <summary>{t('瞬态与节奏', 'Transient alignment')}</summary>
      <div className="compose-stack">
        <small>
          {points.length
            ? t('按能量上升检测。位置以工程时间显示。', 'Detected energy attacks in project time.')
            : t('没有明显瞬态，可对齐片段起点。', 'No clear attacks. Align the clip start.')}
        </small>
        {points.length > 0 && (
          <NumberBox
            label={t('瞬态', 'Attack') + ' / ' + points.length}
            min={1}
            max={points.length}
            step={1}
            value={Math.min(points.length, index + 1)}
            set={(v) => pick(Math.round(v) - 1)}
          />
        )}
        <select
          aria-label={t('对齐目标', 'Alignment target')}
          value={marker ? target : 'beat'}
          onChange={(e) => choose(e.target.value)}
        >
          <option value="beat">
            {t('最近节拍', 'Nearest beat')} · {p.bpm} BPM
          </option>
          {p.markers.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name} · {seconds(v.at).toFixed(3)} s
            </option>
          ))}
        </select>
        <Toggle on={elastic} set={stretch}>
          {t('弹性对齐，保持两端', 'Stretch, keep both ends')}
        </Toggle>
        <small>
          {seconds(time).toFixed(3)} → {seconds(to).toFixed(3)} s · {drift > 0 ? '+' : ''}
          {drift.toFixed(1)} ms
        </small>
        {elastic && (
          <small>
            {t(
              '按瞬态切成两段，分别保调伸缩 0.5–2×。',
              'Split at the transient and stretch each side by 0.5–2×.',
            )}
          </small>
        )}
        <button
          className="mini"
          disabled={time === to || !!c.locked}
          data-testid="align"
          onClick={apply}
        >
          {elastic ? t('切分并对齐', 'Split & align') : t('移动并对齐', 'Move & align')}
        </button>
      </div>
    </details>
  )
}
type TrackEdit = (fn: (l: Lane) => void, group?: string) => void
export function Automation({ lane, track }: { lane: Lane; track: TrackEdit }) {
  const t = useT(),
    [property, focus] = useState<'gain' | 'pan'>('gain'),
    [time, setTime] = useState<number>()
  const cursor = usePlayTime()
  const data = lane.automation?.[property] ?? [],
    at = tick(time ?? cursor),
    found = data.find((z) => z.at === at)
  const [amt, setAmt] = useState<number>()
  const g = property === 'gain',
    value = amt ?? found?.value ?? lane[property]
  function save() {
    track((l) => {
      const lines = (l.automation ??= { gain: [], pan: [] })
      const points = lines[property].filter((z) => z.at !== at)
      if (!points.length && at > 0 && !found) points.push({ at: 0, value: l[property] })
      points.push({ at, value })
      lines[property] = points.sort((a, b) => a.at - b.at)
    })
    setTime(seconds(at))
    setAmt(undefined)
  }
  const high = Math.max(1, at, ...data.map((z) => z.at))
  return (
    <details className="auto-lane">
      <summary data-testid="open-automation">
        {t('轨道自动化', 'Track automation')} ·{' '}
        {(lane.automation?.pan.length ?? 0) + (lane.automation?.gain.length ?? 0)}
      </summary>
      <div className="compose-stack">
        <div className="segment">
          {(['gain', 'pan'] as const).map((k, i) => (
            <button
              key={k}
              aria-pressed={property === k}
              onClick={() => {
                focus(k)
                setAmt(undefined)
              }}
            >
              {i ? t('声像', 'Pan') : t('增益', 'Gain')}
            </button>
          ))}
        </div>
        <svg
          className="auto-strip"
          viewBox="0 0 200 62"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M 0 31 H 200" stroke="var(--line)" />
          <polyline
            stroke="currentColor"
            strokeWidth="1.8"
            fill="none"
            points={data
              .map((z) =>
                [(200 * z.at) / high, g ? 2 + (58 * (24 - z.value)) / 96 : 31 - 29 * z.value].join(
                  ',',
                ),
              )
              .join(' ')}
          />
          {data.length < 256 &&
            data.map((z) => (
              <circle
                key={z.at}
                cx={(200 * z.at) / high}
                cy={g ? 2 + (58 * (24 - z.value)) / 96 : 31 - 29 * z.value}
                r="2.7"
                fill="currentColor"
              />
            ))}
          <path d={'M ' + (200 * at) / high + ' 0 v62'} stroke="var(--success)" />
        </svg>
        {data.length > 0 && (
          <select
            aria-label={t('已有自动化点', 'Saved automation')}
            value={found ? at : ''}
            onChange={(e) => {
              setTime(e.target.value === '' ? undefined : seconds(+e.target.value))
              setAmt(undefined)
            }}
          >
            <option value="">{t('跟随播放头', 'Follow cursor')}</option>
            {data.map((z) => (
              <option key={z.at} value={z.at}>
                {seconds(z.at).toFixed(3)} s · {z.value.toFixed(2)}
              </option>
            ))}
          </select>
        )}
        <NumberBox
          label={t('自动化位置 s', 'Automation time s')}
          value={seconds(at)}
          min={0}
          max={14400}
          step={0.001}
          set={(v) => {
            setTime(v)
            setAmt(undefined)
          }}
        />
        <Slider
          label={g ? t('自动化增益', 'Gain point') : t('自动化声像', 'Pan point')}
          min={g ? -72 : -1}
          max={g ? 24 : 1}
          value={value}
          unit={g ? ' dB' : ''}
          step={g ? 0.5 : 0.01}
          set={setAmt}
        />
        <div className="row">
          <button
            className="mini"
            onClick={() => {
              setTime(undefined)
              setAmt(undefined)
            }}
          >
            {t('播放头', 'Cursor')}
          </button>
          <button className="mini" data-testid="write-automation" onClick={save}>
            <Plus />
            {found ? t('写入', 'Write') : t('添加', 'Add')}
          </button>
          <button
            className="mini"
            disabled={!found}
            onClick={() =>
              track((l) => {
                l.automation![property] = data.filter((z) => z.at !== at)
              })
            }
          >
            {t('移除', 'Remove')}
          </button>
        </div>
        {data.length > 0 && (
          <>
            <small>
              {t(
                '自动化值覆盖该旋钮，点间线性插值。',
                'Automation replaces this fader and interpolates linearly.',
              )}
            </small>
            <button
              className="mini"
              onClick={() =>
                track((l) => {
                  l.automation![property] = []
                })
              }
            >
              {t('清除此条自动化', 'Clear this envelope')}
            </button>
          </>
        )}
      </div>
    </details>
  )
}
