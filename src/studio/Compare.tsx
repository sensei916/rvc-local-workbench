import { useEffect, useState } from 'react'
import { Play, Save, Pause, Copy } from 'lucide-react'
import { useT } from '../i18n'
import { verifyWaves } from '../workers/studio'
import { studioDB, validateSession, type Snapshot } from '../projects/store'
import type { Session, Source } from '../timeline/model'
import { Dialog, sr, secondsText } from './ui'

const slots = ['A', 'B']
export function Compare({
  session,
  source,
  current,
  play,
  playing,
  stop,
  restore,
  issue,
}: {
  session: Session
  source?: Source
  current?: Source
  play: (s: Source) => void
  playing: boolean
  stop: () => void
  restore: (s: Session) => void
  issue: (e: unknown) => void
}) {
  const t = useT(),
    id = session.project.id
  const [open, show] = useState(false),
    [stored, set] = useState<(Snapshot | undefined)[]>([])
  const [busy, wait] = useState(false)
  const prefix = 'mix-compare/' + id + '/'
  useEffect(() => {
    if (!open) return
    let live = true
    studioDB()
      .then((db) => Promise.all(slots.map((x) => db.get('checkpoints', prefix + x))))
      .then((rows) => {
        if (live)
          set(
            rows.map((snap) => {
              if (snap) {
                try {
                  const s = validateSession(snap.session)
                  if (s.project.id === id && s.bounce) return snap
                } catch (err) {
                  issue(err)
                }
              }
            }),
          )
      })
      .catch(issue)
    return () => {
      live = false
    }
  }, [open, id])
  async function save(i: number) {
    const s = validateSession(session)
    if (!s.bounce || busy) return
    wait(true)
    try {
      const key = prefix + slots[i],
        snapshot: Snapshot = { label: slots[i], key, session: s, created: Date.now() }
      await verifyWaves([s.bounce.master])
      await (await studioDB()).put('checkpoints', snapshot, key)
      set((old) => slots.map((_, j) => (i === j ? snapshot : old[j])))
    } catch (err) {
      issue(err)
    } finally {
      wait(false)
    }
  }
  function action(s: Source, label: string, k: string) {
    const live = current?.id === s.id && playing
    return (
      <button
        className="mini"
        aria-pressed={live}
        data-testid={'monitor-' + k}
        onClick={() => (live ? stop() : play(s))}
      >
        {live ? <Pause /> : <Play />}
        {label}
      </button>
    )
  }
  return (
    <>
      <button
        className="mini compare-open"
        data-testid="compare"
        disabled={!source}
        onClick={() => show(true)}
        title={t('混音快照', 'Mix snapshots')}
      >
        A/B
      </button>
      {open && (
        <Dialog title={t('混音快照', 'Mix snapshots')} close={() => show(false)}>
          <div className="detail-stack compare-stack">
            <small>
              {t(
                '生成后保存 A、B。切换时沿用当前播放位置，保留真实电平。快照保存在此浏览器。',
                'Save A and B after rendering. Switching follows the playhead with original levels. Snapshots stay in this browser.',
              )}
            </small>
            <div className="row">
              {source && action(source, t('原声', 'Input'), 'input')}
              {session.bounce &&
                action(session.bounce.master, t('当前母带', 'Current mix'), 'master')}
            </div>
            {slots.map((slot, i) => {
              const snap = stored[i],
                b = snap?.session.bounce
              return (
                <div key={slot} className="compare-slot">
                  <div className="row">
                    <h3>{slot}</h3>
                    {snap && <small>{new Date(snap.created).toLocaleTimeString()}</small>}
                    <button
                      className="mini"
                      data-testid={'save-' + slot}
                      disabled={
                        busy || !session.bounce || b?.projectKey === session.bounce.projectKey
                      }
                      onClick={() => void save(i)}
                    >
                      <Save />
                      {snap ? t('更新', 'Update') : t('保存', 'Save')} {slot}
                    </button>
                  </div>
                  {b ? (
                    <>
                      <small>
                        {secondsText(b.master.length / b.master.rate)} · {sr(b.master.rate)} ·{' '}
                        {b.meter.lufs.toFixed(1)} LUFS · {b.meter.truePeak.toFixed(1)} dBTP
                      </small>
                      <div className="row">
                        {action(
                          { ...b.master, name: '[' + slot + '] ' + b.master.name },
                          t('试听 ', 'Listen ') + slot,
                          slot,
                        )}
                        <button
                          className="text-btn"
                          data-testid={'restore-' + slot}
                          onClick={() => {
                            restore(snap!.session)
                            show(false)
                          }}
                        >
                          <Copy />
                          {t('打开为副本', 'Open as copy')}
                        </button>
                      </div>
                    </>
                  ) : (
                    <small>{t('尚未保存快照', 'No snapshot saved')}</small>
                  )}
                </div>
              )
            })}
          </div>
        </Dialog>
      )}
    </>
  )
}
