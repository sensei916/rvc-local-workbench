// Worker-scoped: retire this ORT device after a loss. A later worker probes
// independently, so one hot unplug cannot permanently disable acceleration.
export type ComputeDevice = { lost: Promise<unknown> }
export class DeviceGuard {
  private watched = new WeakSet<ComputeDevice>()
  private unavailable = false
  get lost() {
    return this.unavailable
  }
  note(e: unknown) {
    if (/device[_\s.-]*(was\s*)?(lost|destroyed|removed)|lost[^.]{0,25}device/i.test(String(e)))
      this.unavailable = true
  }
  private check() {
    if (this.unavailable) throw Error('DEVICE LOST')
  }
  async checked<T>(device: ComputeDevice | undefined, work: () => Promise<T>) {
    this.check()
    if (!device?.lost || typeof device.lost.then !== 'function')
      throw Error('WEBGPU DEVICE MISSING')
    if (!this.watched.has(device)) {
      this.watched.add(device)
      const retire = () => {
        this.unavailable = true
      }
      void device.lost.then(retire, retire)
      await Promise.resolve()
      this.check()
    }
    const result = await work()
    // A graph may dispatch fine but lose its device before readback. Discard
    // that output; the caller reruns from the same source on WASM float32.
    this.check()
    return result
  }
}
