// Restore VITS relative-attention padding/reshaping only for an exact publisher
// revision and a known frozen operand graph. The inference window, graph IO,
// cached bytes and trained initializers are never modified or shortened.
// https://github.com/jaywalnut310/vits/blob/main/attentions.py#L195-L222
import { publisherVoiceModels } from "./publisher-voice-models";

const fail = () => {
  throw Error("Unsupported relative-attention graph");
};
const encoder = new TextEncoder();
const decoder = new TextDecoder();
type Bytes = Uint8Array<ArrayBuffer>;
type Field = {
  id: number;
  wire: number;
  from: number;
  end: number;
  value: Bytes;
};

function* fields(b: Bytes): Generator<Field> {
  let i = 0;
  const read = () => {
    let n = 0,
      m = 1;
    while (i < b.length && m <= 2 ** 49) {
      const c = b[i++];
      n += (c & 127) * m;
      if (c < 128 && Number.isSafeInteger(n)) return n;
      m *= 128;
    }
    return fail();
  };
  while (i < b.length) {
    const from = i,
      tag = read(),
      wire = tag % 8,
      id = Math.floor(tag / 8);
    if (!id) fail();
    if (wire === 0) {
      const start = i;
      let more = true;
      for (let n = 0; n < 10 && more; n++) {
        if (i >= b.length) fail();
        more = !!(b[i++] & 128);
      }
      if (more) fail();
      yield { id, wire, from, end: i, value: b.subarray(start, i) };
      continue;
    }
    const size = wire === 2 ? read() : wire === 1 ? 8 : wire === 5 ? 4 : fail();
    if (size > b.length - i) fail();
    const value = b.subarray(i, i + size);
    i += size;
    yield { id, wire, from, end: i, value };
  }
}
function varint(n: number) {
  const out: number[] = [];
  while (n >= 128) {
    out.push((n % 128) | 128);
    n = Math.floor(n / 128);
  }
  out.push(n);
  return Uint8Array.from(out);
}
function cat(parts: Bytes[]) {
  const out = new Uint8Array(parts.reduce((n, b) => n + b.length, 0));
  let i = 0;
  for (const part of parts) {
    out.set(part, i);
    i += part.length;
  }
  return out;
}
const str = (s: string) => encoder.encode(s);
const sized = (id: number, b: Bytes) => [
  varint(id * 8 + 2),
  varint(b.length),
  b,
];
const scalar = (id: number, n: number) => [varint(id * 8), varint(n)];
const sfield = (id: number, s: string) => sized(id, str(s));
const prefix = "vela_frozen_vits_relpos_v1_";
const name = (s: string) => prefix + s;
function node(
  op: string,
  input: string[],
  id: string,
  attributes: Bytes[] = [],
) {
  return cat([
    ...input.flatMap((x) => sfield(1, x)),
    ...sfield(2, name(id)),
    ...sfield(3, name(id)),
    ...sfield(4, op),
    ...attributes.flatMap((a) => sized(5, a)),
  ]);
}
function vector(id: string, arr: number[]) {
  const data = new Uint8Array(arr.length * 8),
    view = new DataView(data.buffer);
  arr.forEach((v, i) => view.setBigInt64(i * 8, BigInt(v), true));
  const tensor = cat([
    ...scalar(1, arr.length),
    ...scalar(2, 7),
    ...sized(9, data),
  ]);
  return node("Constant", [], id, [
    cat([...sfield(1, "value"), ...sized(5, tensor), ...scalar(20, 4)]),
  ]);
}
function graphPrefix() {
  const axis = cat([...sfield(1, "axis"), ...scalar(3, 0), ...scalar(20, 2)]);
  const concat = (ids: string[], out: string) =>
    node("Concat", ids.map(name), out, [axis]);
  return [
    vector("axis_one", [1]),
    vector("zero_2", [0, 0]),
    vector("zero_3", [0, 0, 0]),
    vector("zero_5", [0, 0, 0, 0, 0]),
    vector("zero_7", [0, 0, 0, 0, 0, 0, 0]),
    vector("two", [2]),
    vector("flatten", [0, 0, -1]),
    node("Shape", ["phone"], "phone_shape"),
    node("Gather", [name("phone_shape"), name("axis_one")], "length"),
    node("Sub", [name("length"), name("axis_one")], "length_minus_one"),
    node("Mul", [name("length"), name("two")], "double_length"),
    concat(["zero_2", "length", "double_length"], "reverse_shape"),
    concat(["zero_5", "length_minus_one"], "flat_right"),
    concat(["zero_7", "length_minus_one"], "square_right"),
    concat(["zero_2", "length", "zero_3"], "flat_left"),
  ].flatMap((n) => sized(1, n));
}
const relativeOps = {
  Pad_2: {
    op: "Pad",
    suffix: "flat_right",
    input: "Cast_5_output_0",
    data: "Reshape_7_output_0",
  },
  Pad_3: {
    op: "Pad",
    suffix: "square_right",
    input: "Cast_8_output_0",
    data: "Softmax_output_0",
  },
  Pad_4: {
    op: "Pad",
    suffix: "flat_left",
    input: "Cast_10_output_0",
    data: "Reshape_13_output_0",
  },
  Reshape_13: {
    op: "Reshape",
    suffix: "flatten",
    input: "Concat_13_output_0",
    data: "Pad_3_output_0",
  },
  Reshape_16: {
    op: "Reshape",
    suffix: "reverse_shape",
    input: "Concat_17_output_0",
    data: "Pad_4_output_0",
  },
} as const;
type GraphNode = {
  field: Field;
  nodeFields: Field[];
  op: string;
  id: string;
  outputs: string[];
  inputs: string[];
  rawInputs: Field[];
  attrs: Bytes[];
};
const shapeOps = new Set([
  "Cast",
  "Concat",
  "Constant",
  "ConstantOfShape",
  "Gather",
  "Mul",
  "Reshape",
  "Shape",
  "Slice",
  "Sub",
  "Transpose",
  "Unsqueeze",
]);
const layerPrefix = (i: number) => "/enc_p/encoder/attn_layers." + i + "/";
const digest = async (b: Bytes | ArrayBuffer) =>
  Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", b)), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");
