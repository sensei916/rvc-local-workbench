import { useContext, useState, useEffect } from 'react'
import {
  ChevronRight,
  Download,
  Archive,
  FileAudio,
  Film,
  AudioLines,
  Play,
  X,
  ArrowUp,
  FolderOpen,
  Plus,
  FileArchive,
} from 'lucide-react'
import { clock, English, useT, fmt } from '../i18n'
import { readAudio, exportStems, projectZip, batchZip } from '../workers/studio'
import {
  getSnapshots,
  archiveProject,
  archived,
  verifiedBlob,
  unarchive,
  type Snapshot,
} from '../projects/store'
import { lengthSeconds, revision, type Session, type Source } from '../timeline/model'
import type { VoiceStudioAdapter, Format, Update, Task } from '../contracts/engine'
import type { Job, Queue } from '../jobs/queue'
import type { Run } from './Models'
import { Dialog, safeName, Icon, sr, download, secondsText } from './ui'
import { MeterPanel } from './Inspector'
export async function backup(session: Session, task: Task) {
  const b = await projectZip(session, task)
  download(b, safeName(session.project.title) + '.vela.zip')
}
export function Transfer({ update, label }: { update?: Update; label?: string }) {
  const en = useContext(English),
    t = useT()
  const p = update?.percent ?? 0,
    bytes = update?.bytesLoaded ?? 0,
    total = update?.bytesTotal ?? 0
  return (
    <div className="transfer" role="status">
      <div className="row">
        <b>
          {(en ? update?.humanMessageEn : update?.humanMessageZh) ||
            label ||
            t('正在处理', 'Processing')}
        </b>
        <small>{p > 0 ? p + '%' : '…'}</small>
      </div>
      <progress value={p || undefined} max={100} />
      <div className="row">
        <small>
          {bytes || total
            ? fmt(bytes) +
              ' / ' +
              (total ? fmt(total) : '—') +
              (total ? ' · ' + t('剩余 ', 'Remaining ') + fmt(Math.max(0, total - bytes)) : '')
            : update?.detail || ''}
        </small>
        <small>
          {update?.etaSec != null
            ? t('预计 ', 'ETA ') + clock(update.etaSec)
            : t('时间待估算', 'ETA unknown')}
        </small>
      </div>
    </div>
  )
}
export function Delivery({
  session,
  e,
  run,
  close,
  busy,
  listen,
  rerun,
}: {
  session: Session
  e: VoiceStudioAdapter
  run: Run
  close: () => void
  busy: boolean
  listen: (s: Source) => void
  rerun: () => void
}) {
  const t = useT(),
    { project: p, bounce: b } = session
  const [cover, image] = useState<File>(),
    [pending, choose] = useState('')
  const [support, found] = useState<import('../contracts/engine').MediaSupport>()
  useEffect(() => {
    let live = true
    if (b)
      e.inspectEncoders?.(1280, 720, b.master.channels)
        .then((r) => {
          if (live) found(r)
        })
        .catch(() => {
          if (live) found({ flac: 'PCM24 · TPDF' })
        })
    return () => {
      live = false
    }
  }, [e, b?.master.id])
  const valid = b?.projectKey === revision(p)
  const options: [string, string, string, boolean][] = [
    ['wav', 'WAV · Float32', t('原生浮点', 'Float master'), true],
    ['wav24', 'WAV · PCM24', 'TPDF', true],
    ['wav16', 'WAV · PCM16', 'TPDF', true],
    [
      'mp3',
      'MP3',
      '320 kbps' + (b && ![32000, 44100, 48000].includes(b.master.rate) ? ' · 48 kHz' : ''),
      true,
    ],
    ['flac', 'FLAC', support?.flac ?? 'PCM24', !!support?.flac],
    ['opus', 'Opus', support?.opus ?? 'Ogg', !!support?.opus],
    ['webm', 'WebM', support?.webm ?? '', !!support?.webm],
    ['mp4', 'MP4', support?.mp4 ?? '', !!support?.mp4],
    [
      'stems',
      t('分轨 ZIP', 'Stems ZIP'),
      t('母带、分轨与原生换声', 'Master, stems & native vocals'),
      true,
    ],
  ]
  const take = (type: string) => {
    if (!b || busy) return
    choose(type)
    void run(
      async (task) => {
        const name = safeName(p.title)
        if (type === 'wav') {
          download(await verifiedBlob(b.master.id), name + '.wav')
          return
        }
        if (type === 'stems') {
          download(await exportStems(session, task), name + '-stems.zip')
          return
        }
        const audio = await readAudio(b.master, task)
        if (type === 'webm' || type === 'mp4') {
          const canvas = document.createElement('canvas')
          canvas.width = 1280
          canvas.height = 720
          const ctx = canvas.getContext('2d')!,
            data = audio.getChannelData(0)
          const art = cover ? await createImageBitmap(cover) : undefined
          try {
            const draw = (time: number) => {
              const gradient = ctx.createLinearGradient(0, 0, 1280, 720)
              gradient.addColorStop(0, '#20194b')
              gradient.addColorStop(1, '#1c6785')
              ctx.fillStyle = gradient
              ctx.fillRect(0, 0, 1280, 720)
              if (art) {
                const scale = Math.min(1000 / art.width, 475 / art.height)
                ctx.drawImage(
                  art,
                  (1280 - scale * art.width) / 2,
                  44,
                  scale * art.width,
                  scale * art.height,
                )
              } else {
                ctx.fillStyle = '#eff6ff'
                ctx.font = 'bold 48px sans-serif'
                ctx.fillText(p.title.slice(0, 30), 90, 208, 1100)
              }
              ctx.fillStyle = '#f5fcff'
              ctx.font = '24px sans-serif'
              ctx.fillText('Vela Studio     /     ' + secondsText(time), 90, 664)
              const y = art ? 572 : 400,
                h = art ? 42 : 130
              for (let i = 0; i < 270; i++) {
                const n = Math.floor((i * data.length) / 270),
                  m = Math.min(data.length, n + Math.ceil(data.length / 270))
                let v = 0
                for (let j = n; j < m; j += Math.max(1, Math.floor((m - n) / 100)))
                  v = Math.max(v, Math.abs(data[j]))
                ctx.fillStyle = i / 270 <= time / audio.duration ? '#79eddf' : '#bab9f6'
                ctx.fillRect(90 + i * 4, y - v * h, 2, Math.max(2, v * h * 2))
              }
            }
            draw(0)
            const file = await e.exportVideo(canvas, audio, type, { ...task, draw })
            if (!file.type.startsWith('video/' + type)) throw Error('CODEC')
            download(file, name + '.' + type)
          } finally {
            art?.close()
          }
        } else if (type === 'opus' || type === 'flac') {
          if (!e.exportEncoded) throw Error('CODEC')
          const file = await e.exportEncoded(audio, type, task)
          download(file, name + (type === 'opus' ? '.ogg' : '.flac'))
        } else
          download(
            await e.exportAudio(audio, type as Format, task),
            name + (type === 'mp3' ? '.mp3' : '.wav'),
          )
      },
      t('正在导出', 'Exporting'),
    ).finally(() => choose(''))
  }
  return (
    <Dialog title={t('交付中心', 'Delivery')} close={close} large>
      <div className="detail-stack">
        <div className="row">
          <h3>{p.title}</h3>
          <button
            className="soft"
            data-testid="project-export"
            disabled={busy}
            onClick={() => run((task) => backup(session, task), t('打包工程', 'Packing project'))}
          >
            <FileArchive />
            {t('工程 ZIP', 'Project ZIP')}
          </button>
        </div>
        {b && valid ? (
          <>
            <div className="row">
              <span>
                {sr(b.master.rate)} · {b.master.channels} ch · {b.master.length.toLocaleString()}{' '}
                {t('样本', 'frames')}
              </span>
              <small>
                {b.seconds.toFixed(2)} s · {t('复用 ', 'Reused ')}
                {b.cached}
              </small>
            </div>
            <MeterPanel b={b} />
            <div className="filter-row">
              <button className="mini" onClick={() => listen(b.master)}>
                <Play />
                {t('混音', 'Master')}
              </button>
              {p.sources.map((v, i) => (
                <button key={v.id} className="mini" onClick={() => listen(v)}>
                  {t('原声 ', 'Source ')}
                  {i + 1}
                </button>
              ))}
              {b.raw.map((r, i) => (
                <span className="row" key={i}>
                  <button className="mini" onClick={() => listen(r.vocal)}>
                    {t('换声 ', 'Vocal ')}
                    {i + 1}
                  </button>
                  {r.backing && (
                    <button className="mini" onClick={() => listen(r.backing!)}>
                      {t('伴奏 ', 'Backing ')}
                      {i + 1}
                    </button>
                  )}
                </span>
              ))}
            </div>
            {!!b.raw.length && (
              <details>
                <summary>{t('本次实际使用的调音参数', 'Applied tuning parameters')}</summary>
                {b.raw.map((r, i) => (
                  <div className="note" key={i}>
                    {r.vocal.name} · {sr(r.vocal.rate)}
                    <br />
                    {Object.entries(r.parameters[r.voice] ?? {})
                      .map(([k, v]) => k + ' ' + Number(v).toFixed(2))
                      .join(' · ')}
                  </div>
                ))}
              </details>
            )}
            <div className="exports">
              {options.map(([type, label, hint, supported]) => (
                <button
                  key={type}
                  data-export={type}
                  className="export-choice"
                  disabled={!supported || busy}
                  onClick={() => take(type)}
                >
                  {['webm', 'mp4'].includes(type) ? (
                    <Film />
                  ) : type === 'stems' ? (
                    <Archive />
                  ) : (
                    <FileAudio />
                  )}
                  <span>
                    <b>{label}</b>
                    <small>
                      {!supported
                        ? !support
                          ? t('检测编码器', 'Checking codecs')
                          : t('此设备不支持', 'Unavailable')
                        : pending === type
                          ? t('处理中…', 'Working…')
                          : hint}
                    </small>
                  </span>
                </button>
              ))}
            </div>
            <label className="soft file-pick">
              <Plus />
              {cover ? cover.name : t('视频封面（可选）', 'Video cover (optional)')}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(ev) => {
                  const f = ev.target.files?.[0]
                  if (f && f.size <= 12 * 1024 * 1024) image(f)
                }}
              />
            </label>
            <small>
              {t(
                '视频和 Opus 使用 48 kHz 音轨。浮点 WAV 和工程包保留混音样本，导出不会重新调音。',
                'Video and Opus use 48 kHz. Float WAV and project backups preserve the rendered samples.',
              )}
            </small>
          </>
        ) : (
          <>
            <p>
              {t(
                '工程已可备份。请按当前设置生成混音后导出音频。',
                'Back up your session now, or render the current edits to export audio.',
              )}
            </p>
            <button className="primary" onClick={rerun}>
              <AudioLines />
              {t('生成混音', 'Render mix')}
            </button>
          </>
        )}
      </div>
    </Dialog>
  )
}
export function Recent({ items, open }: { items: Session[]; open: (s: Session) => void }) {
  const t = useT(),
    en = useContext(English)
  return (
    <div className="recent-list">
      {items.map((s) => (
        <button key={s.project.id} onClick={() => open(s)} className="recent-item">
          <span
            className="album"
            style={{ filter: 'hue-rotate(' + (s.project.created % 85) + 'deg)' }}
          >
            <AudioLines />
          </span>
          <span>
            <b>{s.project.title || t('未命名工程', 'Untitled')}</b>
            <small>
              {s.project.tracks.length} {t('轨', 'tracks')} · {clock(lengthSeconds(s.project))} ·{' '}
              {new Date(s.project.updated).toLocaleDateString(en ? 'en' : 'zh-CN', {
                month: 'short',
                day: 'numeric',
              })}
            </small>
          </span>
          <ChevronRight />
        </button>
      ))}
    </div>
  )
}
export function Jobs({
  jobs,
  q,
  run,
  open,
}: {
  jobs: Job[]
  q?: Queue
  run: Run
  open: (s: Session) => void
}) {
  const t = useT(),
    hold = q?.isSuspended() ?? false
  const done = jobs.filter((v) => v.result && v.state === 'done')
  const label = (s: Job['state']) =>
    ({
      queued: t('排队中', 'Queued'),
      failed: t('失败', 'Failed'),
      done: t('已完成', 'Complete'),
      paused: t('已暂停', 'Paused'),
      running: t('生成中', 'Rendering'),
      cancelled: t('已取消', 'Cancelled'),
    })[s]
  return (
    <div className="jobs detail-stack">
      <div className="row">
        <button className="mini" onClick={() => q?.suspend(!hold)}>
          {hold ? t('继续排队', 'Resume queue') : t('暂停后续任务', 'Hold queue')}
        </button>
        <button
          className="soft"
          disabled={!done.length}
          onClick={() =>
            run(async (task) =>
              download(
                await batchZip(
                  done.map((j, i) => ({
                    name: 'mix-' + String(i + 1).padStart(3, '0') + '.wav',
                    id: j.result!.master.id,
                    title: j.project.title,
                    rate: j.result!.master.rate,
                    frames: j.result!.master.length,
                  })),
                  task,
                ),
                'Vela-Masters.zip',
              ),
            )
          }
        >
          <Download />
          {t('批量导出', 'Download all')}
        </button>
      </div>
      {!jobs.length && (
        <p className="empty-copy">
          {t('生成任务会在这里排队。', 'Your render jobs will appear here.')}
        </p>
      )}
      {jobs.map((j) => (
        <div className="job" key={j.id} data-state={j.state}>
          <div className="row">
            <b>{j.project.title}</b>
            <small>{label(j.state)}</small>
          </div>
          {j.state === 'running' ? (
            <Transfer update={j.progress} />
          ) : j.error ? (
            <small className="error">{j.error}</small>
          ) : (
            <small>
              {j.result
                ? sr(j.result.master.rate) + ' · ' + j.result.seconds.toFixed(2) + ' s'
                : j.marks.length + t(' 个已完成节点', ' completed stages')}
            </small>
          )}
          <div className="row right">
            {j.state === 'queued' && (
              <Icon title={t('优先', 'Prioritize')} onClick={() => q?.act(j.id, 'first')}>
                <ArrowUp />
              </Icon>
            )}
            {['running', 'queued'].includes(j.state) && (
              <>
                <button className="mini" onClick={() => q?.act(j.id, 'pause')}>
                  {t('暂停', 'Pause')}
                </button>
                <button className="mini" onClick={() => q?.act(j.id, 'cancel')}>
                  {t('取消', 'Cancel')}
                </button>
              </>
            )}
            {['paused', 'failed', 'cancelled'].includes(j.state) && (
              <button className="mini" onClick={() => q?.act(j.id, 'resume')}>
                {j.state === 'paused' ? t('继续', 'Resume') : t('重试', 'Retry')}
              </button>
            )}
            {j.result && (
              <>
                <button
                  className="mini"
                  onClick={() => open({ project: j.project, bounce: j.result })}
                >
                  {t('打开', 'Open')}
                </button>
                <Icon
                  title={t('下载母带', 'Download master')}
                  onClick={() =>
                    run(async () =>
                      download(
                        await verifiedBlob(j.result!.master.id),
                        safeName(j.project.title) + '.wav',
                      ),
                    )
                  }
                >
                  <Download />
                </Icon>
              </>
            )}
            {!['running', 'queued'].includes(j.state) && (
              <Icon title={t('移出队列', 'Dismiss')} onClick={() => q?.act(j.id, 'remove')}>
                <X />
              </Icon>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
export function Projects({
  session,
  items,
  fresh,
  open,
  restore,
  run,
  importFile,
  refresh,
  jobs,
  q,
  savePoint,
  batch,
}: {
  session: Session
  items: Session[]
  fresh: () => void
  open: (s: Session) => void
  restore: (s: Session) => void
  run: Run
  importFile: () => void
  refresh: () => Promise<void>
  jobs: Job[]
  q?: Queue
  savePoint: () => Promise<void>
  batch: () => void
}) {
  const t = useT(),
    [points, list] = useState<Snapshot[]>([]),
    [archive, arch] = useState<Session[]>([])
  const reload = async () => {
    list(await getSnapshots(session.project.id))
    arch(await archived())
  }
  useEffect(() => {
    void reload()
  }, [items, session.project.id])
  return (
    <section className="page-grid project-page">
      <div className="column">
        <section className="panel import-card">
          <div className="row">
            <h2>{t('我的工程', 'Projects')}</h2>
            <small>{items.length}</small>
          </div>
          <div className="row wrap">
            <button className="primary" onClick={fresh}>
              <Plus />
              {t('新建', 'New')}
            </button>
            <button className="soft" onClick={importFile}>
              <FolderOpen />
              {t('打开工程 ZIP', 'Open ZIP')}
            </button>
          </div>
          <Recent items={items} open={open} />
          {!items.length && (
            <p>
              {t(
                '导入音频后，工程会自动保存到本机。',
                'Import audio to start autosaving on this device.',
              )}
            </p>
          )}
          <details>
            <summary>{t('管理与归档', 'Manage & archive')}</summary>
            {items.map((s) => (
              <div key={s.project.id} className="row">
                <b>{s.project.title}</b>
                <Icon title={t('备份', 'Back up')} onClick={() => run((task) => backup(s, task))}>
                  <Download />
                </Icon>
                <Icon
                  title={t('归档', 'Archive')}
                  disabled={s.project.id === session.project.id}
                  onClick={() =>
                    run(async () => {
                      await archiveProject(s.project.id)
                      await refresh()
                      await reload()
                    })
                  }
                >
                  <Archive />
                </Icon>
              </div>
            ))}
            {archive.map((s) => (
              <div className="row" key={s.project.id}>
                <span>{s.project.title}</span>
                <button
                  className="mini"
                  onClick={() =>
                    run(async () => {
                      await unarchive(s)
                      await refresh()
                      await reload()
                    })
                  }
                >
                  {t('取回', 'Restore')}
                </button>
              </div>
            ))}
          </details>
        </section>
        <section className="panel import-card">
          <div className="row">
            <h3>{t('当前工程恢复点', 'Recovery points')}</h3>
            <Icon
              title={t('保存恢复点', 'Checkpoint')}
              onClick={() =>
                run(async () => {
                  await savePoint()
                  await reload()
                })
              }
            >
              <Plus />
            </Icon>
          </div>
          {points.map((x) => (
            <div className="row" key={x.key}>
              <div>
                <b>{x.label}</b>
                <small>{new Date(x.created).toLocaleString()}</small>
              </div>
              <button className="mini" onClick={() => restore(x.session)}>
                {t('恢复为副本', 'Open copy')}
              </button>
            </div>
          ))}
          {!points.length && (
            <small>
              {t('保存恢复点后可回到这个版本。', 'Save a checkpoint to revisit this version.')}
            </small>
          )}
        </section>
      </div>
      <section className="panel import-card queue-panel">
        <div className="row">
          <h2>{t('任务队列', 'Render queue')}</h2>
          <button className="soft" data-testid="batch" onClick={batch}>
            <Plus />
            {t('批量音频', 'Batch')}
          </button>
        </div>
        <p>
          {t(
            '批量按当前片段的声线、调音和母带设置生成。离开页面前先暂停，重开后可从检查点继续。',
            'Batch uses the selected voice, tuning and master settings. Pause before leaving and resume from checkpoints.',
          )}
        </p>
        <Jobs jobs={jobs} q={q} run={run} open={open} />
      </section>
    </section>
  )
}
