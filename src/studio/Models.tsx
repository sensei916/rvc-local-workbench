import { useContext, useEffect, useState, type ReactNode } from 'react'
import {
  Check,
  HardDrive,
  Search,
  Import,
  Download,
  Trash2,
  ShieldCheck,
  Plus,
  LockKeyhole,
  ChevronRight,
  Heart,
  CloudOff,
} from 'lucide-react'
import sizes from '../engine/assets/sizes.json'
import { PersonalTags, ResourceUse, dependencies, useFacets } from './ModelFacets'
import { isPalette } from '../engine/palette/registry'
import { canLegacyInstall } from '../engine/assets/legacy-install'
import { paimon, isPaimon, matchesPaimon } from '../engine/assets/paimon'
const installable = (v: Voice) => !!v.status?.downloadable || (!v.status?.installed && (canLegacyInstall(v) || isPaimon(v)))
import { English, useT, fmt } from '../i18n'
import { catalog, type Permit } from '../engine/assets/authorization'
import type { Task, VoiceStudioAdapter, Voice } from '../contracts/engine'
import { storageInfo, clearFeatures, eraseDerived } from '../projects/store'
import { sr, Icon, Toggle, nameOf, VoiceDot, statusOf, download, safeName } from './ui'
export type Run = (job: (opts: Task) => Promise<void>, label?: string) => Promise<void>
export type BaseProps = {
  voices: Voice[]
  favorites: string[]
  favorite: (id: string) => void
  pick: (id: string) => void
  selected: string
  inspect: (v: Voice) => void
  install: (v: Voice) => void
}
export function Shelf({
  voices,
  selected,
  pick,
  inspect,
  install,
  favorites,
  favorite,
  open,
  drawers,
}: BaseProps & { open: () => void; drawers?: ReactNode[] }) {
  const [drawer, switchTo] = useState(0)
  const [query, search] = useState(''),
    [filter, set] = useState(0),
    t = useT(),
    en = useContext(English)
  const list = voices.filter(
    (v) =>
      (!filter || (filter === 1 ? v.status?.installed : favorites.includes(v.id))) &&
      match(v, query),
  )
  return (
    <aside className="panel shelf">
      {drawers && (
        <div className="segment cabinet">
          {[t('声音', 'Voice'), t('素材', 'Media'), t('工程', 'Projects')].map((title, i) => (
            <button data-drawer={i} aria-pressed={drawer === i} key={i} onClick={() => switchTo(i)}>
              {title}
            </button>
          ))}
        </div>
      )}
      {drawers && drawer ? (
        drawers[drawer - 1]
      ) : (
        <>
          <div className="row">
            <h3>
              {t('声线库', 'Voices')} <small>{voices.length}</small>
            </h3>
            <Icon title={t('导入模型', 'Import models')} onClick={open}>
              <Plus />
            </Icon>
          </div>
          <label className="search">
            <Search />
            <input
              placeholder={t('搜索声线或分组', 'Voice or collection')}
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <div className="segment">
            {[t('全部', 'All'), t('本机', 'Local'), t('收藏', 'Saved')].map((n, i) => (
              <button key={i} onClick={() => set(i)} aria-pressed={filter === i}>
                {n}
              </button>
            ))}
          </div>
          {!voices.some((v) => v.status?.ready) && (
            <button className="soft add-licensed" onClick={open}>
              <Import />
              {t('导入获权声线', 'Import licensed voice')}
            </button>
          )}
          <div className="shelf-list">
            {!query && !filter && (
              <button
                className="lib-entry original"
                aria-pressed={!selected}
                onClick={() => pick('')}
              >
                <VoiceDot />
                <span>
                  <b>{t('原声轨', 'Original')}</b>
                  <small>{t('剪辑与混音', 'Edit & mix')}</small>
                </span>
              </button>
            )}
            {list.map((v) => (
              <div className="shelf-row" key={v.id}>
                <button
                  className="lib-entry"
                  data-voice={v.id}
                  aria-pressed={v.id === selected}
                  onClick={() => (v.status?.installed ? pick(v.id) : installable(v) ? install(v) : inspect(v))}
                >
                  <VoiceDot v={v} />
                  <span>
                    <b>{nameOf(v, en)}</b>
                    <small>
                      {Math.round(v.rate / 1000)}k · {statusOf(v, t)}
                    </small>
                  </span>
                </button>
                {installable(v) && (
                  <button
                    className="mini install-action"
                    data-install={v.id}
                    onClick={() => install(v)}
                  >
                    {v.status?.reason === 'resume' ? t('继续', 'Resume') : t('下载', 'Download')}
                  </button>
                )}
                <Icon
                  title={t('收藏', 'Favorite') + ' ' + nameOf(v, en)}
                  kind="favorite"
                  aria-pressed={favorites.includes(v.id)}
                  onClick={() => favorite(v.id)}
                >
                  <Heart />
                </Icon>
              </div>
            ))}
            {!!query && !filter && matchesPaimon(query) && !voices.some(isPaimon) && (
              <button className="lib-entry" data-testid="paimon-community-shelf" onClick={open}>
                <VoiceDot />
                <span><b>{t('派蒙（中文）', 'Paimon CN')}</b><small>{t('原神 · 导入兼容包', 'Genshin · Import pack')}</small></span>
              </button>
            )}
            {!list.length && (!query || !matchesPaimon(query) || voices.some(isPaimon) || !!filter) && (
              <p className="empty-copy">{t('这个列表还是空的。', 'This list is empty.')}</p>
            )}
          </div>
          <button className="shelf-link" onClick={open}>
            <HardDrive />
            {t('管理模型与许可', 'Models & rights')}
            <ChevronRight />
          </button>
        </>
      )}
    </aside>
  )
}
function match(v: Voice, q: string) {
  return [v.zh, v.en, v.id, v.group, ...(catalog.get(v.id)?.aliases ?? [])]
    .join(' ')
    .toLowerCase()
    .includes(q.trim().toLowerCase())
}
export function ModelDetail({
  v,
  apply,
  install,
  importFiles,
  e,
  run,
  remove,
  confirm,
  favorites,
  favorite,
}: Pick<BaseProps, 'favorites' | 'favorite' | 'install'> & {
  v: Voice
  apply: () => void
  importFiles: () => void
  e: VoiceStudioAdapter
  run: Run
  remove: (v: Voice) => void
  confirm: () => void
}) {
  const en = useContext(English),
    t = useT(),
    entry = catalog.get(v.id),
    spec = e.describeModel?.(v),
    size = sizes[v.id as keyof typeof sizes]
  if (isPalette(v.id) && spec)
    return (
      <div className="detail-stack original-model">
        <div className="row model-ident">
          <VoiceDot v={v} large />
          <div>
            <h2>{nameOf(v, en)}</h2>
            <p>{statusOf(v, t)} · AFM1</p>
          </div>
          <Icon
            title={t('收藏', 'Favorite')}
            kind="favorite"
            aria-pressed={favorites.includes(v.id)}
            onClick={() => favorite(v.id)}
          >
            <Heart />
          </Icon>
        </div>
        <p>
          {v.id === 'aurora-lumen'
            ? t('向上移动共振峰，提亮人声。', 'Raised formants for a lighter vocal tone.')
            : t('向下移动共振峰，增加中低频厚度。', 'Lower formants for a warmer, fuller voice.')}
        </p>
        <div className="status-note">
          <ShieldCheck />
          <div>
            <strong>{t('原创合成音色 · 仅干声', 'Original timbre · Dry vocals only')}</strong>
            <p>
              {t(
                '用数学合成的声道数据训练，不指定目标说话人。独立运行，不含角色录音、RVC 或伴奏分离。',
                'Trained on synthetic vocal-tract data. No target speaker. No character samples, RVC or separation.',
              )}
            </p>
          </div>
        </div>
        <PersonalTags v={v} />
        <dl className="data-grid">
          <dt>{t('资源', 'Download')}</dt>
          <dd>
            {fmt(spec.bytes!)} · {spec.parts} {t('块', 'blocks')}
          </dd>
          <dt>{t('计算', 'Runtime')}</dt>
          <dd>CPU · FP32 · 48 kHz</dd>
          <dt>{t('网络', 'Network')}</dt>
          <dd>{v.encoder} · tanh</dd>
          <dt>{t('估算增量内存', 'Est. additional memory')}</dt>
          <dd>
            ≈ {spec.estimateMiB} MiB / {t('短段', 'short clip')}
          </dd>
          <dt>{t('本机试算', 'Trial')}</dt>
          <dd>
            {v.status?.verified
              ? t('已通过 · 38,400 帧', 'Passed · 38,400 frames')
              : t('安装后自动试算', 'Automatic after install')}
          </dd>
          <dt>SHA-256</dt>
          <dd className="digest">{v.hash}</dd>
        </dl>
        <div className="row wrap">
          {v.status?.verified ? (
            <>
              <button className="primary" onClick={apply}>
                <Check />
                {t('使用这个音色', 'Use this timbre')}
              </button>
              <button
                className="soft"
                onClick={() =>
                  void run(async () => download(await e.exportModelPackage(v.id), v.id + '.afm'))
                }
              >
                <Download />
                AFM
              </button>
              <button className="soft danger" onClick={() => remove(v)}>
                <Trash2 />
                {t('移除', 'Remove')}
              </button>
            </>
          ) : (
            <button className="primary" data-install={v.id} onClick={() => install(v)}>
              <Download />
              {v.status?.reason === 'resume'
                ? t('继续安装', 'Resume install')
                : t('安装并试算', 'Install & test')}
            </button>
          )}
          <a href="./licenses/AFM1-NOTES.md" target="_blank" rel="noreferrer">
            {t('训练与使用说明', 'Training and usage')}
          </a>
        </div>
      </div>
    )
  return (
    <div className="detail-stack">
      <div className="row model-ident">
        <VoiceDot v={v} large />
        <div>
          <h2>{nameOf(v, en)}</h2>
          <p>
            {en ? v.zh : v.en} · {v.group}
          </p>
        </div>
        <Icon
          title={t('收藏', 'Favorite')}
          kind="favorite"
          aria-pressed={favorites.includes(v.id)}
          onClick={() => favorite(v.id)}
        >
          <Heart />
        </Icon>
      </div>
      <div className="status-note">
        <ShieldCheck />
        <div>
          <strong>{statusOf(v, t)}</strong>
          <p>
            {v.status?.ready
              ? t(
                  '私人许可记录与本机资源绑定。未进行独立音质听评。',
                  'Private rights are bound to this revision. No independent listening review.',
                )
              : t(
                  '仅展示目录元数据。未确认权重、训练来源和声音使用权时，不下载、不生成。',
                  'Catalog metadata only. Downloads and inference require usage rights.',
                )}
          </p>
        </div>
      </div>
      <PersonalTags v={v} key={v.id} />
      <dl className="data-grid">
        <dt>{t('原生率', 'Native rate')}</dt>
        <dd>{sr(v.rate)}</dd>
        <dt>{t('编码器', 'Encoder')}</dt>
        <dd>{v.encoder}</dd>
        <dt>{t('运行条件', 'Requirements')}</dt>
        <dd>FP32 · WASM / WebGPU · ≈ {spec?.estimateMiB} MiB+</dd>
        <dt>{t('配套文件', 'Dependencies')}</dt>
        <dd>
          {v.encoder} · RMVPE · PPRI ({spec?.retrieval}D)
          {t('，混合歌曲还需 Kim Vocal 2', ' + Kim Vocal 2 for full mixes')}
        </dd>
        {size && (
          <>
            <dt>{t('权重分块', 'Voice blocks')}</dt>
            <dd>{size.pieces}</dd>
            <dt>{t('索引体积', 'Index size')}</dt>
            <dd>{size.ppri ? fmt(size.ppri) : t('目录未提供', 'Unreported')}</dd>
          </>
        )}
        <dt>{t('历史技术记录', 'Historical run')}</dt>
        <dd>{v.status?.history ? 'Chromium · WASM' : t('未验证', 'Unverified')}</dd>
        <dt>{t('本设备推理', 'This device')}</dt>
        <dd>
          {v.status?.verified
            ? t('当前修订通过', 'Current revision ran')
            : t('未验证', 'Unverified')}
        </dd>
        <dt>{t('真实听评', 'Listening test')}</dt>
        <dd>{t('未完成', 'Pending')}</dd>
        {entry && (
          <>
            <dt>{t('分块记录', 'Parts history')}</dt>
            <dd>
              {v.status?.missing
                ? t('2026-12-20 曾缺失', 'Missing on 2026-12-20')
                : t('2026-12-20 曾完整', 'Complete on 2026-12-20')}
            </dd>
            <dt>{t('当前在线状态', 'Online status')}</dt>
            <dd>{t('未检查', 'Unchecked')}</dd>
            <dt>{t('历史源', 'Catalog source')}</dt>
            <dd>{entry.source}</dd>
            <dt>{t('声线文件', 'Network size')}</dt>
            <dd>{fmt(entry.network.bytes)}</dd>
          </>
        )}
        <dt>{t('声线摘要', 'Network SHA-256')}</dt>
        <dd className="digest">{v.hash}</dd>
        <dt>PPRI SHA-256</dt>
        <dd className="digest">{v.retrieval || entry?.index.sha256}</dd>
      </dl>
      {v.status?.reason && (
        <div className="note">
          {t('缺少或待确认', 'Missing or pending')} · {v.status.reason.split(' · ').at(-1)}
        </div>
      )}
      <div className="row wrap">
        {(installable(v) || (v.status?.installed && !v.status.verified)) && (
          <button className="primary" data-install={v.id} onClick={() => install(v)}>
            <Download />
            {installable(v)
              ? t('检查下载、安装并试算', 'Check, install and test')
              : t('运行短段试算', 'Run a trial')}
          </button>
        )}
        {v.status?.installed && (
          <button className="primary" onClick={apply}>
            <Check />
            {t('应用到当前片段', 'Use voice')}
          </button>
        )}
        {v.cached && !v.status?.ready && (
          <button className="soft" onClick={confirm}>
            {t('确认本机授权', 'Confirm rights')}
          </button>
        )}
        <button className="soft" onClick={importFiles}>
          <Import />
          {t('导入有权使用的文件', 'Import licensed files')}
        </button>
        {v.cached && (
          <>
            <button
              className="soft"
              onClick={() => {
                if (
                  window.confirm(
                    t(
                      '导出包包含模型权重和检索文件，仅限你有权使用的范围。继续？',
                      'This archive contains weights and the index. Continue within your usage rights?',
                    ),
                  )
                )
                  void run(async () =>
                    download(await e.exportModelPackage(v.id), safeName(v.en) + '.zip'),
                  )
              }}
            >
              <Download />
              {t('模型包', 'Model ZIP')}
            </button>
            <button className="soft danger" onClick={() => remove(v)}>
              <Trash2 />
              {t('移除', 'Remove')}
            </button>
          </>
        )}
      </div>
    </div>
  )
}
type Props = BaseProps & {
  engine: VoiceStudioAdapter
  run: Run
  offline: boolean
  configure: (offline: boolean, sources?: string[]) => void
  refresh: () => Promise<void>
  target: string
  targetId: (s: string) => void
  busy: boolean
  notice: (s: string) => void
  onDone: (id?: string) => void
  resume: () => void
}
export function Models({
  engine: e,
  voices,
  favorites,
  favorite,
  inspect,
  install,
  refresh,
  run,
  configure,
  offline,
  target,
  targetId,
  busy,
  notice,
  onDone,
  resume,
}: Props) {
  const t = useT(),
    en = useContext(English)
  const [query, search] = useState(''),
    [group, choose] = useState(''),
    [rights, consent] = useState(false),
    [rate, srSet] = useState(40000),
    [encoder, enc] = useState('hubert.onnx')
  const [list, items] = useState<Awaited<ReturnType<typeof e.getCacheStatus>>>(),
    [usage, capacity] = useState<Awaited<ReturnType<typeof storageInfo>>>()
  const [view, filter] = useState(0),
    [permits, grants] = useState<Permit[]>([])
  const [refs, setRefs] = useState<Awaited<ReturnType<typeof dependencies>>>()
  const { found, controls } = useFacets(voices)
  const shown = voices.filter(
    (v) =>
      found.has(v.id) &&
      match(v, query) &&
      (!group || v.group === group) &&
      (!view ||
        (view === 1
          ? v.cached
          : view === 2
            ? favorites.includes(v.id)
            : view === 3
              ? !!v.status?.history
              : view === 4
                ? installable(v)
                : view === 5
                  ? !v.status?.installed && !installable(v)
                  : view === 6
                    ? !!v.status?.verified
                    : view === 7
                      ? !!v.status?.installed
                      : !!v.status?.missing)),
  )
  const fetchInfo = async () => {
    items(await e.getCacheStatus())
    capacity(await storageInfo())
    setRefs(await dependencies(voices))
    grants((await e.getPermits?.()) ?? [])
  }
  useEffect(() => {
    void fetchInfo().catch((err) => notice(String(err)))
  }, [voices, offline])
  const update = async () => {
    await refresh()
    await fetchInfo()
  }
  const baseList = [
    'rmvpe.onnx',
    'hubert.onnx',
    'hubert-v1.onnx',
    'hubert-base-japanese.onnx',
    'Kim_Vocal_2.onnx',
  ]
  const groups = [...new Set([...voices.map((v) => v.group), ...(!voices.some(isPaimon) ? ['原神'] : [])])]
  return (
    <section className="models-page page-grid">
      <div className="column">
        <div className="panel import-card">
          <div className="row">
            <h2>{t('本地模型', 'Local models')}</h2>
            <HardDrive />
          </div>
          <p>
            {t(
              '一次选择整组文件。基础模型、声线 ONNX 和匹配的 PPRI 索引均保留在本机。',
              'Select a set of files together. Networks and PPRI indexes stay on your device.',
            )}
          </p>
          <label className="field">
            {t('导入目标', 'Import target')}
            <select value={target} onChange={(e) => targetId(e.target.value)}>
              <option value="">{t('新声线或基础模型', 'New voice or base models')}</option>
              {voices
                .filter((v) => !isPalette(v.id))
                .map((v) => (
                  <option key={v.id} value={v.id}>
                    {nameOf(v, en)} · {sr(v.rate)}
                  </option>
                ))}
            </select>
          </label>
          {!target && (
            <div className="fields">
              <label className="field">
                {t('原生率', 'Native rate')}
                <select
                  data-testid="model-rate"
                  value={rate}
                  onChange={(e) => srSet(+e.target.value)}
                >
                  {[32000, 40000, 48000].map((r) => (
                    <option key={r} value={r}>
                      {sr(r)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                {t('编码器', 'Encoder')}
                <select value={encoder} onChange={(e) => enc(e.target.value)}>
                  {baseList.slice(1, 4).map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
          <label className="checkline">
            <input
              data-testid="rights"
              type="checkbox"
              checked={rights}
              onChange={(e) => consent(e.target.checked)}
            />
            {t(
              '我有权使用所选模型、训练来源和声音，仅在本人设备上使用。',
              'I have rights to these models, training sources and voices for personal local use.',
            )}
          </label>
          <label className={'primary file-pick ' + (!rights || busy ? 'disabled' : '')}>
            <Import />
            {t('导入 ONNX、PPRI、AFM 或 ZIP', 'Import ONNX, PPRI, AFM or ZIP')}
            <input
              data-testid="model-files"
              type="file"
              accept=".onnx,.bin,.zip,.afm"
              multiple
              disabled={!rights || busy}
              onChange={(ev) => {
                const files = Array.from(ev.target.files ?? [])
                ev.target.value = ''
                if (files.length)
                  void run(
                    async (task) => {
                      const added = await e.importLocalModel(files, {
                        ...task,
                        rightsConfirmed: rights,
                        rate,
                        encoder,
                        modelId: target || undefined,
                      })
                      consent(false)
                      const id = added?.id || target || undefined
                      const voice = id ? (await e.listModels()).find((v) => v.id === id) : undefined
                      try {
                        // Local packages have no download authority. Exercise the verified
                        // local dependency set only, even if other sources are configured.
                        if (voice?.status?.installed && !voice.status.verified && e.installVoice)
                          await e.installVoice(voice, async () => false, task)
                      } finally {
                        await update()
                      }
                      notice(
                        voice?.status?.installed
                          ? t('已安装并通过本机试算', 'Installed and tested locally')
                          : id
                            ? t(
                                '文件已验证，还需补齐依赖。',
                                'Files verified. Complete the dependencies.',
                              )
                            : t('已导入基础组件', 'Base files imported'),
                      )
                      if (!id || voice?.status?.installed) onDone(id)
                    },
                    t('验证文件与网络结构', 'Validating model files'),
                  )
              }}
            />
          </label>
          {voices.some((v) => v.status?.ready) && (
            <button className="soft" onClick={resume}>
              <Check />
              {t('返回创作', 'Back to project')}
            </button>
          )}
          <details>
            <summary>{t('需要哪些文件？', 'Which files do I need?')}</summary>
            <p>
              {t(
                '干声需要 rmvpe.onnx、与声线匹配的 HuBERT、声线.onnx 和 retrieval.bin。完整歌曲另需 Kim_Vocal_2.onnx。已有独立伴奏可直接加轨。只接受有权使用的兼容模型。',
                'Dry vocals require rmvpe.onnx, matching HuBERT, voice.onnx and retrieval.bin. Full mixes also need Kim_Vocal_2.onnx. Import separate accompaniment as a track.',
              )}
            </p>
          </details>
        </div>
        <div className="panel import-card">
          <Toggle on={offline} set={(off) => configure(off)}>
            <span className="with-icon">
              <CloudOff />
              {t('仅使用本机文件', 'Local files only')}
            </span>
          </Toggle>
          <small>
            {t(
              '离线设置会保留。联网后也只检查已获权的精确修订，下载前再次确认。',
              'This setting persists. Online checks require an exact authorized revision and confirmation.',
            )}
          </small>
          <details>
            <summary>
              {t('授权来源清单', 'Authorized sources')} · {permits.length}
            </summary>
            <p>
              {t(
                '仅导入来自可信发布者、已明确许可的清单。清单不能替代权利证明。',
                'Only trusted sources with explicit permission. A manifest alone does not grant rights.',
              )}
            </p>
            <label className="soft file-pick">
              {t('选择授权清单', 'Choose rights manifest')}
              <input
                type="file"
                data-testid="grants"
                accept=".json"
                onChange={(ev) => {
                  const f = ev.target.files?.[0]
                  ev.target.value = ''
                  if (f)
                    void run(async () => {
                      if (f.size > 256000 || !e.authorizeSources) throw Error('LICENSE MANIFEST')
                      const entries = JSON.parse(await f.text()) as Permit[]
                      if (!Array.isArray(entries) || !entries.length)
                        throw Error('LICENSE MANIFEST')
                      const origins = [
                        ...new Set(entries.map((p) => new URL(p.source, document.baseURI).href)),
                      ]
                      if (
                        !window.confirm(
                          t(
                            '已核实清单每一项的来源与使用许可？仅对有权使用的文件继续。',
                            'Verified rights and sources for every listed item?',
                          ) +
                            '\n' +
                            origins.join('\n') +
                            '\n' +
                            [...new Set(entries.map((p) => p.license))].join('\n').slice(0, 1000),
                        )
                      )
                        return
                      await e.authorizeSources(entries)
                      configure(offline, origins)
                      await update()
                      notice(
                        t(
                          '来源记录已保存，联网预检需关闭仅本机。',
                          'Source saved. Turn off local only for preflight.',
                        ),
                      )
                    })
                }}
              />
            </label>
            {permits.map((p, i) => (
              <small className="break" key={i}>
                {p.key} · {p.source} · {p.license}
              </small>
            ))}
            {!!permits.length && (
              <button
                className="text-btn"
                onClick={() =>
                  run(async () => {
                    await e.revokeSources?.()
                    configure(true, [])
                    await update()
                  })
                }
              >
                {t('撤销联网授权', 'Revoke network access')}
              </button>
            )}
          </details>
        </div>
        <div className="panel import-card">
          <h3>{t('本机空间', 'Storage')}</h3>
          <div className="storage">
            <b>{fmt(usage?.usage ?? 0)}</b> / {usage?.quota ? fmt(usage.quota) : '—'}
            <progress max={usage?.quota || 1} value={usage?.usage ?? 0} />
          </div>
          <small>
            {t(
              '浏览器可能回收空间，请定期导出工程。',
              'Browser storage can be reclaimed. Export project backups regularly.',
            )}
          </small>
          <div className="row">
            <span>
              {t('模型', 'Models')} · {fmt(list?.bytes ?? 0)}
            </span>
            <span>
              {t('音频', 'Audio')} · {fmt(usage?.audio ?? 0)}
            </span>
          </div>
          <small>
            {t('原始素材', 'Originals')} {fmt(usage?.original ?? 0)} · OPFS {fmt(usage?.opfs ?? 0)}
          </small>
          <details>
            <summary data-testid="resource-review">
              {t('基础模型与旧缓存', 'Base models & legacy cache')}
            </summary>
            {baseList.map((logical) => (
              <div key={logical} className="resource-item">
                <b>{logical}</b>
                <select
                  aria-label={logical}
                  value={list?.active?.[logical] ?? ''}
                  onChange={(e2) => {
                    const key = e2.target.value
                    void run(async () => {
                      await e.selectProfile?.(logical, key || undefined)
                      await update()
                    })
                  }}
                >
                  <option value="">
                    {list?.items.some((x) => x.key === logical)
                      ? t('固定发布版', 'Publisher revision')
                      : t('未安装固定版', 'No publisher file')}
                  </option>
                  {list?.items
                    .filter((x) => x.logical === logical)
                    .map((x) => (
                      <option value={x.key} key={x.key}>
                        {t('私人', 'Private')} · {x.hash.slice(0, 10)}
                      </option>
                    ))}
                </select>
              </div>
            ))}
            {list?.items.map((item) => (
              <div className="resource-item" key={item.key}>
                <small className="break">
                  {item.logical ?? item.key} · {item.hash.slice(0, 10)} · {fmt(item.size)}
                </small>
                {list && <ResourceUse item={item} all={list} refs={refs} />}
                <div className="row">
                  {!item.authorized && (
                    <button
                      className="mini"
                      onClick={() => {
                        if (
                          window.confirm(
                            t(
                              '你是否确认有权在本机使用此文件和对应声音？',
                              'Are you authorized to use this file and voice locally?',
                            ),
                          )
                        )
                          void run(async () => {
                            await e.confirmCachedRights?.([item.key])
                            await update()
                          })
                      }}
                    >
                      {t('确认授权', 'Confirm rights')}
                    </button>
                  )}
                  <button
                    className="mini danger"
                    onClick={() => {
                      if (
                        window.confirm(
                          t(
                            '确认已有原件并移除该模型？自有声线会同时移除索引。',
                            'Backed up this model? Removing a private voice also removes its index.',
                          ) +
                            '\n' +
                            item.key +
                            '\n' +
                            [...(refs?.get(item.logical ?? item.key)?.values() ?? [])]
                              .slice(0, 8)
                              .join(' / '),
                        )
                      )
                        void run(async () => {
                          await e.removeResource?.(item.key)
                          await update()
                        })
                    }}
                  >
                    {t('移除', 'Remove')}
                  </button>
                </div>
              </div>
            ))}
          </details>
          <div className="row">
            <small>
              {t('中间缓存', 'Features')} · {fmt(usage?.features ?? 0)}
            </small>
            <button
              className="mini"
              onClick={() =>
                run(async () => {
                  await clearFeatures()
                  await eraseDerived()
                  await fetchInfo()
                  notice(
                    t(
                      '缓存已清理，工程与原音已保留',
                      'Cache cleared. Projects and originals kept.',
                    ),
                  )
                })
              }
            >
              {t('清理缓存', 'Clear cache')}
            </button>
          </div>
        </div>
      </div>
      <div className="panel catalog">
        <div className="row">
          <h2>
            {t('声线目录', 'Voice catalog')} <small>{shown.length}</small>
          </h2>
          <button
            className="mini"
            onClick={() =>
              download(
                new Blob(
                  [JSON.stringify({ schemaVersion: 2, entries: [...catalog.values()] }, null, 2)],
                  { type: 'application/json' },
                ),
                'models.json',
              )
            }
          >
            <Download /> JSON
          </button>
        </div>
        <div className="row catalog-tools">
          <label className="search">
            <Search />
            <input
              placeholder={t('输入名字、拼写或 ID', 'Search by name or ID')}
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <select
            aria-label={t('分组', 'Group')}
            value={group}
            onChange={(e) => choose(e.target.value)}
          >
            <option value="">{t('所有分组', 'All groups')}</option>
            {groups.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </div>
        {controls}
        <div className="filter-row">
          {[
            t('全部', 'All'),
            t('已缓存', 'Cached'),
            t('已收藏', 'Saved'),
            t('历史技术实测', 'Past runs'),
            t('可安装', 'Installable'),
            t('等待导入', 'Import needed'),
            t('本机试算通过', 'Tested here'),
            t('已安装', 'Installed'),
            t('曾缺分块', 'Past gaps'),
          ].map((v, i) => (
            <button className="mini" key={v} onClick={() => filter(i)} aria-pressed={view === i}>
              {v}
            </button>
          ))}
        </div>
        <p className="note">
          {t(
            '流光与琥珀为独立合成音色。旧角色可点下载，确认本机使用权后自动检查来源、下载并试算。缺件与当前试算状态如实显示。',
            'Legacy voices can be checked and downloaded after confirming local usage rights. Missing parts and current trial status remain explicit.',
          )}
        </p>
        <div className="catalog-list">
          {!voices.some(isPaimon) && matchesPaimon(query) && (!group || group === '原神') && (!view || view === 5) && (
            <div className="panel import-card" data-testid="paimon-community">
              <div className="row"><h3>{t('派蒙（中文）', 'Paimon — Chinese')}</h3><span className="badge">RVC v2 · 40k</span></div>
              <p>{t('社区模型 · 原始包 119.6 MB；Apache-2.0 为发布者标注，非官方声音授权。Vela 已适配 ONNX + PPRI，请导入有权使用的兼容 ZIP。原始 PTH 不可直接在浏览器运行。', 'Community model, 119.6 MB upstream. Publisher lists Apache-2.0, not official voice permission. Import an authorized converted ONNX + PPRI ZIP; the original PTH is not browser-ready.')}</p>
              <div className="row">
                <a className="soft" href={paimon.source} target="_blank" rel="noopener noreferrer">{t('原始模型与许可', 'Upstream & licence')}</a>
                <button className="soft" onClick={() => { targetId(''); consent(false); document.querySelector('[data-testid="rights"]')?.scrollIntoView({block:'center',behavior:'smooth'}) }}>{t('导入兼容 ZIP', 'Import compatible ZIP')}</button>
              </div>
              <small>{t('导入后可一键补齐基础模型；权重和音频仅保留在本机。','After import, download missing base models in one step; weights and audio remain local.')}</small>
            </div>
          )}
          {shown.map((v) => (
            <div key={v.id} className="model-row">
              <button onClick={() => inspect(v)} className="model-main">
                <VoiceDot v={v} />
                <span>
                  <b>{nameOf(v, en)}</b>
                  <small>
                    {en ? v.zh : v.en} · {sr(v.rate)}
                  </small>
                </span>
                <span className={'badge ' + (v.status?.installed ? 'ok' : '')}>
                  {v.status?.ready ? <Check /> : <LockKeyhole />}
                  {statusOf(v, t)}
                </span>
              </button>
              {installable(v) && (
                <button
                  className="mini install-action"
                  data-install={v.id}
                  onClick={() => install(v)}
                >
                  {v.status?.reason === 'resume' ? t('继续', 'Resume') : t('下载', 'Download')}
                </button>
              )}
              <Icon
                title={t('收藏', 'Favorite') + ' ' + v.en}
                kind="favorite"
                aria-pressed={favorites.includes(v.id)}
                onClick={() => favorite(v.id)}
              >
                <Heart />
              </Icon>
            </div>
          ))}
          {!shown.length && (voices.some(isPaimon) || !matchesPaimon(query) || (!!group && group !== '原神') || (!!view && view !== 5)) && (
            <p className="empty-copy">{t('没有匹配的声线。', 'No matching voices.')}</p>
          )}
        </div>
      </div>
    </section>
  )
}
