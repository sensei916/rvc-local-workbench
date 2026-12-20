import { createContext, useContext } from 'react'
export const English = createContext(false)
export function useT() {
  const en = useContext(English)
  return (zh: string, eng: string) => (en ? eng : zh)
}
export const groups: Record<string, string> = {
  什亭之匣: 'Shittim Chest',
  千年: 'Millennium',
  阿拜多斯: 'Abydos',
  格黑娜: 'Gehenna',
  三一: 'Trinity',
  咒术回战: 'Jujutsu Kaisen',
  铁道: 'Star Rail',
  local: 'Local',
}
export const clock = (time: number) =>
  [Math.floor(time / 60), Math.floor(time % 60)]
    .map((v) => String(v).padStart(2, '0'))
    .join(':')
export const fmt = (n: number) =>
  n < 1024
    ? n + ' B'
    : n < 1048576
      ? (n / 1024).toFixed(1) + ' KB'
      : (n / 1048576).toFixed(1) + ' MB'
export function message(error: unknown, t: (a: string, b: string) => string) {
  const m = String(error)
  if (/NO_PREVIEW|PREVIEW_DURATION/.test(m))
    return t(
      '没有可用的 3 秒样片。可在模型中添加，或切到演示听提示音。',
      'No three-second clip. Add one in Models or switch to Demo tones.',
    )
  if (/Abort|CANCEL/.test(m)) return t('已取消', 'Cancelled')
  if (/SHA|DIGEST|MIRROR|PATH|URL/.test(m))
    return t(
      '资源校验未通过，请检查可信镜像或导入本地文件。',
      'Verification failed. Check your trusted mirror or import local files.',
    )
  if (/NotAllowed|CAPTURE|NotFoundError/.test(m))
    return t(
      '无法录音，请检查麦克风及浏览器权限。',
      'Check your microphone and browser permission.',
    )
  if (/FETCH|HTTP|MISSING|fetch|TIMEOUT|Timeout/.test(m))
    return t(
      '声线资源暂不可用，请在模型设置检查镜像，或改用演示模式。',
      'Resources unavailable. Check the mirror in Models or use Demo mode.',
    )
  if (/Quota/.test(m))
    return t(
      '本地存储空间不足，请清理缓存。',
      'Storage is full. Clear unused data.',
    )
  if (/PPRI|ONNX|LENGTH|SIGNATURE|MODEL|ZIP/.test(m))
    return t(
      '请检查模型、编码器和配套检索文件是否匹配。',
      'Check model, encoder and retrieval file compatibility.',
    )
  if (/NO_PITCH|SILENT/.test(m))
    return t(
      '没有检测到清晰人声，请换一段音频。',
      'No clear voice detected. Try a different take.',
    )
  if (/TIMELINE|RANGE/.test(m))
    return t('请按时间顺序设置分段。', 'Keep segments in chronological order.')
  if (/TTS/.test(m))
    return t('无法合成，请更换文字或语种。', 'Try different text or language.')
  return t(
    '处理失败，请检查音频格式和模型设置。',
    'Check the audio format and model settings.',
  )
}