const hex = (b: Bytes) =>
  Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
const approvedProfiles = new Set<string>([
  // This is the normalized shape-subgraph digest, not the whole model digest.
  "1d502f987323ea8b12c0a1afbc47a7221ab950dea4379f4836c213ce49c08a29",
]);

function parseGraph(graph: Bytes) {
  const byId = new Map<string, GraphNode>();
  const producers = new Map<string, GraphNode>();
  for (const f of fields(graph)) {
    if (f.id !== 1) continue;
    if (f.wire !== 2) fail();
    const all = Array.from(fields(f.value));
    const inputs = all.filter((x) => x.id === 1);
    const of = (id: number) => all.filter((x) => x.id === id);
    const id = decoder.decode(of(3)[0]?.value);
    const op = decoder.decode(of(4)[0]?.value);
    const domain = decoder.decode(of(7)[0]?.value);
    const n: GraphNode = {
      field: f,
      nodeFields: all,
      op: domain ? domain + "::" + op : op,
      id,
      outputs: of(2).map((x) => decoder.decode(x.value)),
      inputs: inputs.map((x) => decoder.decode(x.value)),
      rawInputs: inputs,
      attrs: of(5).map((x) => x.value),
    };
    if (id.startsWith(prefix) || (id && byId.has(id))) fail();
    if (id) byId.set(id, n);
    for (const o of n.outputs) {
      if (!o || o.startsWith(prefix) || producers.has(o)) fail();
      producers.set(o, n);
    }
  }
  return { byId, producers };
}

function phoneSequenceIsDynamic(graph: Bytes): boolean {
  const part = (value: Bytes, field: number, wire: number) =>
    Array.from(fields(value)).find((f) => f.id === field && f.wire === wire)
      ?.value;
  for (const f of fields(graph)) {
    if (
      f.id !== 11 ||
      f.wire !== 2 ||
      decoder.decode(part(f.value, 1, 2)) !== "phone"
    )
      continue;
    const valueType = part(f.value, 2, 2);
    const tensor = valueType && part(valueType, 1, 2);
    const elem = tensor && part(tensor, 1, 0);
    const shape = tensor && part(tensor, 2, 2);
    if (!shape || !elem || elem.length !== 1 || elem[0] !== 1) return false;
    const dim = Array.from(fields(shape)).filter(
      (d) => d.id === 1 && d.wire === 2,
    );
    const batch = dim[0] && part(dim[0].value, 1, 0);
    const time = dim[1] && part(dim[1].value, 2, 2);
    const feature = dim[2] && part(dim[2].value, 1, 0);
    // Tensor shape [1, phone_len, 256 | 768]. A fixed time axis or different
    // input contract cannot drive even an otherwise recognizable shape DAG.
    return (
      dim.length === 3 &&
      batch?.length === 1 &&
      batch[0] === 1 &&
      !!time?.length &&
      feature?.length === 2 &&
      feature[0] === 128 &&
      (feature[1] === 2 || feature[1] === 6)
    );
  }
  return false;
}

type RelativePlan = {
  graph: Bytes;
  field: Field;
  edges: Map<number, { n: GraphNode; suffix: string }>;
  profile: string;
};

/** Inspect only the bounded exporter shape lineage. Layer-local intermediate names
 * and reused Constant names are immaterial, but the full ONNX attribute bytes,
 * data-flow order and known Softmax shape anchor are part of the proof. */
