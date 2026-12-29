import { message } from '../i18n'
import type { Translate } from './ui'
export const pref = (k: string, defaultValue = '') => {
  try {
    return localStorage.getItem('vela.v2.' + k) ?? defaultValue
  } catch {
    return defaultValue
  }
}
export const keep = (k: string, val: string) => {
  try {
    localStorage.setItem('vela.v2.' + k, val)
  } catch {}
}
export function sources() {
  try {
    const values = JSON.parse(pref('licensed-origins', '[]'))
    if (Array.isArray(values) && values.every((v) => typeof v === 'string'))
      return values as string[]
  } catch {}
  return []
}
export function explain(e: unknown, t: Translate) {
  const text = String(e)
  const rules: [RegExp, string, string][] = [
    [
      /SPLIT RANGE/,
      '把播放头移到要分割的片段内部。',
      'Move the playhead inside the selected clip.',
    ],
    [
      /ZIP PATH|ZIP SIZE|ZIP COUNT|ZIP DIRECTORY|ZIP HEADER|ZIP CRC|ZIP FORMAT|PROJECT DIGEST|PROJECT ASSET|PROJECT FORMAT/,
      '工程或压缩包校验失败，原工程未被覆盖。请检查备份及 640 MiB 限制。',
      'Invalid archive or project. Your existing session was kept. Check the 640 MiB limit.',
    ],
    [
      /NO AUDIBLE|SELECT CLIP/,
      '请选择可听片段，并检查静音或独听状态。',
      'Select an audible clip and check mute and solo.',
    ],
    [
      /MIX MEMORY|QUEUE MEMORY|out of memory/,
      '内存不足，队列已暂停。请保存工程并分段处理，或换用更大内存的设备。',
      'Not enough memory. The queue is paused. Back up and split the project or use a larger device.',
    ],
    [
      /RIGHTS REQUIRED|LICENSE PENDING|PRIVATE PROFILE|UNAPPROVED SOURCE/,
      '缺少获权的模型文件，请到模型库导入或确认授权。',
      'Import licensed models or confirm your rights in Models.',
    ],
    [
      /VOICE ·/,
      '当前设备缺少工程指定的声线，请导入原修订。',
      'Install the exact voice revision used by this project.',
    ],
    [
      /AUDIO SIZE|AUDIO LIMIT|CHANNELS|AUDIO RATE/,
      '音频超过当前限制。支持单声道或立体声，请分段导入。',
      'Use mono or stereo audio within the file and duration limits.',
    ],
    [
      /PROJECT LENGTH|PROJECT SOURCE/,
      '工程长度或音源不符合要求。',
      'Check the source and timeline length.',
    ],
    [
      /ASSET SHA-256/,
      '本机文件摘要不符，已停止读取。请从完整的工程 ZIP 恢复。',
      'An audio checksum failed. Restore a complete project ZIP.',
    ],
    [
      /ASSET MISSING|ASSET INCOMPLETE|NOT FOUND/,
      '本机原音缺失，请从工程备份恢复。',
      'Local audio is missing. Restore a project backup.',
    ],
    [
      /CODEC|RECORDER/,
      '当前浏览器未能完成编码。可以导出浮点 WAV。',
      'This codec failed. Export a float WAV instead.',
    ],
    [
      /AUDIO CLOCK/,
      '无法确认音频原生采样率。请导出 PCM WAV 后再试。',
      'No verified source sample rate. Please import a PCM WAV.',
    ],
    [
      /AUDIO DECODE|EncodingError/,
      '无法解码此音频。请尝试 PCM WAV。',
      'Unable to decode this file. Try a PCM WAV.',
    ],
    [
      /STALE REVISION/,
      '工程引用的模型已更改，请重新选择声线以确认。',
      'The model changed. Select the voice again to confirm the revision.',
    ],
  ]
  const rule = rules.find(([pattern]) => pattern.test(text))
  return rule
    ? t(rule[1], rule[2]) +
        (text.includes(' · ') ? ' ' + text.split(' · ').at(-1)?.slice(0, 90) : '')
    : message(e, t)
}
