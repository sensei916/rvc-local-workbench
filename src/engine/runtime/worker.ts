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
  load: [0, 25, '正在准备模型', 'Preparing models'],
  backend: [0, 0, '正在启动推理引擎', 'Starting inference'],
  uvr: [25, 45, '正在分离人声和伴奏', 'Separating vocals'],
  pitch: [45, 55, '正在分析音高', 'Tracking pitch'],
  features: [55, 58, '正在提取语音特征', 'Extracting features'],
  rvc: [58, 90, '正在转换声线', 'Converting voice'],
  master: [90, 93, '正在修复人声', 'Restoring vocals'],
  mix: [93, 99, '正在混音和限制峰值', 'Mixing and limiting'],
  done: [100, 100, '处理完成', 'Complete'],
  tts: [0, 90, '正在本地朗读', 'Synthesizing speech'],
  export: [0, 95, '正在编码', 'Encoding audio'],
}
export function events({ signal, onProgress }: Task) {
  const start = performance.now()
  let percent = 0,
    bytesLoaded = 0,
    bytesTotal = 0
  return (
    phase: string,
    fraction = 0,
    detail = '',
    loaded?: number,
    total?: number,
  ) => {
    signal?.throwIfAborted()
    const [a, b, zh, en] = labels[phase] ?? labels.load
    percent = Math.max(percent, Math.round(a + (b - a) * fraction))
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
        ? Math.ceil(
            (((performance.now() - start) / 1000) * (100 - percent)) / percent,
          )
        : null,
    })
  }
}
export type Emit = ReturnType<typeof events>
export function run<T>(
  job: Record<string, unknown>,
  emit: Emit,
  signal?: AbortSignal,
): Promise<T> {
  return new Promise((resolve, reject) => {
    signal?.throwIfAborted()
    const w = new Worker(new URL('../render.worker.ts', import.meta.url), {
      type: 'module',
    })
    const stop = () => {
      signal?.removeEventListener('abort', cancel)
      w.terminate()
    }
    const cancel = () => {
      stop()
      reject(signal?.reason)
    }
    signal?.addEventListener('abort', cancel, { once: true })
    w.onerror = (e) => {
      stop()
      reject(Error(e.message))
    }
    w.onmessageerror = () => {
      stop()
      reject(Error('WORKER_MESSAGE'))
    }
    w.onmessage = ({ data: d }) => {
      try {
        if (d.stage) {
          emit(d.stage, d.fraction, d.detail, d.loaded, d.total)
          return
        }
        stop()
        if (d.error) reject(Error(d.error))
        else resolve(d.result)
      } catch (e) {
        stop()
        reject(e)
      }
    }
    try {
      w.postMessage({
        ...job,
        root: new URL('./runtime/', document.baseURI).href,
      })
    } catch (e) {
      stop()
      reject(e)
    }
  })
}