async function inspectRelativeModel(data: Bytes): Promise<RelativePlan | null> {
  const modelGraphs = Array.from(fields(data)).filter((f) => f.id === 7);
  if (modelGraphs.length !== 1 || modelGraphs[0].wire !== 2) return null;
  const field = modelGraphs[0];
  const graph = field.value;
  if (!phoneSequenceIsDynamic(graph)) return null;
  const { byId, producers } = parseGraph(graph);
  const edges: RelativePlan["edges"] = new Map();
  const allProfiles: string[][] = [];
  const shapeNames = new Set(Object.keys(relativeOps));
  const targetNames =
    /^\/enc_p\/encoder\/attn_layers\.(\d+)\/(Pad_[234]|Reshape_13|Reshape_16)$/;
  if (Array.from(byId.keys()).filter((n) => targetNames.test(n)).length !== 30)
    return null;
  for (let i = 0; i < 6; i++) {
    const base = layerPrefix(i);
    const anchor = base + "Softmax_output_0";
    if (
      producers.get(anchor)?.op !== "Softmax" ||
      producers.get(anchor)?.id !== base + "Softmax"
    )
      return null;
    const seen = new Set<string>();
    type Shape = string | [string, string[], Shape[]];
    const memo = new Map<string, Shape>();
    let allowance = 700;
    const shapeExpr = (edge: string, depth = 0): Shape => {
      if (!edge) return "empty";
      if (edge === anchor) return "layer-softmax-shape-anchor";
      const previous = memo.get(edge);
      if (previous) return previous;
      const n = producers.get(edge);
      if (
        !n ||
        !shapeOps.has(n.op) ||
        (n.op !== "Constant" && !n.id.startsWith(base)) ||
        n.outputs.length !== 1 ||
        n.attrs.some((a) => a.length > 160) ||
        n.inputs.length > 12 ||
        depth > 20 ||
        --allowance < 0 ||
        seen.has(edge)
      )
        return fail();
      if (n.op !== "Shape" && n.inputs.includes(anchor)) return fail();
      seen.add(edge);
      const expression: Shape = [
        n.op,
        n.attrs.map(hex),
        n.inputs.map((x) => shapeExpr(x, depth + 1)),
      ];
      seen.delete(edge);
      memo.set(edge, expression);
      return expression;
    };
    const layer: string[] = [];
    for (const token of shapeNames) {
      const details = relativeOps[token as keyof typeof relativeOps];
      const n = byId.get(base + token);
      if (
        !n ||
        n.op !== details.op ||
        n.inputs[0] !== base + details.data ||
        n.inputs[1] !== base + details.input ||
        n.outputs.length !== 1 ||
        n.outputs[0] !== base + token + "_output_0" ||
        (n.op === "Pad"
          ? n.inputs.length !== 3 || !!n.inputs[2]
          : n.inputs.length !== 2)
      )
        return null;
      const sig = await digest(
        str(JSON.stringify([token, n.attrs.map(hex), shapeExpr(n.inputs[1])])),
      );
      layer.push(sig);
      edges.set(n.field.from, { n, suffix: details.suffix });
    }
    allProfiles.push(layer);
  }
  return {
    graph,
    field,
    edges,
    profile: await digest(str(JSON.stringify(allProfiles))),
  };
}

/** Diagnostic for offline regression tests. It never modifies model bytes. */
export async function relativeAttentionProfile(
  original: ArrayBuffer,
): Promise<string | null> {
  try {
    return (
      (await inspectRelativeModel(new Uint8Array(original)))?.profile ?? null
    );
  } catch {
    return null;
  }
}

export async function contextModel(
  key: string,
  original: ArrayBuffer,
): Promise<Bytes> {
  const data = new Uint8Array(original);
  const entry = Object.hasOwn(publisherVoiceModels, key)
    ? publisherVoiceModels[key]
    : undefined;
  if (
    !entry ||
    data.byteLength !== entry[0] ||
    (await digest(original)) !== entry[1]
  )
    return data;
  // Unknown/dynamic graphs (including imports) are never rewritten.
  let plan: RelativePlan | null;
  try {
    plan = await inspectRelativeModel(data);
  } catch {
    return data;
  }
  if (!plan || !approvedProfiles.has(plan.profile)) return data;
  const parts = graphPrefix();
  for (const f of fields(plan.graph)) {
    const target = plan.edges.get(f.from);
    if (!target) {
      parts.push(plan.graph.subarray(f.from, f.end));
      continue;
    }
    const n = target.n;
    const replacement = cat(
      n.nodeFields.flatMap((nf) =>
        nf === n.rawInputs[1]
          ? sfield(1, name(target.suffix))
          : [n.field.value.subarray(nf.from, nf.end)],
      ),
    );
    parts.push(...sized(1, replacement));
  }
  return cat([
    data.subarray(0, plan.field.from),
    varint(7 * 8 + 2),
    varint(parts.reduce((n, b) => n + b.length, 0)),
    ...parts,
    data.subarray(plan.field.end),
  ]);
}
