import type { Voice } from '../contracts/engine'
import type { Project } from '../timeline/model'
import { mixBudget } from '../projects/budget'
import { useT } from '../i18n'

export function SpaceHint({ p, voices }: { p: Project; voices: readonly Voice[] }) {
  const t = useT()
  const b = mixBudget(p, voices)
  if (!b || b.bytes < 96 * 2 ** 20) return null
  const size =
    b.bytes >= 2 ** 30
      ? (b.bytes / 2 ** 30).toFixed(2) + ' GiB'
      : Math.ceil(b.bytes / 2 ** 20) + ' MiB'
  return (
    <small className="note" data-testid="mix-space" role="status">
      {b.exceeds
        ? t(
            '母带超过 9600 万帧。请分段，或调整母带采样率。',
            'Over 96 million master frames. Split the project or choose another master rate.',
          )
        : t('分轨和母带等约需 ', 'Stems and mix buses need about ') +
          size +
          t(
            '。换声、导出另计。长工程建议使用普通浏览窗口并备份。',
            ' before voice processing and export. Use a regular window and keep backups.',
          )}
    </small>
  )
}
