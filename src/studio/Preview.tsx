import { useContext, useState } from 'react'
import { Check, Play, ArrowRight, Headphones, Pause } from 'lucide-react'
import { English, useT } from '../i18n'
import { approval, type RenderHooks } from '../jobs/graph'
import type { VoiceStudioAdapter, Voice, Render } from '../contracts/engine'
import type { Run } from './Models'
import { Dialog, Slider, Wave, nameOf, sr, secondsText } from './ui'
import { sourceOf, pitchPlan, type Project, type Clip } from '../timeline/model'
import type { Summary } from '../engine/analysis/contour'
import { clamp } from '../engine/dsp'
import { representative } from '../timeline/phrases'
import { matchLevels, readExcerpt } from '../workers/studio'
type Props = {
  p: Project
  c: Clip
  e: VoiceStudioAdapter
  voices: Voice[]
  summary?: Summary
  close: () => void
  run: Run
  approve: RenderHooks['approve']
  play: (audio: AudioBuffer) => void
  stop: () => void
  use: (id: string) => void
  busy: boolean
  playing: boolean
}
export function Preview({
  p,
  c,
  e,
  voices,
  summary,
  close,
  run,
  approve,
  play,
  stop,
  use,
  busy,
  playing,
}: Props) {
  const t = useT(),
    en = useContext(English),
    s = sourceOf(p, c)
  const a = c.from / s.rate,
    b = c.until / s.rate,
    duration = Math.min(10, b - a)
  const [start, at] = useState(() =>
    summary ? representative(summary.pitch, s, c, summary.report.bestStartSec) : a,
  )
  const allowed = voices.filter(
    (v) => v.status?.ready && !(c.mode === 'song' && v.id.startsWith('aurora-')),
  )
  const [selected, set] = useState<string[]>(
    c.voice && allowed.some((v) => v.id === c.voice) ? [c.voice] : [],
  )
  const [results, show] = useState<
    { audio: AudioBuffer; label: string; id: string; raw?: Render }[]
  >([])
  const [chosen, pick] = useState(0)
  const load = () =>
    run(
      async (task) => {
        stop()
        const first = Math.round(start * s.rate),
          n = Math.min(s.length - first, Math.round(duration * s.rate))
        const offset = Math.max(0, first - s.rate),
          end = Math.min(s.length, first + n + s.rate)
        const input = await readExcerpt(s, offset, end, task)
        const range = [(first - offset) / s.rate, (first + n - offset) / s.rate] as const
        const dry = new AudioBuffer({ length: n, sampleRate: s.rate, numberOfChannels: s.channels })
        for (let i = 0; i < s.channels; i++)
          dry
            .getChannelData(i)
            .set(input.getChannelData(i).subarray(first - offset, first - offset + n))
        const rows: Render[] = []
        if (selected.length) {
          const req = {
            ...task,
            input,
            modelId: selected[0],
            scene: c.scene,
            overrides: c.controls,
            previewRangeSec: range,
            pitchSteps: pitchPlan(c, s, first, first + n),
          }
          const keys = await approval(await e.inspectConversionAssets(req, c.mode, selected), {
            ...task,
            approve,
          })
          rows.push(
            ...(await e.auditionMultipleVoices({
              ...req,
              modelIds: selected,
              mode: c.mode,
              allowedModelDownloads: keys,
            })),
          )
        }
        const matched = await matchLevels([dry, ...rows.map((r) => r.audio)], task)
        const next = matched.map((audio, i) => ({
          audio,
          id: i ? selected[i - 1] : '',
          label: i
            ? String.fromCharCode(64 + i) +
              ' · ' +
              nameOf(
                voices.find((v) => v.id === selected[i - 1])!,
                en,
              )
            : t('原声', 'Dry'),
          raw: rows[i - 1],
        }))
        show(next)
        pick(selected.length ? 1 : 0)
        play(next[selected.length ? 1 : 0].audio)
      },
      t('生成等响度试听', 'Loudness-matching preview'),
    )
  return (
    <Dialog
      title={t('对比试听', 'Compare voices')}
      close={() => {
        stop()
        close()
      }}
      large
    >
      <div className="detail-stack">
        <div className="row">
          <h3>{s.name}</h3>
          <small>
            {secondsText(start)} — {secondsText(start + duration)}
          </small>
        </div>
        <div
          className="preview-wave"
          onPointerDown={(e) => {
            if (b - a <= duration) return
            const r = e.currentTarget.getBoundingClientRect()
            stop()
            show([])
            at(
              clamp(a + ((b - a) * (e.clientX - r.left)) / r.width - duration / 2, a, b - duration),
            )
          }}
        >
          <Wave summary={summary} source={s} from={c.from} until={c.until} />
          <div
            style={{
              left: (100 * (start - a)) / (b - a) + '%',
              width: (100 * duration) / (b - a) + '%',
            }}
          />
        </div>
        {b - a > 10 && (
          <Slider
            label={t('试听起点', 'Preview start')}
            min={a}
            max={b - duration}
            step={0.01}
            value={start}
            unit=" s"
            set={(v) => {
              stop()
              show([])
              at(v)
            }}
          />
        )}
        <p>
          {allowed.length
            ? t(
                '最多选三条声线，同一段音频等响度比较。只改变试听增益。',
                'Compare up to three voices on this excerpt. Matching affects monitoring gain only.',
              )
            : t(
                '还没有就绪的授权声线，可先试听原音。',
                'No authorized models are ready. Preview your original audio.',
              )}
        </p>
        {!!allowed.length && (
          <div className="filter-row">
            {allowed.map((v) => (
              <button
                className="mini"
                key={v.id}
                aria-pressed={selected.includes(v.id)}
                disabled={busy || (!selected.includes(v.id) && selected.length >= 3)}
                onClick={() => {
                  stop()
                  show([])
                  set(
                    selected.includes(v.id)
                      ? selected.filter((id) => id !== v.id)
                      : [...selected, v.id],
                  )
                }}
              >
                {nameOf(v, en)} · {sr(v.rate)}
              </button>
            ))}
          </div>
        )}
        <button className="primary" disabled={busy} data-testid="run-preview" onClick={load}>
          <Headphones />
          {t('试听', 'Preview')} {duration.toFixed(1)} s
        </button>
        {!!results.length && (
          <>
            <div className="filter-row">
              {results.map((r, i) => (
                <button
                  key={r.id}
                  className="mini"
                  aria-pressed={i === chosen}
                  onClick={() => {
                    if (i === chosen && playing) stop()
                    else {
                      pick(i)
                      play(r.audio)
                    }
                  }}
                >
                  {i === chosen && playing ? <Pause /> : <Play />}
                  {r.label}
                </button>
              ))}
            </div>
            {results[chosen]?.raw && (
              <>
                <small>
                  {sr(results[chosen].audio.sampleRate)} · {t('实际移调', 'Applied pitch')}{' '}
                  {results[chosen].raw?.params[results[chosen].id]?.pitch ?? 0} st
                </small>
                <button
                  className="soft"
                  disabled={busy}
                  onClick={() => {
                    stop()
                    use(results[chosen].id)
                  }}
                >
                  <Check />
                  {t('采用选中声线生成全长', 'Render full length with selection')}
                  <ArrowRight />
                </button>
              </>
            )}
          </>
        )}
      </div>
    </Dialog>
  )
}
