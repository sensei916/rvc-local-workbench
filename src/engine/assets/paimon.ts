// Community model, exact upstream source, no weights bundled in public builds.
// The publisher labels the ZIP Apache-2.0; voice/training rights are separate.
import type { Voice } from '../../contracts/engine'
export const paimon = {
  name: '派蒙（中文） / Paimon CN',
  source: 'https://huggingface.co/paciapancakes/paimon_cn/tree/a9af090235d86eb531b5e540f14cedc6c76852ab',
  original: 'https://huggingface.co/paciapancakes/paimon_cn/resolve/a9af090235d86eb531b5e540f14cedc6c76852ab/paimon_cn.zip',
  originalSha256: '44f18c72bb37c9a4ddf4b4c542cb3526082adb4dcc62e36efcf8e7674cec09e1',
  originalBytes: 119618623,
  convertedSha256: '46b89d73a2261eecca832c4c1056081181798e1e096e52c765f875131953cddf',
  hash: 'b833bd6624da5ab84d58aef67d340025045862b68906bd97935e1e079db56c09',
  retrieval: 'bfc3056c0be290f217dd6cbac06a10e42fe18e0bd9d8b7f66ab49746d0eb1e06',
  rate: 40000,
  encoder: 'hubert.onnx',
}
export function isPaimon(v: Voice) {
  return v.id.startsWith('local-') && v.hash === paimon.hash && v.retrieval === paimon.retrieval && v.rate === paimon.rate && v.encoder === paimon.encoder
}
export function matchesPaimon(q: string) {
  return '派蒙 原神 元神 genshin impact paimon cn 中文'.includes(q.trim().toLowerCase())
}
