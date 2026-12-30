import { useEffect, useState } from 'react'
import type { Voice, VoiceStudioAdapter } from '../contracts/engine'
import { useT } from '../i18n'
import { pref } from './local'
import { isPalette } from '../engine/palette/registry'
import { getProjects, archived, studioDB } from '../projects/store'
import { allClips, type Session } from '../timeline/model'

export const tagKey = (v: Voice) => 'tag.' + v.id + '.' + v.hash
const changed = 'vela-local-tag-update'
export function tags(v: Voice) {
  if (isPalette(v.id)) return { language: '∗', style: v.id === 'aurora-lumen' ? 'Lumen' : 'Amber' }
  try {
    const raw = JSON.parse(pref(tagKey(v), '{}'))
    return {
      language: typeof raw.language === 'string' ? raw.language : '',
      style: typeof raw.style === 'string' ? raw.style : '',
    }
  } catch {
    return { language: '', style: '' }
  }
}
export function PersonalTags({ v }: { v: Voice }) {
  const t = useT()
  const [edit, set] = useState(() => tags(v)),
    [status, notify] = useState('')
  function save() {
    try {
      localStorage.setItem(
        'vela.v3.' + tagKey(v),
        JSON.stringify({ language: edit.language.trim(), style: edit.style.trim() }),
      )
      notify(t('标签已保存在本机', 'Labels saved locally'))
      window.dispatchEvent(new Event(changed))
    } catch {
      notify(t('请允许本机存储后重试。', 'Allow local storage and retry.'))
    }
  }
  if (isPalette(v.id))
    return (
      <small>
        {t('不限定语种。仅处理频谱包络。', 'Language independent. Spectral envelope only.')}
      </small>
    )
  return (
    <details>
      <summary>{t('个人分类标签', 'Personal labels')}</summary>
      <div className="compose-stack">
        <small>
          {t(
            '仅用作本机筛选。来源未声明的语种与风格默认留空。',
            'Local filters only. Unknown languages and styles are left blank.',
          )}
        </small>
        <div className="fields">
          {(['language', 'style'] as const).map((k, i) => (
            <label key={k} className="field">
              {i ? t('风格标签', 'Style label') : t('语种标签', 'Language label')}
              <input
                type="text"
                maxLength={32}
                value={edit[k]}
                onChange={(e) => {
                  notify('')
                  set({ ...edit, [k]: e.target.value })
                }}
              />
            </label>
          ))}
        </div>
        <button className="mini" data-testid="save-tags" onClick={save}>
          {t('保存标签', 'Save labels')}
        </button>
        <small role="status">{status}</small>
      </div>
    </details>
  )
}
const empty = { rate: '', rights: '', language: '', style: '', runtime: '' }
export function useFacets(voices: Voice[]) {
  const t = useT(),
    [chosen, set] = useState(empty)
  const [, revise] = useState(0)
  useEffect(() => {
    const refresh = () => {
      set(empty)
      revise((n) => n + 1)
    }
    window.addEventListener(changed, refresh)
    return () => window.removeEventListener(changed, refresh)
  }, [])
  const rows = voices.map((v) => {
    const afm = isPalette(v.id),
      raw = tags(v)
    return {
      id: v.id,
      rate: v.rate / 1000 + ' kHz',
      rights:
        v.status?.rights === 'original'
          ? t('项目原创', 'Original')
          : v.status?.rights === 'personal'
            ? t('本人许可', 'Personal')
            : t('待授权', 'Pending'),
      language:
        raw.language === '∗'
          ? t('不限语种', 'Language neutral')
          : raw.language || t('语种未知', 'Language unknown'),
      style: afm
        ? v.id === 'aurora-lumen'
          ? t('明亮', 'Bright')
          : t('温暖', 'Warm')
        : raw.style || t('风格未知', 'Style unknown'),
      runtime: afm ? 'CPU · AFM1' : 'WASM / WebGPU*',
    }
  })
  const keys = Object.keys(empty) as (keyof typeof empty)[]
  const found = new Set(
    rows.filter((x) => keys.every((k) => !chosen[k] || chosen[k] === x[k])).map((v) => v.id),
  )
  const count = keys.filter((k) => chosen[k]).length
  const controls = (
    <details className="catalog-facets">
      <summary data-testid="filters">
        {t('更多筛选', 'More filters')}
        {count ? ' · ' + count : ''}
      </summary>
      <div className="filter-grid">
        {keys.map((k, i) => {
          const title = t(
            ['原生采样率', '许可状态', '语种', '风格', '兼容后端'][i],
            ['Native rate', 'Rights', 'Language', 'Style', 'Backend'][i],
          )
          return (
            <label key={k} className="field">
              {title}
              <select
                data-filter={k}
                value={chosen[k]}
                onChange={(e) => set({ ...chosen, [k]: e.target.value })}
              >
                <option value="">{t('不限', 'All')}</option>
                {[...new Set(rows.map((v) => v[k]))].sort().map((label) => (
                  <option key={label} value={label}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          )
        })}
        <button
          className="mini"
          disabled={!count}
          data-testid="reset-filters"
          onClick={() => set(empty)}
        >
          {t('清空筛选', 'Reset filters')}
        </button>
      </div>
      <small>
        {t(
          '* WebGPU 须逐模型试算。未知标签可在详情手工填写。',
          '* WebGPU depends on operator support. Add missing labels in voice details.',
        )}
      </small>
    </details>
  )
  return { controls, found }
}

export async function dependencies(voices: Voice[]) {
  const db = await studioDB()
  const lists = await Promise.all([
    getProjects(),
    archived(),
    db.getAll('checkpoints'),
    db.getAll('jobs'),
  ])
  const sessions: Session[] = [
    ...lists[0],
    ...lists[1],
    ...lists[2].map((s) => s.session),
    ...lists[3].map((job) => ({ project: job.project })),
  ]
  const roster = new Map(voices.map((v) => [v.id, v]))
  const refs = new Map<string, Map<string, string>>()
  for (const session of sessions) {
    const p = session?.project
    if (!p || !Array.isArray(p.tracks)) continue
    for (const clip of allClips(p)) {
      const name = clip?.voice
      if (!name) continue
      const keys = isPalette(name)
        ? [name + '.afm']
        : [
            name + '.onnx',
            name + '/retrieval.bin',
            'rmvpe.onnx',
            roster.get(name)?.encoder,
            ...(clip.mode === 'song' ? ['Kim_Vocal_2.onnx'] : []),
          ]
      for (const k of keys) {
        if (!k) continue
        if (!refs.has(k)) refs.set(k, new Map())
        refs.get(k)!.set(p.id, p.title)
      }
    }
  }
  return refs
}
type Cache = Awaited<ReturnType<VoiceStudioAdapter['getCacheStatus']>>
export function ResourceUse({
  item,
  all,
  refs,
}: {
  item: Cache['items'][number]
  all: Cache
  refs?: Awaited<ReturnType<typeof dependencies>>
}) {
  const t = useT(),
    k = item.logical ?? item.key,
    names = Array.from(refs?.get(k)?.values() ?? [])
  const active = all.active?.[k] ?? k
  const revisions = all.items.filter((x) => (x.logical ?? x.key) === k).length
  return (
    <small className="resource-impact">
      {revisions > 1 &&
        (item.key === active ? t('在用版本', 'Active') : t('备用版本', 'Alternate'))}
      {revisions > 1 && ' · '}
      {names.length
        ? t('可能影响 ', 'Used by up to ') +
          names.length +
          t(' 个工程', ' projects') +
          ' · ' +
          names.slice(0, 3).join(' / ') +
          (names.length > 3 ? '…' : '')
        : t('未找到关联工程', 'No linked project found')}
    </small>
  )
}
