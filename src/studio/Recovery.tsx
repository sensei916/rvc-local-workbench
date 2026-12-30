import { useState, useEffect } from 'react'
import { CircleAlert, X } from 'lucide-react'
import { useT } from '../i18n'

export type Remedy =
  | 'listen'
  | 'mic'
  | 'file'
  | 'models'
  | 'retry'
  | 'restore'
  | 'projects'
  | 'queue'
  | 'space'
  | 'export'
  | 'studio'
  | 'speech'
  | 'settings'
  | 'backup'
export type Notice = {
  text: string
  error: boolean
  remedy?: Remedy
  retryAt?: number
  model?: string
}

export function recovery(err: unknown, text: string, model?: string): Notice {
  const code = String(err)
  const time = code.match(/Retry-After (\d+)s/)
  const retryAt = time ? Date.now() + Number(time[1]) * 1000 : undefined
  const action = (): Remedy => {
    if (/OUTPUT UNAVAILABLE/.test(code)) return 'listen'
    if (/Quota|OPFS|STORAGE FULL|NO SPACE/i.test(code)) return 'space'
    if (/TAKE |CAPTURE PROCESSOR|CAPTURE LOST/.test(code)) return 'projects'
    if (/CAPTURE|MICROPHONE|NotAllowed|NotFoundError|NotReadableError/.test(code)) return 'mic'
    if (/PROJECT OWNER|PROJECT STALE/.test(code)) return 'backup'
    if (/V2 MIGRATION|ZIP |PROJECT FORMAT|ASSET (SHA|MISSING|INCOMPLETE)|PROJECT DIGEST/.test(code))
      return 'restore'
    if (/JOB OWNED|WORKER|MEMORY|out of memory|DEVICE LOST/.test(code)) return 'queue'
    if (/CODEC|RECORDER|ENCODE/.test(code)) return 'export'
    if (/TTS/.test(code)) return 'speech'
    if (
      /AUDIO|EncodingError|CHANNELS|PCM NOT FINITE|NO_PITCH|SILENT|DRY ONLY|ISOLATE VOCAL/.test(
        code,
      )
    )
      return 'file'
    if (/MIX FRAME LIMIT|SELECT CLIP|CLIP LOCKED|NO AUDIBLE|RANGE|TRACK LOCKED|TIMELINE/.test(code)) return 'studio'
    if (model) return 'retry'
    if (
      /DIGEST|RIGHTS|[Ll]icense|LICENSE|SOURCE|ONNX|HASH|SHA|MODEL|VOICE|PPRI|http|HTTP|MIRROR|AFM|REVISION|fetch|TIMEOUT/.test(
        code,
      )
    )
      return 'models'
    return 'settings'
  }
  return { text, error: true, remedy: action(), retryAt, model }
}
export function Recovery({
  note,
  repair,
  dismiss,
  inside,
}: {
  note: Notice
  repair: (action: Remedy) => void
  dismiss: () => void
  inside?: boolean
}) {
  const t = useT()
  const [stamp, update] = useState(Date.now)
  const seconds = note.retryAt ? Math.max(0, Math.ceil((note.retryAt - stamp) / 1000)) : 0
  useEffect(() => {
    if (!note.retryAt) return
    update(Date.now())
    const pulse = setInterval(() => {
      update(Date.now())
      if (Date.now() >= note.retryAt!) clearInterval(pulse)
    }, 200)
    return () => clearInterval(pulse)
  }, [note.retryAt])
  const action = note.remedy ?? 'projects'
  const names: Record<Remedy, string> = {
    listen: t('重试播放', 'Retry playback'),
    mic: t('重新录音', 'Try mic again'),
    file: t('另选音频', 'Choose audio'),
    models: t('检查模型', 'Check models'),
    retry: t('重试安装', 'Retry install'),
    restore: t('选择工程备份', 'Select backup'),
    projects: t('打开项目库', 'Open Projects'),
    queue: t('查看任务', 'Check jobs'),
    space: t('管理本机空间', 'Manage storage'),
    export: t('查看导出格式', 'Export formats'),
    studio: t('查看时间轴', 'Timeline'),
    speech: t('语音设置', 'Speech'),
    settings: t('查看设置', 'Settings'),
    backup: t('另存副本', 'Save a copy'),
  }
  return (
    <div className={'repair-card error ' + (inside ? '' : 'toast')} role="alert">
      <CircleAlert />
      <div>
        <span>{note.text}</span>
        <div className="row wrap">
          <button
            className="mini"
            data-testid="repair"
            disabled={!!seconds}
            onClick={() => repair(action)}
          >
            {names[action]}
            {seconds ? ' · ' + seconds + ' s' : ''}
          </button>
          {action === 'mic' && (
            <button className="mini" data-testid="repair-import" onClick={() => repair('file')}>
              {t('选本机音频', 'Choose audio')}
            </button>
          )}
          {action === 'retry' && (
            <button className="mini" data-testid="repair-manual" onClick={() => repair('models')}>
              {t('本机导入', 'Local import')}
            </button>
          )}
        </div>
      </div>
      <button
        aria-label={t('关闭提示', 'Dismiss')}
        data-testid="dismiss-notice"
        className="icon"
        onClick={dismiss}
      >
        <X />
      </button>
    </div>
  )
}
