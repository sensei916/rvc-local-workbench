import { useState } from 'react'
import {
  LockKeyhole,
  LockKeyholeOpen,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Flag,
  Copy,
  Repeat2,
  Trash2,
} from 'lucide-react'
import { useT } from '../i18n'
import {
  allClips,
  endTick,
  duplicate,
  lengthSeconds,
  newLane,
  seconds,
  tick,
  uid,
  type Project,
  type Lane,
} from '../timeline/model'
import { Icon, Dialog, NumberBox, type Edit } from './ui'

export function Arrange({
  p,
  edit,
  cursor,
  sel,
  activate,
  select,
  close,
  seek,
}: {
  p: Project
  edit: Edit
  cursor: () => number
  sel: string[]
  activate: (id: string) => void
  select: (ids: string[]) => void
  close: () => void
  seek: (n: number) => void
}) {
  const t = useT()
  const [name, label] = useState(''),
    [destination, move] = useState('')
  const len = lengthSeconds(p),
    all = allClips(p),
    chosen = all.filter((x) => sel.includes(x.id))
  const first = chosen[0],
    locked = chosen.some((x) => x.locked)
  const left = p.region ? seconds(p.region.from) : 0,
    right = p.region ? seconds(p.region.until) : len
  function region(a: number, b: number) {
    if (a < 0 || b <= a || b > len + 0.000001) return
    edit((q) => {
      q.region = { from: tick(a), until: tick(Math.min(b, len)) }
      q.loop = true
    })
  }
  function copy() {
    if (!chosen.length) return
    const ids: string[] = []
    let to = destination
    edit((q) => {
      if (!to) {
        const lane = newLane(t('片段副本', 'Copies'), 'double', q.tracks.length)
        q.tracks.push(lane)
        to = lane.id
      }
      for (const part of chosen) {
        const c = duplicate(q, part.id, to)
        delete c.locked
        ids.push(c.id)
      }
    })
    if (ids.length) {
      select(ids)
      activate(to)
      close()
    }
  }
  const laneEdit = (id: string, fn: (l: Lane) => void) =>
    edit((q) => fn(q.tracks.find((x) => x.id === id)!))
  const reorder = (i: number, n: number) =>
    edit((q) => {
      q.tracks.splice(i + n, 0, ...q.tracks.splice(i, 1))
    })
  return (
    <Dialog title={t('编排与标记', 'Arrangement')} close={close} large>
      <div className="arrange-tools">
        <div className="compose-stack">
          <div className="row">
            <h3>
              <Repeat2 />
              {t('循环区', 'Loop range')}
            </h3>
            <button
              className="mini"
              data-testid="toggle-loop"
              aria-pressed={!!p.loop}
              disabled={len < 0.001}
              onClick={() =>
                edit((q) => {
                  q.region ??= { from: 0, until: tick(len) }
                  q.loop = !q.loop
                })
              }
            >
              {p.loop ? t('已开启', 'On') : t('开启', 'Enable')}
            </button>
          </div>
          <div className="fields">
            <NumberBox
              label={t('循环起点 s', 'Loop in s')}
              min={0}
              max={Math.max(0, right - 0.001)}
              value={left}
              step={0.001}
              set={(x) => region(x, right)}
            />
            <NumberBox
              label={t('循环终点 s', 'Loop out s')}
              min={Math.min(left + 0.001, len)}
              max={len}
              value={right}
              step={0.001}
              set={(x) => region(left, x)}
            />
          </div>
          <div className="row">
            <button
              className="mini"
              disabled={!first}
              data-testid="loop-selection"
              onClick={() =>
                region(
                  seconds(Math.min(...chosen.map((x) => x.at))),
                  seconds(Math.max(...chosen.map((x) => endTick(p, x)))),
                )
              }
            >
              {t('循环选中片段', 'Loop selection')}
            </button>
            <button
              className="mini"
              disabled={!p.region}
              onClick={() =>
                edit((q) => {
                  delete q.region
                  q.loop = false
                })
              }
            >
              {t('清除区域', 'Clear range')}
            </button>
          </div>
          <h3>
            <Flag />
            {t('标记', 'Markers')} · {p.markers.length}
          </h3>
          <div className="row">
            <input
              type="text"
              value={name}
              maxLength={100}
              aria-label={t('标记名称', 'Marker name')}
              placeholder={t('主歌、转场…', 'Marker name')}
              onChange={(e) => label(e.target.value)}
            />
            <button
              className="mini"
              data-testid="mark"
              disabled={p.markers.length >= 2048 || !len}
              onClick={() => {
                edit((q) => {
                  q.markers.push({
                    name: name.trim() || 'M' + (p.markers.length + 1),
                    id: uid(),
                    at: tick(Math.min(len, cursor())),
                  })
                })
                label('')
              }}
            >
              {t('在此标记', 'Mark here')}
            </button>
          </div>
          <div className="mark-list">
            {[...p.markers]
              .sort((a, b) => a.at - b.at)
              .map((m) => (
                <div className="row" key={m.id}>
                  <button
                    className="text-btn"
                    title={m.name}
                    onClick={() => {
                      seek(seconds(m.at))
                      close()
                    }}
                  >
                    {m.name}
                  </button>
                  <NumberBox
                    label="s"
                    value={seconds(m.at)}
                    step={0.001}
                    min={0}
                    max={Math.max(len, seconds(m.at))}
                    set={(v) => edit((q) => (q.markers.find((k) => k.id === m.id)!.at = tick(v)))}
                  />
                  <Icon
                    title={t('移除标记', 'Delete marker')}
                    onClick={() =>
                      edit((q) => (q.markers = q.markers.filter((k) => k.id !== m.id)))
                    }
                  >
                    <Trash2 />
                  </Icon>
                </div>
              ))}
          </div>
          <h3>
            <Copy />
            {t('选中片段', 'Selected clips')} · {chosen.length}
          </h3>
          <div className="row">
            <button
              data-testid="lock-clip"
              className="mini"
              disabled={
                !first || p.tracks.some((l) => l.locked && l.clips.some((x) => sel.includes(x.id)))
              }
              aria-pressed={locked}
              onClick={() =>
                edit((q) => {
                  for (const x of allClips(q)) if (sel.includes(x.id)) x.locked = !locked
                })
              }
            >
              {locked ? <LockKeyholeOpen /> : <LockKeyhole />}
              {locked ? t('解锁片段', 'Unlock clips') : t('锁定片段', 'Lock clips')}
            </button>
            <button
              className="mini"
              disabled={!all.length}
              onClick={() =>
                select(p.tracks.flatMap((l) => (l.hidden ? [] : l.clips.map((x) => x.id))))
              }
            >
              {t('全选可见', 'Select visible')}
            </button>
          </div>
          <select
            value={destination}
            aria-label={t('复制到轨道', 'Copy to track')}
            onChange={(e) => move(e.target.value)}
          >
            <option value="">{t('新建轨道', 'New track')}</option>
            {p.tracks
              .filter((l) => !l.locked && !l.hidden)
              .map((l) => (
                <option value={l.id} key={l.id}>
                  {l.name}
                </option>
              ))}
          </select>
          <button
            className="soft"
            data-testid="copy-lane"
            disabled={
              !first ||
              (!destination && p.tracks.length >= 128) ||
              all.length + chosen.length > 4096
            }
            onClick={copy}
          >
            {t('原位复制到目标轨道', 'Copy at same position')}
          </button>
        </div>
        <div className="compose-stack">
          <h3>{t('轨道管理', 'Manage tracks')}</h3>
          <small>
            {t(
              '隐藏只影响显示。轨道锁定后仍可混音。',
              'Hidden tracks stay in the mix. Locks protect audio edits.',
            )}
          </small>
          {!p.tracks.length && <small>{t('请先添加轨道。', 'Add a track first.')}</small>}
          {p.tracks.map((l, i) => (
            <div className="arrange-lane" key={l.id} data-track-order={i}>
              <button
                className="text-btn"
                disabled={l.hidden}
                onClick={() => {
                  activate(l.id)
                  select(l.clips.map((x) => x.id))
                  close()
                }}
              >
                {i + 1 + ' · ' + l.name}
              </button>
              <div className="row">
                <Icon title={t('上移', 'Move up')} disabled={!i} onClick={() => reorder(i, -1)}>
                  <ArrowUp />
                </Icon>
                <Icon
                  title={t('下移', 'Move down')}
                  disabled={i === p.tracks.length - 1}
                  onClick={() => reorder(i, 1)}
                >
                  <ArrowDown />
                </Icon>
                <Icon
                  title={l.locked ? t('解锁轨道', 'Unlock track') : t('锁定轨道', 'Lock track')}
                  aria-pressed={!!l.locked}
                  onClick={() => {
                    laneEdit(l.id, (x) => (x.locked = !l.locked))
                    if (destination === l.id) move('')
                  }}
                >
                  {l.locked ? <LockKeyhole /> : <LockKeyholeOpen />}
                </Icon>
                <Icon
                  title={l.hidden ? t('显示轨道', 'Show track') : t('隐藏轨道', 'Hide track')}
                  aria-pressed={!!l.hidden}
                  onClick={() => {
                    laneEdit(l.id, (x) => (x.hidden = !l.hidden))
                    if (!l.hidden) {
                      select(sel.filter((v) => !l.clips.some((x) => x.id === v)))
                      if (destination === l.id) move('')
                    }
                  }}
                >
                  {l.hidden ? <EyeOff /> : <Eye />}
                </Icon>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Dialog>
  )
}
