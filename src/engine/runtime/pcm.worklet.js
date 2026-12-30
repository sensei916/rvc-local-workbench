// Flush the last partial packet before acknowledging stop.
class Capture extends AudioWorkletProcessor {
  constructor() {
    super()
    this.samples = new Float32Array(4096)
    this.used = 0
    this.active = true
    this.port.onmessage = ({ data }) => {
      this.active = data === 'resume'
      if (data === 'pause') this.flush()
      if (data === 'stop') {
        this.flush()
        this.port.postMessage(null)
      }
    }
  }
  flush() {
    if (!this.used) return
    const packet = this.samples.slice(0, this.used)
    this.port.postMessage(packet, [packet.buffer])
    this.used = 0
  }
  process(inputs) {
    const x = inputs[0]?.[0]
    if (this.active && x)
      for (const s of x) {
        this.samples[this.used++] = s
        if (this.used === this.samples.length) this.flush()
      }
    return true
  }
}
registerProcessor('vela-pcm', Capture)
