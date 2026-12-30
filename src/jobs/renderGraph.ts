import { cacheGet, cachePut, digest } from '../projects/store'
import { ChunkedPCMStore } from '../projects/pcm'
import type { Source } from '../timeline/model'

export type RenderStage =
  | 'source'
  | 'split'
  | 'pitch'
  | 'features'
  | 'retrieval'
  | 'rvc'
  | 'stretch'
  | 'bus'
  | 'send'
  | 'premaster'
  | 'master'
  | 'encoding'
export type GraphLog = {
  stage: RenderStage
  key: string
  hit: boolean
  frames: number
  parents: string[]
}
export const buildVersion = 'aurora/3.0.0-rc.1/dsp-f32-6'
export async function stageKey(
  stage: RenderStage,
  parents: string[],
  parameters: unknown,
  rate: number,
  provider = 'wasm-js/f32',
) {
  return digest({ version: buildVersion, stage, parents, parameters, rate, provider })
}
export class RenderGraphV3 {
  readonly audit: GraphLog[] = []
  private readers = new Map<string, ChunkedPCMStore>()
  constructor(
    readonly rate: number,
    readonly frames: number,
  ) {}
  async source(s: Source) {
    let r = this.readers.get(s.id)
    if (!r) {
      if (this.readers.size >= 8) this.readers.delete(this.readers.keys().next().value!)
      r = await ChunkedPCMStore.open(s)
      this.readers.set(s.id, r)
    }
    return r
  }
  // A node becomes eligible for reuse only after its audio transaction commits.
  // All downstream edges bind exact sample bytes, never project display metadata.
  async node<T extends { source: Source }>(
    stage: RenderStage,
    parents: string[],
    data: unknown,
    materialize: () => Promise<T>,
    rate = this.rate,
    length = this.frames,
  ) {
    const key = await stageKey(stage, parents, { data, length }, rate),
      id = 'graph-v3/' + key
    let value = await cacheGet<T>(id)
    if (value) {
      try {
        if (value.source.length !== length || value.source.rate !== rate) throw Error('STALE')
        const reader = await this.source(value.source)
        // Validate each page before reusing it, including cold correctness after eviction.
        for await (const block of reader.blocks())
          if (!block.channels[0].length) throw Error('STALE')
      } catch {
        value = undefined
      }
    }
    this.audit.push({ stage, key, hit: !!value, frames: length, parents })
    if (!value) {
      value = await materialize()
      await cachePut(id, value, JSON.stringify(value).length * 2)
    }
    return value
  }
}
