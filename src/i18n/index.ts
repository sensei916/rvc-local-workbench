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
  if(/RIGHTS REQUIRED|LICENSE PENDING|PRIVATE PROFILE|UNAPPROVED SOURCE/.test(m))return t('请在模型库导入或确认有权使用的文件。未授权资源不会下载。','Import or authorize your files in Models. Unlicensed downloads are blocked.')+' '+(m.split(' · ')[1]??'')
  if (/NO_PREVIEW|PREVIEW_DURATION/.test(m))
    return t(
      '没有可用的 3 秒样片。可在模型中添加，或切到演示听提示音。',
      'No three-second clip. Add one in Models or switch to Demo tones.',
    )
  if (/Abort|CANCEL/.test(m)) return t('已取消', 'Cancelled')
  if (/MODEL SOURCE NOT PUBLISHED/.test(m))
    return t(
      '现有发布地址缺少这个声线或所需模型文件。你的音频还在；等发布者提供资源后可重试，或导入有权使用的兼容模型。',
      'A required model file is missing from the publisher’s configured addresses. Your audio is still loaded. Retry when the files are published, or import compatible models you may use.',
    )
  if (/MODEL SOURCE AVAILABILITY UNKNOWN/.test(m))
    return t(
      '暂时无法确认所需模型文件可下载。没有下载模型，你的音频还在。可重试检查。',
      'Model availability could not be confirmed. No model was downloaded. Your audio is still loaded; retry the check.',
    )
  if (/LOCAL MODELS MISSING/.test(m))
    return t(
      '仅本地模式缺少所需模型，未向镜像发出请求。请导入有权使用的兼容模型，或在设置中允许下载。',
      'Local-only mode is missing a model. No mirror was contacted. Import compatible models you may use, or enable downloads in Settings.',
    )
  if (/MODEL DOWNLOAD NOT APPROVED/.test(m))
    return t('所需模型已变化，请重新确认。', 'The model requirements changed. Please confirm again.')
  if (/SOURCE (METADATA )?UNAVAILABLE/.test(m))
    return t('暂时连不上模型来源。你的音频还在，稍后可直接重试。', 'The model source cannot be reached. Your audio is still loaded; try again later.')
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
  const retry = m.match(/HTTP 429 · Retry-After (\d+)s/)
  if (retry) {
    const seconds = Number(retry[1])
    return t(
      '来源暂时限流，请约 ' + seconds + ' 秒后重试。已校验并缓存的分块会复用。',
      'The source is rate-limiting downloads. Retry in about ' + seconds + ' seconds; verified cached parts are reused.',
    )
  }
  if (/FETCH|HTTP|MISSING|fetch|TIMEOUT|Timeout/.test(m))
    return t(
      '暂时取不到声线资源，已校验并缓存的文件和分块会保留。你可以重试或检查模型来源。',
      'Voice files could not be fetched. Verified cached files and parts are kept. Retry or check the model source.',
    )
  if (/Quota/.test(m))
    return t(
      '本地存储空间不足，请清理缓存。',
      'Storage is full. Clear unused data.',
    )
  if (/PUBLISHER RVC INFERENCE/.test(m))
    return t(
      '这款声线未能在当前浏览器完成全质量推理。你的输入还在；没有换模型，也没有降低采样率。可重试或导入有权使用的兼容版本。',
      'This voice could not finish full-quality inference in this browser. Your input is still loaded; no voice or sample rate was substituted. Retry or import an authorized compatible export.',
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
