import { message } from '../i18n'
import type { Translate } from './ui'
export const pref = (k: string, defaultValue = '') => {
  try {
    return (
      localStorage.getItem('vela.v3.' + k) ?? localStorage.getItem('vela.v2.' + k) ?? defaultValue
    )
  } catch {
    return defaultValue
  }
}
export const keep = (k: string, val: string) => {
  try {
    localStorage.setItem('vela.v3.' + k, val)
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
  const resource = text
    .match(/(?:models\/)?[a-z\d_./-]+\.(?:onnx|bin|afm|json)\b/i)?.[0]
    ?.slice(-110)
  const fetchReason = text.match(
    /HTTP \d{3}|SHA-256|TIMEOUT|INCOMPLETE|FETCH|ETAG|RANGE CHANGED|SOURCE (?:METADATA )?UNAVAILABLE/i,
  )?.[0]
  if (resource || fetchReason?.startsWith('HTTP')) {
    const suffix = [fetchReason, resource].filter(Boolean).join(' · ')
    if (suffix && !/ASSET |PROJECT |TAKE /.test(text)) return message(e, t) + ' ' + suffix
  }
  const rules: [RegExp, string, string][] = [
    [
      /OUTPUT UNAVAILABLE/,
      '音频输出没有响应。请检查系统播放设备或站点声音权限后重试，仍可直接导出。',
      'Audio output is unavailable. Check your device and site audio permissions, then retry. Export is still available.',
    ],
    [
      /NotReadableError/,
      '录音设备正被占用或无法访问。请确认输入设备后重试。',
      'Input device unavailable. Check the microphone and retry.',
    ],
    [
      /QUEUE STORAGE FULL/,
      '本机空间不足，队列已暂停。请先备份，再清理可重建的缓存并继续。隐私窗口可改用普通窗口导入备份。',
      'Storage is full. Back up your work, clear derived data and resume. In private mode, import a backup in a regular window.',
    ],
    [
      /Quota|NO SPACE|STORAGE FULL/i,
      '本机空间不足。请先备份工程，再清理可重建的缓存。',
      'Storage is full. Back up the project before clearing derived data.',
    ],
    [
      /AUDIO EMPTY/,
      '此音频没有样本，请选择包含声音的文件。',
      'No samples. Choose a non-empty audio file.',
    ],
    [
      /TAKE OWNED/,
      '此录音正在另一标签页使用，请稍后到项目库重试。',
      'Another tab is using this take. Try Projects again later.',
    ],
    [
      /TAKE LENGTH|TAKE CHECKSUM|TAKE EMPTY|TAKE KEY/,
      '录音为空或未通过校验，原工程已保留。请检查项目库内的录音草稿。',
      'Empty or invalid take. Your project is intact. Check recording drafts in Projects.',
    ],
    [
      /TAKE SLOW|CAPTURE PROCESSOR|CAPTURE LOST/,
      '录音中断。已写入的部分保留在项目库的录音草稿中，请检查输入设备和空间。',
      'Capture interrupted. Check input and storage. Committed packets remain in Projects.',
    ],
    [
      /CAPTURE SECURE|CAPTURE WORKLET/,
      '此浏览器无法录音。请在支持 AudioWorklet 的浏览器中使用 HTTPS 或本机启动器，也可选用音频文件。',
      'Use HTTPS or a local launcher with AudioWorklet support, or select an audio file.',
    ],
    [
      /CAPTURE PERMISSION TIMEOUT|CAPTURE START TIMEOUT/,
      '等待麦克风超时。请检查权限并重试，或改用音频文件。',
      'Microphone timed out. Check permissions and retry or import an audio file.',
    ],
    [
      /ALIGN RANGE/,
      '对齐超出可伸缩范围，请改选较近的标记、节拍或移动整个片段。',
      'Pick a closer point or move the entire clip. The stretch range is 0.5–2×.',
    ],
    [
      /HARMONY RANGE|STACK SIZE/,
      '请检查声部数量、偏移和移调范围。',
      'Check part count, delay and pitch limits.',
    ],
    [
      /ISOLATE VOCAL/,
      '请先添加独立人声，避免多次叠加伴奏。',
      'Add isolated vocals to avoid doubling the backing.',
    ],
    [
      /AFM DRY ONLY/,
      '合成音色仅适用于干声。请导入独立人声，或在确认素材为干声后切换输入模式。',
      'This timbre takes isolated vocals. Import a dry vocal or select Dry if the input is already isolated.',
    ],
    [
      /AFM NOT INSTALLED|AFM SHA-256|AFM PIN|AFM LENGTH|AFM COEFFICIENT|AFM SHAPE/,
      '音色文件缺失或校验未通过。请从模型库重新安装对应修订。',
      'Timbre missing or invalid. Reinstall the exact revision from Models.',
    ],
    [
      /AFM TRIAL|MODEL TRIAL/,
      '模型试算未通过。请重新校验文件、采样率和基础网络。',
      'Trial failed. Verify model, sample rate and base networks.',
    ],
    [
      /WORKER LOST|WORKER TIMEOUT|WORKER_MESSAGE/,
      '计算线程中断。请在任务队列继续，已完成的阶段会先校验再复用。',
      'Worker interrupted. Resume from the queue to reuse verified stages.',
    ],
    [
      /JOB OWNED/,
      '此任务由另一个标签页运行，请在原标签页操作或关闭后刷新。',
      'Another tab owns this job. Use that tab or close it and reload.',
    ],
    [
      /PROJECT OWNER|PROJECT STALE/,
      '此工程已由另一标签页编辑。请另存副本，或重新打开最新版本。',
      'This project changed in another tab. Save a copy or reopen the latest version.',
    ],
    [
      /V2 MIGRATION/,
      '部分旧工程未迁移，原档已保留。请检查空间，或在 2.0 中导出备份再导入。',
      'Some 2.0 projects could not be copied. Check free space or import a backup from 2.0. Originals are intact.',
    ],
    [
      /CLIP LOCKED|TRACK LOCKED/,
      '请先解锁片段或轨道再编辑。',
      'Unlock the clip or track before editing.',
    ],
    [
      /AUDIO WAV|PCM NOT FINITE/,
      'WAV 数据损坏、为空或包含无效样本。请重新导出标准 PCM 或浮点 WAV。',
      'Empty, damaged, or invalid WAV. Export as standard PCM or float WAV and retry.',
    ],
    [
      /SPLIT RANGE/,
      '把播放头移到要分割的片段内部。',
      'Move the playhead inside the selected clip.',
    ],
    [
      /ZIP PATH|ZIP SIZE|ZIP COUNT|ZIP DIRECTORY|ZIP HEADER|ZIP CRC|ZIP FORMAT|PROJECT DIGEST|PROJECT ASSET|PROJECT FORMAT/,
      '工程或压缩包校验失败，原工程未被覆盖。请检查备份及 3.5 GiB 限制。',
      'Invalid archive or project. Your existing session was kept. Check the 3.5 GiB limit.',
    ],
    [
      /NO AUDIBLE|SELECT CLIP/,
      '请选择可听片段，并检查静音或独听状态。',
      'Select an audible clip and check mute and solo.',
    ],
    [
      /MIX FRAME LIMIT/,
      '母带超过 9600 万帧。请分段，或在专业 Studio 调整母带采样率。',
      'The master exceeds 96 million frames. Split the project or change the master rate in Studio.',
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
      /CODEC FAILED/,
      '导出编码失败。母带仍保留，可重试或选择浮点 WAV。',
      'Encoding failed. Your master is intact. Retry or choose float WAV.',
    ],
    [
      /CODEC COVER/,
      '封面图无法读取，请移除封面或改用其他图片。',
      'Cannot read the cover image. Remove it or choose another image.',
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
