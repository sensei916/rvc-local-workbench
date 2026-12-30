import { levelRange, pitchRange, targetRange, vocalStyles } from './tuning'
import { useMemo, useState } from 'react'
import { SlidersHorizontal, Undo2 } from 'lucide-react'
import { useT } from '../i18n'
import type { Voice, Settings } from '../contracts/engine'
import { parameters, presets } from '../engine/analysis/doctor'
import { defaults } from '../engine/pitch'
import type { Summary } from '../engine/analysis/contour'
import { allClips, type Session, type Clip } from '../timeline/model'
import { Slider, Dialog, Toggle, type Edit } from './ui'

export function FastSettings({
  session,
  c,
  v,
  summary,
  edit,
  undo,
  canUndo,
}: {
  session: Session
  c: Clip
  v?: Voice
  summary?: Summary
  edit: Edit
  undo: () => void
  canUndo: boolean
}) {
  const t = useT()
  const [open, detail] = useState(false)
  const palette = c.voice.startsWith('aurora-')
  const clip = (fn: (x: Clip) => void, key?: string) =>
    edit((p) => {
      const x = allClips(p).find((x) => x.id === c.id)
      if (x) fn(x)
    }, key)
  const base = useMemo(() => {
    if (v && !palette)
      return parameters(
        summary?.pitch.hz ?? new Float32Array(),
        v,
        c.mode === 'song',
        c.scene,
        c.controls,
      ).controls
    return { ...defaults, ...presets[c.scene], ...c.controls }
  }, [v, palette, summary, c.mode, c.scene, c.controls])
  const rendered = session.bounce?.raw.filter((x) => x.voice === c.voice) ?? []
  const actual = rendered.length === 1 ? rendered[0].parameters[c.voice] : undefined
  const shown = actual ?? base
  const update = (k: keyof Settings, n: number) =>
    clip((x) => {
      x.controls[k] = n
      if (!v) x.tuneDry = true
    }, 'quick-' + k)
  const backing = session.project.tracks.find((x) => x.role === 'backing')
  const custom = Object.keys(c.controls).length > 0 || c.wet !== undefined || c.scene !== 'natural'
  const minimal = {
    pitch: 0,
    protect: 0.36,
    rmsMixRate: 1,
    ...(!palette
      ? { indexRate: 0.08, registerPitch: 0, registerAdaptation: 0, filterRadius: 0 }
      : {}),
  }
  const gentle =
    c.scene === 'subtle' &&
    Object.entries(minimal).every(([k, x]) => c.controls[k as keyof Settings] === x) &&
    c.wet === (c.mode === 'voice' ? 0.6 : 1)
  function recipe(subtle: boolean) {
    clip((x) => {
      x.scene = subtle ? 'subtle' : 'natural'
      x.controls = subtle ? { ...minimal } : {}
      if (subtle) x.wet = x.mode === 'voice' ? 0.6 : 1
      else delete x.wet
    })
  }
  return (
    <div className="quick-settings">
      <div className="segment">
        {v && (
          <>
            <button
              data-testid="recommended"
              aria-pressed={!custom}
              onClick={() => {
                if (custom) recipe(false)
              }}
            >
              {t('推荐', 'Suggested')}
            </button>
            <button
              data-testid="subtle"
              aria-pressed={gentle}
              onClick={() => {
                if (!gentle) recipe(true)
              }}
            >
              {t('原音尽量不动', 'Keep close')}
            </button>
          </>
        )}
        <button
          data-testid="customize"
          aria-pressed={custom && !gentle}
          onClick={() => detail(true)}
        >
          <SlidersHorizontal size={14} />
          {t('自定义', 'Customize')}
        </button>
      </div>
      <button
        className="mini undo-quick"
        title={t('撤销上次编辑', 'Undo last edit')}
        disabled={!canUndo}
        onClick={undo}
      >
        <Undo2 size={15} />
      </button>
      {open && (
        <Dialog title={t('调整与诊断', 'Settings & diagnostics')} large close={() => detail(false)}>
          <div className="quick-edit-grid">
            <div className="compose-stack">
              <div className="row">
                <h3>
                  {v
                    ? palette
                      ? t('合成音色', 'Synthetic timbre')
                      : 'RVC'
                    : t('原声', 'Original')}
                </h3>
                <button disabled={!canUndo} className="mini" onClick={undo}>
                  <Undo2 />
                  {t('撤销', 'Undo')}
                </button>
              </div>
              <small>
                {v && !palette && !actual
                  ? t(
                      '自动项是基于本段基频的估计。生成后显示模型实用值。',
                      'Automatic values use estimated F0. Rendering shows the applied values.',
                    )
                  : actual
                    ? t('本次生成参数', 'Applied to this render')
                    : t('当前片段参数', 'Current clip settings')}
              </small>
              {v && (
                <label className="field">
                  {t('处理风格', 'Treatment')}
                  <select
                    value={c.scene}
                    onChange={(e) => clip((x) => (x.scene = e.target.value as Clip['scene']))}
                  >
                    {vocalStyles.map(([value, zh]) => (
                      <option key={value} value={value}>
                        {t(zh, value)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <Slider
                label={t('移调', 'Transpose')}
                {...pitchRange}
                unit=" st"
                value={v || c.tuneDry ? shown.pitch : 0}
                set={(n) => update('pitch', n)}
              />
              {v && (
                <>
                  {c.mode === 'voice' && (
                    <Slider
                      label={t('换声湿度', 'Processed mix')}
                      value={(c.wet ?? 1) * 100}
                      min={0}
                      max={100}
                      unit="%"
                      set={(n) => clip((x) => (x.wet = n / 100), 'quick-wet')}
                    />
                  )}
                  <Slider
                    label={t('辅音保护', 'Protection')}
                    value={shown.protect}
                    min={0}
                    max={0.5}
                    step={0.01}
                    set={(n) => update('protect', n)}
                  />
                  <Slider
                    label={t('动态跟随', 'RMS blend')}
                    value={shown.rmsMixRate}
                    min={0}
                    max={1}
                    step={0.01}
                    set={(n) => update('rmsMixRate', n)}
                  />
                  {!palette && (
                    <>
                      <Slider
                        label={t('检索强度', 'Retrieval')}
                        value={shown.indexRate}
                        min={0}
                        max={1}
                        step={0.01}
                        set={(n) => update('indexRate', n)}
                      />
                      <Slider
                        label={t('音域适配', 'Adaptation')}
                        value={shown.registerAdaptation}
                        min={0}
                        max={1}
                        step={0.01}
                        set={(n) => update('registerAdaptation', n)}
                      />
                      <Slider
                        label={t('音域修正', 'Register shift')}
                        value={shown.registerPitch}
                        min={0}
                        max={1}
                        step={0.01}
                        set={(n) => update('registerPitch', n)}
                      />
                      <Slider
                        label={t('滤波半径', 'Filter radius')}
                        value={shown.filterRadius}
                        min={0}
                        max={7}
                        set={(n) => update('filterRadius', n)}
                      />
                    </>
                  )}
                </>
              )}
            </div>
            <div className="compose-stack">
              <h3>{t('电平与输出', 'Levels & output')}</h3>
              {summary && (
                <div className="note">
                  {t('低电平段', 'Quiet levels')} {summary.report.noiseFloorDb.toFixed(1)} dBFS ·{' '}
                  {t('有声比例', 'Voiced')} {(summary.pitch.voiced * 100).toFixed(0)}%
                  <br />
                  {summary.report.clipped
                    ? t(
                        '接近削波，建议重新录音。',
                        'Near clipping. Lower input gain and re-record.',
                      )
                    : summary.report.noiseFloorDb > -43 && !summary.report.isSong
                      ? t(
                          '低电平段偏响，检查环境噪声。',
                          'Quiet sections are loud. Check for background noise.',
                        )
                      : t('样本峰值留有余量。', 'Sample peaks have headroom.')}
                </div>
              )}
              <Slider
                label={t('片段增益', 'Clip gain')}
                value={c.gain}
                {...levelRange}
                unit=" dB"
                set={(v) => clip((x) => (x.gain = v), 'quick-gain')}
              />
              {v && !palette && c.mode === 'song' && (
                <>
                  <Toggle on={c.includeBacking} set={(v) => clip((x) => (x.includeBacking = v))}>
                    {t('保留分离的伴奏', 'Keep separated backing')}
                  </Toggle>
                  {c.includeBacking && (
                    <Slider
                      label={t('伴奏增益', 'Backing gain')}
                      value={c.backingDb}
                      {...levelRange}
                      unit=" dB"
                      set={(v) => clip((x) => (x.backingDb = v), 'quick-band')}
                    />
                  )}
                </>
              )}
              {backing && (
                <Slider
                  label={t('独立伴奏', 'Backing stem')}
                  value={backing.gain}
                  {...levelRange}
                  unit=" dB"
                  disabled={!!backing.automation?.gain.length}
                  set={(v) =>
                    edit((p) => (p.tracks.find((x) => x.id === backing.id)!.gain = v), 'quick-stem')
                  }
                />
              )}
              <Toggle
                on={session.project.master.normalize}
                set={(v) => edit((p) => (p.master.normalize = v))}
              >
                {t('响度归一', 'Normalize')}
              </Toggle>
              {session.project.master.normalize && (
                <Slider
                  label={t('目标响度', 'Target loudness')}
                  {...targetRange}
                  unit=" LUFS"
                  value={session.project.master.target}
                  set={(v) => edit((p) => (p.master.target = v), 'fast-lufs')}
                />
              )}
              <Toggle
                on={session.project.master.limit}
                set={(v) => edit((p) => (p.master.limit = v))}
              >
                {t('真峰限幅', 'True peak limiter')}
              </Toggle>
              {session.project.master.limit && (
                <Slider
                  label={t('真峰上限', 'True peak ceiling')}
                  min={-12}
                  max={0}
                  step={0.05}
                  unit=" dBTP"
                  value={session.project.master.ceiling ?? -1.05}
                  set={(v) => edit((p) => (p.master.ceiling = v), 'fast-limit')}
                />
              )}
              <button className="primary" onClick={() => detail(false)}>
                {t('完成', 'Done')}
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  )
}
