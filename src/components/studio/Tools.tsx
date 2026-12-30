import { MotionValue, Presence } from './motion'
import { useEffect, useState, useContext, useRef } from 'react'
import {
  Download,
  FolderPlus,
  Plus,
  Trash2,
  Play,
  RotateCcw,
  X,
} from 'lucide-react'
import { Glass, GlassSlideToConfirm, Slider, Tabs, Toggle } from '../glass'
import { English, useT, fmt } from '../../i18n'
import type {
  Voice,
  Settings,
  Task,
  Mode,
  Entry,
  Segment,
  Scene,
  Mix,
  Render,
} from '../../contracts/engine'
import { engine } from '../../adapters'
export function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob),
    a = document.createElement('a')
  a.href = url
  a.download = name
  a.hidden = true
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
export const quality =
  'Float32 · RMVPE · OCTAVE_FIX · HARSH · BS.1770 · −1 dBTP'
export type Run = (fn: (task: Task) => Promise<void>) => Promise<void>
type Props = {
  all: Voice[]
  voice: Voice
  run: Run
  refresh: () => Promise<void>
}
export function Models({
  all,
  voice,
  run,
  refresh,
  select,
  mirror,
  configure,
  demo,
  switchDemo,
  preload,
}: Props & {
  preload: () => void
  select: (v: string) => void
  mirror: string
  configure: (s: string) => void
  demo: boolean
  switchDemo: () => void
}) {
  const t = useT(),
    en = useContext(English)
  const [url, edit] = useState(mirror==='local'?'':mirror),
    [rate, sr] = useState(40000),
    [encoder, enc] = useState('hubert.onnx'),
    [rights,confirmRights]=useState(false),
    [id, pick] = useState(''),
    [items, cache] = useState<{ key: string; size: number }[]>([])
  const engineRef = engine()
  const load = async () => {
    cache((await engine().getCacheStatus()).items)
  }
  useEffect(() => {
    void load()
  }, [all])
  const c = engineRef.getCapabilities()
  return (
    <>
      <h3>{t('处理方式', 'Processing')}</h3>
      <Tabs
        items={[
          ['rvc', t('本地 RVC', 'Local RVC')],
          ['demo', t('演示模式', 'Demo')],
        ]}
        value={demo ? 'demo' : 'rvc'}
        onChange={(v) => {
          if ((v === 'demo') !== demo) switchDemo()
        }}
        label={t('引擎', 'Engine')}
      />
      <p>
        {demo
          ? t(
              '演示用合成提示音和本地移调，不代表角色音色。',
              'Demo uses chimes and pitch effects, not a trained voice.',
            )
          : t(
              '只使用获授权的模型和录音。只有明确获权的资源可在确认后下载，可能超过 1 GB。音频留在本机。',
              'Use authorized voices and recordings. First use may download over 1 GB. Audio stays on this device.',
            )}
      </p>
      <div className="readout">
        {c.backend} · {c.webgl ? 'WebGL2' : t('基础显示', 'Basic display')}
        <br />
        {quality}
      </div>
      <h3>{t('静态模型来源', 'Static model source')}</h3>
      <div className="line">
        <input
          aria-label={t('模型镜像', 'Mirror')}
          value={url}
          placeholder={t(
            '留空用默认配置，或填 HTTPS 地址',
            'Default settings or HTTPS URL',
          )}
          onChange={(e) => edit(e.target.value)}
        />
        <Glass onClick={() => configure(url.trim())}>
          {t('应用', 'Apply')}
        </Glass>
      </div>
      <Toggle
        label={t('仅用本地文件', 'Local files only')}
        on={mirror === 'local'}
        change={() => {
          configure(mirror === 'local' ? '' : 'local')
          edit('')
        }}
      />
      <p>
        {t(
          '镜像可见资源路径。设置镜像不会授予下载许可。历史声线请导入已获授权的文件。',
          'Mirrors see file paths. A mirror does not grant permission. Import licensed files for legacy voices.',
        )}
      </p>
      <h3>{t('导入声线与样片', 'Models and clips')}</h3>
      <label>
        {t('导入目标', 'Import target')}
        <select value={id} onChange={(e) => pick(e.target.value)}>
          <option value="">
            {t('新建声线或导入基础文件', 'New voice or base files')}
          </option>
          {all.map((v) => (
            <option key={v.id} value={v.id}>
              {en ? v.en : v.zh}
            </option>
          ))}
        </select>
      </label>
      {!id && (
        <div className="line motion-enter">
          <select
            aria-label={t('采样率', 'Sample rate')}
            value={rate}
            onChange={(e) => sr(+e.target.value)}
          >
            {[40000, 48000, 32000].map((r) => (
              <option key={r} value={r}>
                {r / 1000} kHz
              </option>
            ))}
          </select>
          <select
            aria-label={t('编码器', 'Encoder')}
            value={encoder}
            onChange={(e) => enc(e.target.value)}
          >
            {['hubert.onnx', 'hubert-base-japanese.onnx', 'hubert-v1.onnx'].map(
              (s) => (
                <option key={s}>{s}</option>
              ),
            )}
          </select>
        </div>
      )}
      <p>
        {t(
          '基础文件可直接多选。自定义声线需同时选择 ONNX 和 retrieval.bin，或使用 Vela ZIP。',
          'Choose base files, a Vela ZIP, or both voice ONNX and retrieval.bin.',
        )}
      </p>
      <label><input type="checkbox" checked={rights} onChange={e=>confirmRights(e.target.checked)}/>{t('我有权使用所选模型、训练来源和声音。仅在本机使用。','I have permission to use these files and voices locally.')}</label>
      <label className="file">
        {t('导入本地模型', 'Import local models')}
        <input
          type="file"
          multiple
          disabled={!rights} accept=".zip,.onnx,.bin"
          onChange={(e) => {
            const a = Array.from(e.target.files ?? [])
            e.target.value = ''
            if (a.length)
              void run(async () => {
                const v = await engineRef.importLocalModel(a, {
                  rate,
                  encoder,
                  modelId: id || undefined,rightsConfirmed:rights,
                })
                await refresh()
                if (v) select(v.id)
              })
          }}
        />
      </label>
      <h4>
        {t('当前声线', 'Current voice')} · {en ? voice.en : voice.zh}
      </h4>
      <div className="line">
        <Glass
          disabled={!voice.cached}
          onClick={() =>
            run(async () =>
              save(
                await engine().exportModelPackage(voice.id),
                voice.id + '.zip',
              ),
            )
          }
        >
          {t('导出模型包', 'Export pack')}
        </Glass>
        <label className="file">
          {t('设置 3 秒样片', 'Set 3s clip')}
          <input
            type="file"
            accept="audio/*"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file)
                void run(async (task) =>
                  engine().setPreviewAudio(
                    voice.id,
                    await engine().decodeAudio(file, task.signal),
                    task,
                  ),
                )
              e.target.value = ''
            }}
          />
        </label>
      </div>
      <h3>
        {t('模型缓存', 'Model cache')} ·{' '}
        {fmt(items.reduce((a, v) => a + v.size, 0))}
      </h3>
      <Glass
        disabled={mirror === 'local' || !engineRef.inspectBaseAssets}
        onClick={preload}
      >
        {t('下载基础模型', 'Download base models')}
      </Glass>
      <small>
        {mirror === 'local'
          ? t('仅用本地文件已开启。也可直接导入基础模型。', 'Local only is on. You can import base files directly.')
          : t('预检全部 5 项基础组件。缺少授权时请从 3.0 模型库导入来源清单，或选择自己的文件。', 'Checks all five base components. Supply an authorized manifest in Aurora Models or import your own files.')}
      </small>
      {items.map((x) => (
        <div key={x.key} className="pair">
          <span>{x.key}</span>
          <small>{fmt(x.size)}</small>
        </div>
      ))}
      {items.length > 0 && (
        <>
          <p>
            {t(
              '清理会移除本地模型、样片和自定义声线，保留历史成品。',
              'This removes models, clips and custom voices. History is kept.',
            )}
          </p>
          <GlassSlideToConfirm
            hint={false}
            onConfirm={async () => {
              await engine().clearCache()
              select('arona')
              await refresh()
            }}
            pendingLabel={t('清理中', 'Clearing')}
            successLabel={t('已清理', 'Removed')}
            errorLabel={t('请重试', 'Retry')}
          >
            {t('滑动清空缓存', 'Slide to clear')}
          </GlassSlideToConfirm>
        </>
      )}
    </>
  )
}
export function Collections({
  all,
  refresh,
  run,
  lists,
}: {
  all: Voice[]
  refresh: () => Promise<void>
  run: Run
  lists: { name: string; ids: string[] }[]
}) {
  const [name, set] = useState(''),
    [deleting, askDelete] = useState(''),
    [ids, change] = useState<string[]>([]),
    t = useT(),
    en = useContext(English)
  const deleteTrigger = useRef<HTMLButtonElement>(null)
  const nameField = useRef<HTMLInputElement>(null)
  const dismiss = () => {
    askDelete('')
    deleteTrigger.current?.focus({ preventScroll: true })
  }
  return (
    <>
      <div className="wrap">
        {lists
          .filter((v) => v.name !== '♥')
          .map((l) => (
            <button
              className="chip"
              key={l.name}
              aria-pressed={name === l.name}
              onClick={() => {
                set(l.name)
                change(l.ids)
              }}
            >
              {l.name}
            </button>
          ))}
      </div>
      <input
          ref={nameField}
        placeholder={t('输入合集名称', 'Collection name')}
        value={name}
        maxLength={80}
        onChange={(e) => set(e.target.value)}
      />
      <div className="line">
        <Glass
          disabled={!name.trim() || ['@', '♥'].includes(name.trim())}
          onClick={() =>
            run(async () => {
              await engine().setCollection(name, ids)
              await refresh()
            })
          }
        >
          <FolderPlus />
          {t('保存合集', 'Save list')} · {ids.length}
        </Glass>
        <button
          ref={deleteTrigger}
          aria-expanded={!!deleting}
          disabled={!lists.some((l) => l.name === name) || name === '♥'}
          onClick={() => askDelete(name)}
        >
          <Trash2 />
          {t('删除', 'Delete')}
        </button>
      </div>
      <Presence on={!!deleting}>
        {deleting && (
          <section className="confirmBox motion-enter" aria-label={t('确认删除合集', 'Confirm list deletion')}
            onKeyDown={(event) => {
              if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); dismiss() }
            }}>
            <strong>{t('删除这个合集？', 'Delete this list?')} · {deleting}</strong>
            <div className="line">
              <button type="button" autoFocus onClick={dismiss}>{t('取消', 'Cancel')}</button>
              <Glass onClick={() => {
                const target = deleting
                askDelete('')
                nameField.current?.focus({ preventScroll: true })
                void run(async () => {
                  await engine().setCollection(target, null)
                  set('')
                  change([])
                  await refresh()
                })
              }}>{t('确认删除', 'Delete list')}</Glass>
            </div>
          </section>
        )}
      </Presence>
      <div className="checks">
        {all.map((v) => (
          <label key={v.id}>
            <input
              type="checkbox"
              checked={ids.includes(v.id)}
              onChange={() =>
                change(
                  ids.includes(v.id)
                    ? ids.filter((x) => x !== v.id)
                    : [...ids, v.id],
                )
              }
            />
            {en ? v.en : v.zh}
          </label>
        ))}
      </div>
    </>
  )
}
export function History({
  run,
  restore,
  play,
  voices,
}: {
  run: Run
  restore: (e: Entry) => void
  play: (b: AudioBuffer) => void
  voices: Voice[]
}) {
  const [entries, set] = useState<Entry[]>([]),
    t = useT(),
    en = useContext(English)
  useEffect(() => {
    void engine().getHistory().then(set)
  }, [])
  return (
    <>
      <p>
        {t(
          '最近 10 次完整成品保存在此浏览器。原始录音不会随成品保存。',
          'The last 10 full renders stay in this browser. Original takes are not saved.',
        )}
      </p>
      {entries.length === 0 ? (
        <p>
          {t(
            '还没有成品。生成完整版后再来看看。',
            'Generate a full track to see it here.',
          )}
        </p>
      ) : (
        entries.map((e) => {
          const v = voices.find((v) => v.id === e.modelIds[0])
          return (
            <div key={e.id} className="historyRow motion-enter">
              <div>
                <strong>
                  {v ? (en ? v.en : v.zh) : e.modelIds[0]}{' '}
                  {e.mode.startsWith('demo') && t('· 演示', '· Demo')}
                </strong>
                <small>
                  {new Date(e.created).toLocaleString(en ? 'en-US' : 'zh-CN')}
                </small>
              </div>
              <button
                title={t('回放', 'Play')}
                onClick={() =>
                  run(async () => play(await engine().decodeAudio(e.audio)))
                }
              >
                <Play />
              </button>
              <button
                title={t('恢复设置', 'Restore settings')}
                disabled={!v}
                onClick={() => restore(e)}
              >
                <RotateCcw />
              </button>
              <button
                title={t('下载', 'Download')}
                onClick={() => save(e.audio, 'Vela-' + e.created + '.wav')}
              >
                <Download />
              </button>
            </div>
          )
        })
      )}
      {!!entries.length && (
        <GlassSlideToConfirm
          hint={false}
          pendingLabel={t('清理中', 'Clearing')}
          successLabel={t('已清理', 'Cleared')}
          onConfirm={async () => {
            await engine().clearHistory()
            set([])
          }}
        >
          {t('滑动清除历史', 'Slide to clear history')}
        </GlassSlideToConfirm>
      )}
    </>
  )
}
export function Advanced({
  all,
  voice,
  mode,
  setMode,
  settings,
  adjust,
  reset,
  duration,
  cues,
  setCues,
  fade,
  setFade,
  output,
  mix,
  remix,
  apply,
  dirty,
}: {
  all: Voice[]
  voice: Voice
  mode: Mode
  setMode: (v: Mode) => void
  settings: Settings
  adjust: (o: Partial<Settings>) => void
  reset: () => void
  duration: number
  cues: Segment[]
  setCues: (c: Segment[]) => void
  fade: number
  setFade: (v: number) => void
  output?: Render
  mix: Mix
  remix: (m: Mix) => void
  apply: () => void
  dirty: boolean
  scene: Scene
}) {
  const en = useContext(English),
    t = useT(),
    monitor = useRef<ReturnType<
      ReturnType<typeof engine>['createMonitor']
    > | null>(null),
    ctx = useRef<AudioContext | null>(null),
    [listening, listen] = useState(false)
  function stop() {
    monitor.current?.stop()
    monitor.current = null
    void ctx.current?.close()
    ctx.current = null
    listen(false)
  }
  useEffect(
    () => () => {
      monitor.current?.stop()
      void ctx.current?.close()
    },
    [],
  )
  useEffect(() => {
    monitor.current?.update(mix)
  }, [mix])
  function start() {
    if (!output) return
    const c = (ctx.current = new AudioContext())
    monitor.current = engine().createMonitor(c, output.stems)
    monitor.current.update(mix)
    monitor.current.start()
    listen(true)
  }
  return (
    <>
      <Tabs
        label={t('模式', 'Mode')}
        value={mode}
        onChange={setMode}
        items={[
          ['voice', t('语音', 'Voice')],
          ['song', t('翻唱', 'Song')],
          ['chorus', t('合唱', 'Chorus')],
        ]}
      />
      {mode === 'chorus' && (
        <>
          <h3 className="motion-enter">{t('合唱时间轴', 'Chorus timeline')}</h3>
          {duration ? (
            <>
              <div className="timeline motion-enter">
                {cues.map((c, i) => (
                  <span
                    key={i}
                    style={{
                      width:
                        (((cues[i + 1]?.start ?? duration) - c.start) /
                          duration) *
                          100 +
                        '%',
                    }}
                  >
                    {i + 1}
                  </span>
                ))}
              </div>
              {cues.map((s, i) => (
                <div className="line motion-enter" key={i}>
                  <input
                    aria-label={t('开始时间（秒）', 'Start (seconds)')}
                    type="number"
                    step=".1"
                    disabled={!i}
                    min={i ? cues[i - 1].start + 0.01 : 0}
                    max={(cues[i + 1]?.start ?? duration) - 0.01}
                    value={s.start}
                    onChange={(e) => {
                      const v = +e.target.value
                      if (
                        i &&
                        v > cues[i - 1].start &&
                        v < (cues[i + 1]?.start ?? duration)
                      )
                        setCues(
                          cues.map((c, j) =>
                            i === j ? { ...c, start: v } : c,
                          ),
                        )
                    }}
                  />
                  <small>s</small>
                  <select
                    aria-label={t('分段声线', 'Segment voice')}
                    value={s.id}
                    onChange={(e) =>
                      setCues(
                        cues.map((c, j) =>
                          i === j ? { ...c, id: e.target.value } : c,
                        ),
                      )
                    }
                  >
                    {all.map((v) => (
                      <option key={v.id} value={v.id}>
                        {en ? v.en : v.zh}
                      </option>
                    ))}
                  </select>
                  <button
                    aria-label={t('删除分段', 'Remove segment')}
                    disabled={!i}
                    onClick={() => setCues(cues.filter((_, j) => i !== j))}
                  >
                    <X />
                  </button>
                </div>
              ))}
              <Glass
                disabled={duration - cues.at(-1)!.start < 0.2}
                onClick={() =>
                  setCues([
                    ...cues,
                    {
                      id: voice.id,
                      start: +((duration + cues.at(-1)!.start) / 2).toFixed(2),
                    },
                  ])
                }
              >
                <Plus />
                {t('拆分末段', 'Split last')}
              </Glass>
              <Slider
                name={t('交叉淡化', 'Crossfade')}
                min={5}
                max={500}
                step={5}
                v={fade}
                unit=" ms"
                set={setFade}
              />
            </>
          ) : (
            <p>
              {t(
                '先添加声音，再安排分段。',
                'Add a source to arrange segments.',
              )}
            </p>
          )}
        </>
      )}
      <div className="pair">
        <h3>{t('声学参数', 'Acoustic settings')}</h3>
        <button onClick={reset}>
          <RotateCcw />
          {t('恢复预设', 'Reset preset')}
        </button>
      </div>
      {(
        [
          ['indexRate', t('特征检索率', 'Retrieval'), 1, 0.01],
          ['protect', t('辅音与呼吸保护', 'Consonants'), 0.5, 0.01],
          ['rmsMixRate', t('响度包络融合', 'Envelope mix'), 1, 0.01],
          ['filterRadius', t('中值滤波半径', 'Median radius'), 7, 1],
          ['registerAdaptation', t('音域适配', 'Register adaptation'), 1, 0.01],
          ['registerPitch', t('音域补偿', 'Register offset'), 1, 0.01],
        ] as const
      ).map(([k, label, max, step]) => (
        <Slider
          key={k}
          name={label}
          v={settings[k]}
          max={max}
          step={step}
          set={(v) => adjust({ [k]: v })}
        />
      ))}
      <div className="pair">
        <span>{t('基频算法', 'Pitch estimator')}</span>
        <strong>RMVPE · {t('锁定', 'Locked')}</strong>
      </div>
      {output && (
        <>
          <h3 className="motion-enter">{t('混音台', 'Mixer')}</h3>
          <Slider
            name={t('人声', 'Vocal')}
            min={-36}
            max={12}
            step={1}
            v={mix.vocalDb ?? 0}
            set={(v) => remix({ ...mix, vocalDb: v })}
            unit=" dB"
          />
          <Toggle
            label={t('人声静音', 'Mute vocal')}
            on={!!mix.muteVocal}
            change={() => remix({ ...mix, muteVocal: !mix.muteVocal })}
          />
          {!!output.stems.back.length && (
            <>
              <Slider
                name={t('伴奏', 'Backing')}
                min={-36}
                max={12}
                step={1}
                v={mix.backingDb ?? 0}
                set={(v) => remix({ ...mix, backingDb: v })}
                unit=" dB"
              />
              <Toggle
                label={t('伴奏静音', 'Mute backing')}
                on={!!mix.muteBacking}
                change={() => remix({ ...mix, muteBacking: !mix.muteBacking })}
              />
            </>
          )}
          <div className="line">
            <Glass onClick={listening ? stop : start}>
              <MotionValue value={listening}>{listening ? t('停止', 'Stop') : t('监听混音', 'Monitor')}</MotionValue>
            </Glass>
            <button onClick={() => remix({})}>{t('重置', 'Reset')}</button>
            <Glass
              disabled={!dirty}
              onClick={() => {
                stop()
                apply()
              }}
            >
              {t('应用并限幅', 'Apply mix')}
            </Glass>
          </div>
        </>
      )}
      <h3>{t('真实引擎处理链', 'RVC signal chain')}</h3>
      <div className="readout">
        {quality} · {voice.rate / 1000} kHz
      </div>
      <p>
        {t(
          '演示模式只模拟移调，不运行神经网络。',
          'Demo applies pitch effects without neural inference.',
        )}
      </p>
    </>
  )
}
