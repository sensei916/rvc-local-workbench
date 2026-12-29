// Read only ONNX ValueInfoProto metadata. Tensor payloads are skipped without copies.
type Bytes = Uint8Array
const utf = new TextDecoder('utf-8', { fatal: true })
function* fields(b: Bytes): Generator<[number, Bytes | number]> {
  let i = 0
  function uint(scalarValue = false) {
    let n = 0
    for (let scale = 1; i < b.length && scale <= 2 ** 63; scale *= 128) {
      const c = b[i++]
      n += (c & 127) * scale
      if (c < 128) {
        if (Number.isSafeInteger(n)) return n
        if (scalarValue) return -1
        throw Error('ONNX INTEGER')
      }
    }
    throw Error('ONNX VARINT')
  }
  while (i < b.length) {
    const tag = uint(),
      id = tag >>> 3,
      wire = tag & 7
    if (!id) throw Error('ONNX TAG')
    if (!wire) {
      yield [id, uint(true)]
      continue
    }
    const len = wire === 2 ? uint() : wire === 1 ? 8 : wire === 5 ? 4 : -1
    if (len < 0 || len > b.length - i) throw Error('ONNX LENGTH')
    const data = b.subarray(i, i + len)
    i += len
    if (wire === 2) yield [id, data]
  }
}
function parts(b: Bytes, id: number) {
  const a: Bytes[] = []
  for (const [k, v] of fields(b)) if (k === id && typeof v !== 'number') a.push(v)
  return a
}
function child(b: Bytes, id: number) {
  const a = parts(b, id)
  if (a.length !== 1) throw Error('ONNX FIELD ' + id)
  return a[0]
}
function scalar(b: Bytes, id: number) {
  for (const [k, v] of fields(b)) if (k === id && typeof v === 'number') return v
  return -1
}
function info(b: Bytes) {
  const tensor = child(child(b, 2), 1)
  return {
    name: utf.decode(child(b, 1)),
    type: scalar(tensor, 1),
    shape: parts(child(tensor, 2), 1).map((v) => scalar(v, 1)),
  }
}
export function validateSignature(data: ArrayBuffer, key: string, dim?: number, explicit = false) {
  const graph = child(new Uint8Array(data), 7)
  // This importer supports self-contained inference graphs only. External
  // tensor paths, training graphs, custom libraries and embedded functions are excluded.
  const model = new Uint8Array(data)
  if (parts(model, 20).length || parts(model, 25).length || parts(graph, 15).length)
    throw Error('ONNX EXTERNAL')
  let totalNodes = 0
  function safeGraph(graph: Bytes, depth = 0) {
    if (depth > 8 || parts(graph, 15).length) throw Error('ONNX SUBGRAPH')
    const nodes = parts(graph, 1)
    if (!nodes.length || (totalNodes += nodes.length) > 160000) throw Error('ONNX GRAPH')
    const tensor = (t: Bytes) => {
      if (parts(t, 13).length || scalar(t, 14) === 1) throw Error('ONNX EXTERNAL')
    }
    for (const t of parts(graph, 5)) tensor(t)
    for (const node of nodes) {
      const domain = parts(node, 7)
        .map((b) => utf.decode(b))
        .join('')
      const op = utf.decode(child(node, 4))
      if (!['', 'ai.onnx', 'com.microsoft'].includes(domain) || ['PythonOp', 'ATen'].includes(op))
        throw Error('ONNX OPERATOR · ' + op.slice(0, 30))
      for (const attr of parts(node, 5)) {
        for (const sub of [...parts(attr, 6), ...parts(attr, 11)]) safeGraph(sub, depth + 1)
        for (const t of [...parts(attr, 5), ...parts(attr, 10)]) tensor(t)
      }
    }
  }
  safeGraph(graph)
  const inputs = parts(graph, 11).map(info),
    output = parts(graph, 12).map(info)[0]
  if (
    !inputs.length ||
    inputs.length > 16 ||
    !output ||
    output.type !== 1 ||
    new Set(inputs.map((v) => v.name)).size !== inputs.length
  )
    throw Error('ONNX IO')
  const match = (v: ReturnType<typeof info>, shape: number[], type = 1) =>
    v.type === type &&
    shape.length === v.shape.length &&
    shape.every((n, i) => n === -1 || v.shape[i] === -1 || v.shape[i] === n)
  const first = inputs[0]
  const fail = () => {
    throw Error('ONNX SIGNATURE · ' + key)
  }
  if (key === 'rmvpe.onnx') {
    if (
      !(first.name === 'waveform' ? match(first, [1, -1]) : match(first, [1, 128, -1])) ||
      !(match(output, [1, -1]) || match(output, [1, -1, 360]) || match(output, [1, 360, -1]))
    )
      fail()
  } else if (key === 'Kim_Vocal_2.onnx') {
    if (inputs.length !== 1 || ![first, output].every((v) => match(v, [1, 4, 3072, 256]))) fail()
  } else if (['hubert.onnx', 'hubert-v1.onnx', 'hubert-base-japanese.onnx'].includes(key)) {
    const d = key === 'hubert-v1.onnx' ? 256 : 768
    if (
      !(match(first, [1, -1]) || match(first, [1, 1, -1])) ||
      !(match(output, [1, -1, d]) || match(output, [1, d, -1]))
    )
      fail()
  } else {
    const shapes: Record<string, number[]> = {
      phone: [1, -1, dim ?? -1],
      phone_lengths: [1],
      pitch: [1, -1],
      nsff0: [1, -1],
      pitchf: [1, -1],
      sid: [1],
      ds: [1],
      rnd: [1, 192, -1],
      source_excitation: [1, -1, 1],
      source_noise: [1, -1, 1],
    }
    const has = (name: string) => inputs.some((v) => v.name === name)
    if (
      !has('phone') ||
      inputs.find((v) => v.name === 'phone')?.shape[1] !== -1 ||
      (!has('source_excitation') && (explicit || !(has('nsff0') || has('pitchf')))) ||
      ![2, 3].includes(output.shape.length) ||
      !output.shape.includes(-1)
    )
      fail()
    for (const v of inputs) {
      if (
        !Object.hasOwn(shapes, v.name) ||
        !match(v, shapes[v.name], ['phone_lengths', 'pitch', 'sid', 'ds'].includes(v.name) ? 7 : 1)
      )
        fail()
    }
  }
  return inputs
}
