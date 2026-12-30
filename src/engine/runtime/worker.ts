import { JobSchedulerV3, exclusiveHeavy } from '../../jobs/scheduler'
export type Update = {
  phase: string
  humanMessageZh: string
  humanMessageEn: string
  percent: number
  etaSec: number | null
  bytesLoaded: number
  bytesTotal: number
  detail: string
}
export type Task = {
  signal?: AbortSignal
  onProgress?: (event: Update) => void
}
const labels: Record<string, [number, number, string, string]> = {
  download: [0, 86, '下载并校验模型分块', 'Downloading verified blocks'],
  trial: [86, 99, '执行本机短段试算', 'Testing this model locally'],
  color: [0, 99, '本机神经音色处理', 'Local neural timbre transfer'],
  input: [0, 95, '分块读取本机音频', 'Reading local audio blocks'],
  arrange: [0, 92, '合成工程轨道', 'Rendering tracks'],
  resume: [0, 0, '读取已校验的检查点', 'Reading verified checkpoint'],
  load: [0, 25, '正在准备模型', 'Preparing models'],
  cached: [0, 25, '正在从本地缓存加载模型', 'Loading verified cached models'],
  backend: [0, 0, '正在启动推理引擎', 'Starting inference'],
  uvr: [25, 45, '正在分离人声和伴奏', 'Separating vocals'],
  pitch: [45, 55, '正在分析音高', 'Tracking pitch'],
  features: [55, 58, '正在提取语音特征', 'Extracting features'],
  rvc: [58, 90, '正在转换声线', 'Converting voice'],
  master: [90, 93, '正在修复人声', 'Restoring vocals'],
  mix: [93, 99, '正在混音和限制峰值', 'Mixing and limiting'],
  done: [100, 100, '处理完成', 'Complete'],
  tts: [0, 90, '正在本地朗读', 'Synthesizing speech'],
  verify: [0, 95, '校验本机音频', 'Verifying local audio'],
  export: [0, 95, '正在编码', 'Encoding audio'],
}
export function events({ signal, onProgress }: Task) {
  const start = performance.now()
  let percent = 0,
    bytesLoaded = 0,
    bytesTotal = 0
  return (phase: string, fraction = 0, detail = '', loaded?: number, total?: number) => {
    signal?.throwIfAborted()
    const [a, b, zh, en] = labels[phase] ?? labels.load
    const step = Number.isFinite(fraction) ? Math.max(0, Math.min(1, fraction)) : 0
    percent = Math.max(percent, Math.round(a + (b - a) * step))
    if (loaded !== undefined) bytesLoaded = loaded
    if (total !== undefined) bytesTotal = total
    onProgress?.({
      phase,
      detail,
      humanMessageZh: zh,
      humanMessageEn: en,
      percent,
      bytesLoaded,
      bytesTotal,
      etaSec: percent
        ? Math.ceil((((performance.now() - start) / 1000) * (100 - percent)) / percent)
        : null,
    })
  }
}
export type Emit = ReturnType<typeof events>
let idleInference: Worker | undefined
let eviction: ReturnType<typeof setTimeout> | undefined
const heavy = new JobSchedulerV3()
const light = new JobSchedulerV3(
  ((globalThis.navigator as Navigator & { deviceMemory?: number })?.deviceMemory ?? 4) < 4 ? 1 : 3,
)
let generation = 0
export function releaseEngines() {
  generation++
  if (eviction) clearTimeout(eviction)
  idleInference?.terminate()
  idleInference = undefined
}
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', releaseEngines)
  // Drop idle sessions on backgrounding. Never terminate an active job.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') releaseEngines()
  })
}
export function run<T>(job: Record<string, unknown>, emit: Emit, signal?: AbortSignal): Promise<T> {
  const action = String(job.action ?? job.kind ?? 'inference')
  const preview = !!job.audition || action === 'monitor' || action === 'monitor-source'
  const lane =
    !job.kind ||
    [
      'join',
      'encode-file',
      'verify-waves',
      'warm',
      'import',
      'mix',
      'tts',
      'flac',
      'mp3',
      'open',
      'save',
      'stems',
      'integer',
      'batch',
      'wave',
      'monitor',
      'monitor-source',
      'aurora-fit',
      'verify-tone',
    ].includes(action)
  const priority = preview
    ? 5
    : action === 'excerpt'
      ? 4
      : action === 'peaks'
        ? 3
        : job.priority === 1
          ? 1
          : 2
  const spawn = () => dispatch<T>(job, emit, signal, !job.kind)
  return lane
    ? heavy.schedule(priority, signal, () => exclusiveHeavy(spawn, signal))
    : light.schedule(priority, signal, spawn)
}
function dispatch<T>(
  job: Record<string, unknown>,
  emit: Emit,
  signal?: AbortSignal,
  inference = false,
): Promise<T> {
  return new Promise((resolve, reject) => {
    signal?.throwIfAborted()
    const token = generation
    const retained = inference ? idleInference : undefined
    if (inference) {
      clearTimeout(eviction)
      idleInference = undefined
    }
    const w =
      retained ??
      new Worker(new URL('../render.worker.ts', import.meta.url), {
        type: 'module',
      })
    let timer: ReturnType<typeof setTimeout>,
      finished = false
    const renew = () => {
      clearTimeout(timer)
      timer = setTimeout(
        () => {
          stop()
          reject(Error('WORKER TIMEOUT · ' + String(job.action ?? job.kind ?? 'RVC')))
        },
        Number(job.watchdogMs) || 150000,
      )
    }
    const stop = (ok = false) => {
      if (finished) return
      finished = true
      clearTimeout(timer)
      signal?.removeEventListener('abort', cancel)
      w.onmessage = null
      w.onmessageerror = null
      w.onerror = null
      if (ok && inference && token === generation && document.visibilityState !== 'hidden') {
        idleInference = w
        const room = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4
        eviction = setTimeout(releaseEngines, room < 4 ? 1500 : 24000)
      } else w.terminate()
    }
    const cancel = () => {
      stop()
      reject(signal?.reason)
    }
    signal?.addEventListener('abort', cancel, { once: true })
    w.onerror = (e) => {
      e.preventDefault?.()
      stop()
      reject(Error('WORKER LOST · ' + (e.message || String(job.action ?? 'RVC'))))
    }
    w.onmessageerror = () => {
      stop()
      reject(Error('WORKER_MESSAGE'))
    }
    w.onmessage = ({ data: d }) => {
      try {
        if (d.stage) {
          renew()
          emit(d.stage, d.fraction, d.detail, d.loaded, d.total)
          return
        }
        stop(!d.error)
        if (d.error) reject(Error(d.error))
        else resolve(d.result)
      } catch (e) {
        stop()
        reject(e)
      }
    }
    try {
      // Only a newly sliced excerpt can transfer ownership. API callers
      // retain their original AudioBuffer, so never transfer it directly.
      const data = job.input as { channels?: Float32Array[] } | undefined
      const transfer = job.exclusive
        ? data?.channels
            ?.map((x) => x.buffer)
            .filter((x): x is ArrayBuffer => x instanceof ArrayBuffer)
        : []
      renew()
      w.postMessage({ ...job, root: new URL('./runtime/', document.baseURI).href }, { transfer })
    } catch (e) {
      stop()
      reject(e)
    }
  })
}
