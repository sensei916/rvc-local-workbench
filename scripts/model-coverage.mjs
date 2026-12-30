// Offline. Sources are public textual metadata. No requests to model files, including HEAD.
import fs from 'node:fs'
import assert from 'node:assert/strict'
const json = (p) => JSON.parse(fs.readFileSync(p, 'utf8'))
const { entries } = json('src/engine/assets/models.json'),
  d = json('docs/model-provenance-3.0.json')
const hash = (x) => /^[0-9a-f]{64}$/.test(x)
assert.equal(new Set(entries.map((v) => v.id)).size, 61)
assert.equal(Object.keys(d.voices).length, 61)
assert.deepEqual(
  json('src/engine/assets/authorized.json'),
  [],
  'Reaudit before enabling a distribution grant',
)
const rows = [
  [
    '角色',
    'ID',
    '修订',
    '组件',
    '逻辑文件',
    '原生率Hz',
    '编码器',
    '索引维度',
    '总字节',
    'SHA-256',
    '分块数',
    '已列分块摘要数',
    '分块路径',
    '逐块SHA-256',
    '目录依据',
    '说明卡',
    '说明卡状态',
    '卡片修订',
    '许可字段（非授权证明）',
    '声音与训练数据授权',
    '资源可访问性',
    '实际下载',
    '实际摘要验证',
    '图检查',
    '端到端实测',
    '历史状态',
    '核对日期UTC',
    '阻断原因',
    '处理方式',
  ],
]
const missingRows = [
  [
    '编号',
    '角色',
    'ID',
    '原生率Hz',
    '内容网络',
    '发布者说明卡',
    '角色权重分块声明',
    '索引 PPRI',
    '基础网络元数据缺件',
    '历史特殊情况',
    '仍缺授权与验证',
    '下一步',
    '核对日期UTC',
  ],
]
let unknownBook = 0
for (const v of entries) {
  const x = d.voices[v.id]
  assert.equal(v.rights.state, 'pending')
  assert.equal(x.bytes, v.network.bytes)
  assert.equal(x.sha256, v.network.sha256)
  assert.equal(x.rate, v.rate)
  assert.equal(x.bookSha256, v.index.sha256)
  assert.ok(hash(x.sha256) && hash(x.bookSha256) && [256, 768].includes(x.dimension))
  assert.equal(x.chunks.length, x.chunkSha256.length)
  if (!x.bookBytes) unknownBook++
  const missing = v.availability.historical === 'missing-parts'
  const card = x.card
  const list = [
    ['声线', v.network.key, x],
    [
      '检索索引',
      v.index.key,
      { bytes: x.bookBytes, sha256: x.bookSha256, chunks: [x.book], chunkSha256: [x.bookSha256] },
    ],
    ...[...v.dependencies, v.songDependency].map((k) => [
      k === v.songDependency ? '分离（混合歌曲）' : k === 'rmvpe.onnx' ? '音高' : '内容编码',
      k,
      d.base[k],
    ]),
  ]
  const missingMeta = list
    .slice(2)
    .flatMap(([, name, item]) => [
      ...(!item.bytes ? [name + ' 总长度'] : []),
      ...(item.chunkSha256.length !== item.chunks.length ? [name + ' 逐块摘要'] : []),
    ])
  missingRows.push([
    missingRows.length,
    v.zh,
    v.id,
    v.rate,
    v.encoder,
    card.http
      ? card.redirect
        ? '跳转后 HTTP ' + card.redirectStatus
        : 'HTTP ' + card.http
      : '无独立说明卡',
    x.chunkSha256.length + ' 个声明摘要，实取 0 块',
    x.bookBytes ? '已列长度和摘要，未实取' : '缺长度，已列摘要，未实取',
    missingMeta.join(' / '),
    missing
      ? '历史缺块，未获许可重探'
      : v.history.length
        ? '存在旧技术记录，未在此版实测'
        : '无额外历史缺块记录',
    '缺声音、训练数据及整套模型所需许可，未请求文件，未实测摘要、图兼容、转换及听评',
    '提供合法完整的兼容本机包，或补充可核实的精确版本、授权范围、地址与校验清单后再验证',
    d.checkedUTC,
  ])
  for (const [role, k, b] of list) {
    assert(b && hash(b.sha256) && b.chunks.length && b.chunkSha256.every(hash), k)
    assert.equal(new Set(b.chunks).size, b.chunks.length)
    const voice = b === x || k === v.index.key
    const explanation = [
      '无覆盖所需用途的完整许可',
      missing && voice ? '历史缺块，当前未重探' : '',
      !b.bytes ? '未提供总长度' : '',
      !b.chunkSha256.length ? '缺逐块摘要' : '',
    ].filter(Boolean)
    rows.push([
      v.zh,
      v.id,
      v.revision,
      role,
      k,
      v.rate,
      v.encoder,
      x.dimension,
      b.bytes || '未知',
      b.sha256,
      b.chunks.length,
      b.chunkSha256.length,
      b.chunks.join(' | '),
      b.chunkSha256.join(' | '),
      'https://github.com/sensei916/sensei916.github.io/blob/' +
        d.catalogCommit +
        '/assets/rvc-models.json',
      voice ? card.redirect || card.card || '仅目录' : '同目录 baseModels',
      voice
        ? card.http
          ? 'HTTP ' + card.http + (card.redirect ? ' → ' + card.redirectStatus : '')
          : '无独立说明卡'
        : '仅元数据',
      voice ? card.at || x.sourceRevision || '未知' : '',
      voice ? card.license || card.redirectLicense || x.licenseNote : b.license || '未列明',
      '未核实',
      '未请求，未授权',
      '未运行',
      '未运行',
      '未实测',
      '未运行',
      missing ? '历史缺块' : v.history.length ? '旧技术记录，非本轮试算' : '旧目录有记录',
      d.checkedUTC,
      explanation.join(' / '),
      '等待合法资源或本机导入配套文件',
    ])
  }
}
const cell = (v) =>
  '"' +
  String(v ?? '')
    .replace(/^[=+\-@]/, "'$&")
    .replaceAll('"', '""') +
  '"'
for (const [path, matrix] of [
  ['docs/model-coverage-3.0.csv', rows],
  ['docs/model-missing-3.0.csv', missingRows],
]) {
  const out = '\ufeff' + matrix.map((r) => r.map(cell).join(',')).join('\n') + '\n'
  if (process.argv.includes('--check')) assert.equal(fs.readFileSync(path, 'utf8'), out)
  else fs.writeFileSync(path, out)
}
console.log(
  JSON.stringify({
    catalog: entries.length,
    dependencies: rows.length - 1,
    networkDigests: entries.length,
    retrievalDigests: entries.length,
    declaredVoiceChunks: entries.reduce((n, v) => n + d.voices[v.id].chunks.length, 0),
    ppriSizeNotReported: unknownBook,
    distinctSourceCards: new Set(
      Object.values(d.voices)
        .map((v) => v.card.card)
        .filter(Boolean),
    ).size,
    onlyPublicMetadata: true,
    missingHistorically: entries
      .filter((v) => v.availability.historical === 'missing-parts')
      .map((v) => v.id),
    completeRights: 0,
    allowedBinaryRequests: 0,
    trainedRvcDownloadsVerified: 0,
    trainedRvcTrials: 0,
  }),
)
