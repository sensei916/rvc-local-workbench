import { download } from './ui'
import type { Task } from '../contracts/engine'

type Picker = (args: { suggestedName: string }) => Promise<FileSystemFileHandle>
export const pickerAvailable = () =>
  typeof (window as Window & { showSaveFilePicker?: Picker }).showSaveFilePicker === 'function'
export const largeFile = 32 * 1024 * 1024
export type SaveOptions = { direct: boolean; cancelled: () => void }
export function prepareFile(name: string, size: number, task: Task, preference?: SaveOptions) {
  const picker = (window as Window & { showSaveFilePicker?: Picker }).showSaveFilePicker
  // Reserve a file while the click still has transient activation. Do not silently
  // fall back after the user explicitly cancels an operating-system dialog.
  const target =
    preference?.direct !== false &&
    size >= largeFile &&
    picker &&
    navigator.userActivation?.isActive
      ? picker.call(window, { suggestedName: name }).catch((e) => {
          if (e?.name === 'AbortError' || e?.name === 'NotAllowedError') {
            preference?.cancelled()
            throw new DOMException('Save cancelled', 'AbortError')
          }
          if (e?.name === 'SecurityError') return undefined
          throw e
        })
      : Promise.resolve(undefined)
  return target.then((handle) => async (blob: Blob) => {
    task.signal?.throwIfAborted()
    if (!handle) {
      download(blob, name)
      return
    }
    const writable = await handle.createWritable()
    try {
      for (let p = 0; p < blob.size; p += 1048576) {
        task.signal?.throwIfAborted()
        const part = blob.slice(p, p + 1048576)
        await writable.write(part)
        task.onProgress?.({
          phase: 'export',
          percent: 95 + Math.floor(((p + part.size) * 5) / blob.size),
          bytesLoaded: p + part.size,
          bytesTotal: blob.size,
          detail: name,
          etaSec: null,
          humanMessageZh: '写入本机文件',
          humanMessageEn: 'Saving locally',
        })
      }
      task.signal?.throwIfAborted()
      await writable.close()
    } catch (error) {
      await writable.abort().catch(() => {})
      throw error
    }
  })
}
