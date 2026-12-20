import { useState, useContext } from 'react'
import {
  Search,
  SlidersHorizontal,
  Play,
  Square,
  Heart,
  Check,
  AudioLines,
  X,
  ChevronDown,
} from 'lucide-react'
import type { Voice } from '../../contracts/engine'
import { English, useT, groups } from '../../i18n'
import { Layer } from '../glass'
export function Timbre({ voice }: { voice: Voice }) {
  const seed = Array.from(voice.id).reduce((s, k) => s + k.charCodeAt(0), 0)
  const hue = [217, 156, 23, 334, 190, 356, 244, 44, 175][seed % 9]
  return (
    <span
      aria-hidden
      className="timbre"
      style={{ color: 'hsl(' + hue + ' 72% 51%)' }}
    >
      {Array.from({ length: 11 }, (_, i) => (
        <i
          key={i}
          style={{
            height:
              Math.round(
                4 +
                  22 *
                    Math.abs(Math.sin(i * seed * 0.01 + 0.3)) *
                    Math.sin((Math.PI * (i + 1)) / 12),
              ) + 'px',
          }}
        />
      ))}
    </span>
  )
}
export function Library({
  voices,
  id,
  choose,
  preview,
  sounding,
  fav,
  favorite,
  compare,
  compared,
  comparison,
  collections,
  manage,
  locked,
}: {
  voices: Voice[]
  id: string
  choose: (v: Voice) => void
  preview: (v: Voice) => void
  sounding: string
  fav: string[]
  favorite: (v: Voice) => void
  compare: boolean
  compared: string[]
  comparison: () => void
  collections: { name: string; ids: string[] }[]
  manage: () => void
  locked: boolean
}) {
  const [query, search] = useState(''),
    [group, filter] = useState(''),
    [list, find] = useState(''),
    [wide, expand] = useState(false)
  const t = useT(),
    en = useContext(English)
  const visible = voices.filter(
    (v) =>
      (!query ||
        [v.id, v.zh, v.en, v.group]
          .join(' ')
          .toLowerCase()
          .includes(query.trim().toLowerCase())) &&
      (!group || v.group === group) &&
      (!list || collections.find((c) => c.name === list)?.ids.includes(v.id)),
  )
  const name = (v: Voice) => (en ? v.en : v.zh)
  return (
    <aside
      className={'library ' + (wide ? 'expanded' : '')}
      aria-label={t('声线库', 'Voice library')}
    >
      <div className="libHead">
        <h2>
          {t('声线库', 'Voices')} <small>{visible.length}</small>
        </h2>
        <button
          className="link"
          disabled={locked}
          aria-pressed={compare}
          onClick={comparison}
        >
          <AudioLines />
          {compare ? t('退出对比', 'End comparison') : t('对比试听', 'Compare')}
        </button>
      </div>
      <div className="find">
        <label data-glass-host="" className="search">
          <Layer still />
          <Search />
          <input
            type="search"
            placeholder={t('搜索角色或声线', 'Search voices')}
            value={query}
            onFocus={() => expand(true)}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <button
          data-glass-host=""
          aria-label={t('管理合集', 'Collections')}
          className="filter"
          onClick={manage}
        >
          <Layer />
          <SlidersHorizontal />
        </button>
      </div>
      <div className="filters">
        <button
          aria-pressed={!list && !group}
          onClick={() => {
            filter('')
            find('')
          }}
        >
          {t('全部', 'All')}
        </button>
        <button
          aria-pressed={list === '♥'}
          onClick={() => {
            find(list === '♥' ? '' : '♥')
            filter('')
          }}
        >
          <Heart size={14} />
          {t('收藏', 'Saved')}
        </button>
        <label className="pick" data-active={!!group}>
          <span>
            {group
              ? en
                ? (groups[group] ?? group)
                : group
              : t('学园', 'School')}
          </span>
          <ChevronDown />
          <select
            aria-label={t('学园', 'School')}
            value={group}
            onChange={(e) => {
              filter(e.target.value)
              find('')
            }}
          >
            <option value="">{t('所有学园', 'All schools')}</option>
            {[...new Set(voices.map((v) => v.group))].map((g) => (
              <option key={g} value={g}>
                {en ? (groups[g] ?? g) : g}
              </option>
            ))}
          </select>
        </label>
        <label className="pick" data-active={!!list && list !== '♥'}>
          <span>{list && list !== '♥' ? list : t('合集', 'Lists')}</span>
          <ChevronDown />
          <select
            aria-label={t('合集筛选', 'Filter lists')}
            value={list === '♥' ? '' : list}
            onChange={(e) => {
              find(e.target.value)
              filter('')
              if (e.target.value === '@') {
                find('')
                manage()
              }
            }}
          >
            <option value="">{t('所有合集', 'All lists')}</option>
            {collections
              .filter((c) => c.name !== '♥')
              .map((c) => (
                <option key={c.name}>{c.name}</option>
              ))}
            <option value="@">{t('管理合集…', 'Edit lists…')}</option>
          </select>
        </label>
      </div>
      {compare && (
        <p className="compareNote">
          {t(
            '选 2–3 个声线，用同一段声音对比',
            'Choose 2–3 voices for the same clip',
          )}{' '}
          · {compared.length}/3
        </p>
      )}
      <div className="voiceGrid" key={group + '_' + list + query}>
        {visible.map((v) => {
          const active = compare ? compared.includes(v.id) : id === v.id
          return (
            <article key={v.id} data-selected={active} className="voice">
              <button
                className="portrait"
                aria-label={name(v)}
                aria-pressed={active}
                disabled={locked}
                onClick={() => choose(v)}
              >
                <Timbre voice={v} />
                <span className="caption">
                  <strong>
                    {name(v)}
                    {v.cached && <i className="dot" />}
                  </strong>
                  <small>
                    {en ? (groups[v.group] ?? v.group) : v.group}{' '}
                    {v.center ? ' · ' + v.center + ' Hz' : ''}
                  </small>
                </span>
                {active && (
                  <i className="chosen">
                    {compare ? 'ABC'[compared.indexOf(v.id)] : <Check />}
                  </i>
                )}
              </button>
              <button
                className="hear"
                disabled={locked}
                title={t('试听 3 秒', 'Play 3 seconds') + ' · ' + name(v)}
                onClick={() => preview(v)}
              >
                {sounding === v.id ? (
                  <Square fill="currentColor" />
                ) : (
                  <Play fill="currentColor" />
                )}
              </button>
              <button
                className="heart"
                aria-pressed={fav.includes(v.id)}
                aria-label={t('收藏 ', 'Save ') + name(v)}
                onClick={() => favorite(v)}
              >
                <Heart fill={fav.includes(v.id) ? 'currentColor' : 'none'} />
              </button>
            </article>
          )
        })}
        {!visible.length && (
          <button
            className="empty"
            onClick={() => {
              search('')
              filter('')
              find('')
            }}
          >
            {t('没有匹配项，清除筛选', 'No matches. Clear filters')} <X />
          </button>
        )}
      </div>
      <button className="expand" onClick={() => expand(!wide)}>
        {wide
          ? t('收起声线库', 'Collapse')
          : t('展开全部声线', 'Browse all voices')}
        <ChevronDown />
      </button>
    </aside>
  )
}
