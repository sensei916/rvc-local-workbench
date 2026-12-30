// Restore the established publisher download path without bundling weights or
// pretending that the catalog is a licence. All grants are local and created
// only after the user explicitly confirms rights to this exact revision.
import { catalog, type Permit } from './authorization'
import { defaultMirrors } from './download'
import { pinned } from '../store'
import publisherPins from './publisher-pins.json'
import { isPaimon } from './paimon'
import type { DownloadConsent, Voice } from '../../contracts/engine'

export function canLegacyInstall(v: Voice) {
  const r = catalog.get(v.id)
  return !!r && r.network.sha256 === v.hash && r.index.sha256 === (v.retrieval || pinned[r.index.key]) && r.encoder === v.encoder && r.rate === v.rate
}

export function legacyInstallOffer(v: Voice, items: { key: string; hash: string; size: number; authorized?: boolean }[]) {
  if (!canLegacyInstall(v) && !isPaimon(v)) throw Error('PUBLIC REVISION · ' + v.id)
  const r = catalog.get(v.id)
  // A privately imported Paimon pack already contains its exact voice and index.
  // Only the same common base models may be downloaded, never the private package.
  const keys = r ? [...r.dependencies, r.network.key, r.index.key] : ['rmvpe.onnx', 'hubert.onnx']
  const all = [...new Set([...keys, r?.songDependency ?? 'Kim_Vocal_2.onnx'])]
  const sizes: Record<string, number | null | undefined> = {
    ...publisherPins.bytes,
    'hubert-v1.onnx': 293421166,
    'hubert-base-japanese.onnx': 377747791,
    ...(r ? { [r.network.key]: r.network.bytes, [r.index.key]: r.index.bytes } : {}),
  }
  for (const key of all) {
    if (!/^[0-9a-f]{64}$/.test(pinned[key] ?? '')) throw Error('DIGEST · ' + key)
  }
  const match = (key: string) => items.find(i => i.key === key && i.hash === pinned[key])
  const missing = keys.filter(key => !match(key))
  const cachedKeys = all.filter(key => match(key) && !match(key)!.authorized)
  const sources = [...defaultMirrors]
  const plan: DownloadConsent = {
    keys: missing.length ? missing : keys,
    bytes: missing.reduce((n, key) => n + (sizes[key] ?? 0), 0),
    completeSize: missing.every(key => !!sizes[key]),
    cachedBytes: keys.reduce((n,key)=>n+(match(key)?.size ?? 0),0),
    sources,
    licenses: ['确认本人具有所选声线、训练资料及配套模型的本机使用权；旧目录不代表权利人授权。仅从既有发布源获取固定摘要文件，不上传音频。混合歌曲的分离模型按需另行确认下载。 / I have permission to use this specific voice, training material and dependencies locally; a catalog entry is not itself a licence.'],
    paired: false,
  }
  const permits: Permit[] = all.flatMap(key => sources.map(source => ({
    key,
    sha256: pinned[key],
    source,
    ...(sizes[key] ? {bytes: sizes[key]!} : {}),
    license: 'Individual user confirmed rights for this exact model/dependency for private local use; not a publisher licence or redistribution right.',
  })))
  return { plan, permits, cachedKeys, dryKeys: keys, sources }
}
