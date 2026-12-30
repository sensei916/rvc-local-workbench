import { useEffect, useState } from 'react'
import { Mic } from 'lucide-react'
import { interruptedTakes, discardTake, type Recording } from '../projects/takes'
import { useT } from '../i18n'
import type { Run } from './Models'
import { secondsText, sr } from './ui'

export function SavedTakes({
  attach,
  run,
  refresh,
}: {
  attach: (item: Recording) => void
  run: Run
  refresh: number
}) {
  const t = useT(),
    [list, update] = useState<Recording[]>([]),
    [choice, confirm] = useState('')
  const [error, problem] = useState(false)
  useEffect(() => {
    let live = true
    const load = () => {
      void interruptedTakes()
        .then((items) => {
          if (live) {
            update(items)
            problem(false)
          }
        })
        .catch(() => {
          if (live) problem(true)
        })
    }
    const resume = () => {
      if (!document.hidden) load()
    }
    load()
    document.addEventListener('visibilitychange', resume)
    window.addEventListener('focus', load)
    return () => {
      live = false
      document.removeEventListener('visibilitychange', resume)
      window.removeEventListener('focus', load)
    }
  }, [refresh])
  if (error)
    return (
      <div className="note error" role="alert">
        {t(
          '录音草稿暂不可读。检查本机存储权限后重新打开项目库。',
          'Recording drafts are unavailable. Check local storage permissions and reopen Projects.',
        )}
      </div>
    )
  if (!list.length) return null
  return (
    <section className="panel import-card saved-takes" data-testid="takes">
      <h3>
        <Mic /> {t('本机录音草稿', 'Local recording drafts')} · {list.length}
      </h3>
      <small>
        {t(
          '意外退出时可找回最后一次成功写入的部分。恢复后另建工程。',
          'Recover up to the last committed packet in a new project.',
        )}
      </small>
      {list.map((d) => (
        <div className="take-item" key={d.key}>
          <b>{new Date(d.start).toLocaleString()}</b>
          <small>
            {secondsText(d.frames / d.rate)} · {sr(d.rate)}
          </small>
          <div className="row wrap">
            {choice === d.key ? (
              <>
                <button
                  className="mini danger"
                  data-testid="confirm-discard"
                  onClick={() =>
                    run(
                      async () => {
                        await discardTake(d.key)
                        update(list.filter((x) => x.key !== d.key))
                        confirm('')
                      },
                      t('删除所选草稿', 'Removing draft'),
                    )
                  }
                >
                  {t('永久丢弃草稿', 'Discard permanently')}
                </button>
                <button className="mini" onClick={() => confirm('')}>
                  {t('取消', 'Cancel')}
                </button>
              </>
            ) : (
              <>
                <button className="mini" data-testid="recover-take" onClick={() => attach(d)}>
                  {t('恢复到新工程', 'Recover as project')}
                </button>
                <button
                  className="text-btn danger"
                  data-testid="discard-take"
                  onClick={() => confirm(d.key)}
                >
                  {t('丢弃', 'Discard')}
                </button>
              </>
            )}
          </div>
        </div>
      ))}
    </section>
  )
}
