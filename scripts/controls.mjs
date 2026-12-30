// Source inventory + conservative joins to real production page operations.
// Opaque command IDs do not identify users, and the browser sends no telemetry.
import { commandKeys } from './control-id.ts'
import ts from 'typescript'
import { readFileSync, readdirSync, existsSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve, join, basename, posix } from 'node:path'
const path = resolve(process.env.EVIDENCE || 'test-results'),
  trace = join(path, 'actions')
mkdirSync(path, { recursive: true })
const audit = [],
  actions = []
if (existsSync(trace))
  for (const filename of readdirSync(trace).sort()) {
    const record = JSON.parse(readFileSync(join(trace, filename)))
    if (!record.passed) continue
    for (const [index, ev] of record.actions.entries()) {
      if (
        !['click', 'change', 'input', 'pointerdown', 'keydown', 'dblclick', 'drop'].includes(
          ev.type,
        )
      )
        continue
      actions.push({
        ...ev,
        ref: filename + '#' + (index + 1),
        script: record.script,
        width: record.width,
      })
    }
  }
const compact = (s, n = 150) =>
  String(s ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, n)
const normalize = (s) =>
  compact(s)
    .toLowerCase()
    .replace(/[\s·…。，、：“”()（）]/g, '')
const screens = {
  App: '全局工作台',
  Arrange: '专业 / 编排',
  ClockView: '全局 / 播放',
  Compare: '专业 / 对比',
  Composition: '专业 / 和声、节奏、自动化',
  Create: '快速 / 语音',
  Delivery: '交付 / 项目',
  FastSettings: '快速 / 调音',
  Inspector: '专业 / 检查器',
  ModelFacets: '模型 / 筛选',
  Models: '模型 / 素材柜',
  PitchEditor: '专业 / 音高',
  Preview: '片段试听',
  Recovery: '故障恢复',
  Takes: '项目 / 录音草稿',
  Timeline: '专业 / 时间轴',
  ui: '全局 / 共用控件',
}
// These are per-control expectations, not verdicts inferred from an event or
// a translated label. A changed command requires a deliberate review. Source
// order and output do not depend on the operating system's path separator.
const expected = JSON.parse(
  readFileSync(new URL('./control-outcomes.json', import.meta.url), 'utf8'),
)
const unmapped = []
const treeFiles = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((x) =>
    x.isDirectory()
      ? treeFiles(posix.join(dir, x.name))
      : x.name.endsWith('.tsx')
        ? [posix.join(dir, x.name)]
        : [],
  )
const files = [
  ...treeFiles('src/studio'),
  'src/classic.tsx',
  ...treeFiles('src/components/studio'),
  ...treeFiles('src/components/scrolltide'),
  'src/components/glass/index.tsx',
]
for (const file of files) {
  const base = basename(file, '.tsx'),
    legacy = !file.startsWith('src/studio/')
  const code = readFileSync(file, 'utf8')
  const src = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const commands = commandKeys(file, src)
  const text = (node) => compact(node?.getText(src))
  function component(node) {
    for (let p = node.parent; p; p = p.parent) {
      if (ts.isFunctionDeclaration(p) && p.name) return text(p.name)
      if (ts.isVariableDeclaration(p) && /^[A-Z]/.test(text(p.name))) return text(p.name)
    }
    return base
  }
  function visit(n) {
    if (ts.isJsxSelfClosingElement(n) || ts.isJsxOpeningElement(n)) entry(n)
    ts.forEachChild(n, visit)
  }
  function entry(n) {
    const tag = text(n.tagName),
      unit = component(n)
    const a = Object.fromEntries(
      n.attributes.properties.filter(ts.isJsxAttribute).map((x) => [text(x.name), x.initializer]),
    )
    const props = Object.keys(a)
    const events = props.filter(
      (k) =>
        /^on(Click|Change|PointerDown|KeyDown|Input|DoubleClick|Drop|Submit|Blur|TouchStart|Confirm|Select|Pick|Cancel)$/.test(
          k,
        ) || ['set', 'href', 'action', 'select', 'change', 'press', 'choose'].includes(k),
    )
    const controls = [
      'button',
      'input',
      'select',
      'textarea',
      'summary',
      'a',
      'Icon',
      'Action',
      'Slider',
      'NumberBox',
      'Toggle',
      'Glass',
      'GlassSlideToConfirm',
      'Tabs',
    ]
    if (!controls.includes(tag) && !(events.length && /^[a-z]/.test(tag))) return
    if (
      ['Icon', 'Action', 'Slider', 'NumberBox', 'Toggle', 'Glass', 'Tabs'].includes(unit) &&
      !['GlassSlideToConfirm'].includes(tag)
    )
      return
    const labels = []
    function label(v) {
      if (!v) return
      if (ts.isStringLiteral(v) || ts.isJsxText(v) || ts.isNoSubstitutionTemplateLiteral(v))
        labels.push(compact(v.text, 60))
      else if (ts.isJsxExpression(v)) label(v.expression)
      else if (ts.isCallExpression(v) && text(v.expression) === 't') label(v.arguments[0])
      else if (ts.isConditionalExpression(v)) {
        label(v.whenTrue)
        label(v.whenFalse)
      } else if (ts.isBinaryExpression(v) && v.operatorToken.kind === ts.SyntaxKind.PlusToken)
        label(v.left)
      else if (ts.isJsxElement(v) && !controls.includes(text(v.openingElement.tagName)))
        v.children.forEach(label)
    }
    const args = ['aria-label', 'title', 'label', 'placeholder', 'name']
    args.forEach((k) => label(a[k]))
    if (ts.isJsxOpeningElement(n) && tag !== 'select' && tag !== 'textarea')
      n.parent.children.forEach(label)
    if (!labels.filter(Boolean).length) {
      const p = ts.isJsxElement(n.parent) ? n.parent : n
      if (ts.isJsxElement(p.parent) && text(p.parent.openingElement.tagName) === 'label')
        p.parent.children.filter((c) => c !== p).forEach(label)
    }
    const names = [
      ...new Set(
        labels.filter((v) => v && v.length > 0 && v !== '·' && v !== '/' && v.length <= 60),
      ),
    ]
    const raw = (k) => text(a[k]).replace(/^(?:\{|"|')|(?:\}|"|')$/g, '')
    const field =
      names.join(' / ') ||
      raw('data-testid') ||
      args.map(raw).find(Boolean) ||
      raw('className') ||
      compact(
        ts.isJsxOpeningElement(n) ? n.parent.children.map((x) => text(x)).join(' ') : tag,
        55,
      ) ||
      tag
    const handler =
      events.map((k) => k + ' ' + raw(k)).join(' · ') ||
      (tag === 'summary'
        ? 'details.open'
        : props.includes('htmlFor')
          ? 'label.htmlFor'
          : raw('type') === 'submit'
            ? 'form.submit'
            : '检查继承属性')
    const keys = props
      .filter((k) =>
        /^data-(testid|tone|install|page-link|export|drawer|filter|action|format|mode|input)$/.test(
          k,
        ),
      )
      .map((k) => [
        k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase()),
        raw(k),
        ts.isStringLiteral(a[k]),
      ])
    const line = src.getLineAndCharacterOfPosition(n.getStart(src)).line + 1
    const route = screens[base] || '经典工作台'
    const buttonTag = /^(Icon|Action|Glass|Toggle|Tabs|GlassSlideToConfirm)$/.test(tag)
      ? 'BUTTON'
      : /^(Slider|NumberBox)$/.test(tag)
        ? 'INPUT'
        : tag.toUpperCase()
    const cmd = commands.get(n.tagName.end)
    if (!cmd) throw Error('Missing command ' + file + ':' + line)
    const outcome = expected[cmd]
    if (
      !Array.isArray(outcome) ||
      outcome.length !== 4 ||
      !outcome.every((value) => typeof value === 'string' && value.trim())
    )
      unmapped.push({ cmd, file, line, field })
    const [category, change, result, accept] = outcome ?? ['待分类', '待确认', '待复核', '待确认']
    audit.push({
      cmd,
      file,
      line,
      legacy,
      route,
      unit,
      tag,
      buttonTag,
      field,
      names,
      keys,
      category,
      handler: compact(handler, 225),
      change,
      result,
      accept,
      condition: raw('disabled') || raw('aria-disabled') || '',
    })
  }
  visit(src)
}

// Match the command on rendered elements. Older fixtures without a command
// have weaker evidence based on literal identifiers and captions only.
// Multiple possible call sites remain grouped. A control event is evidence of
// interaction, while end-result assertions are reported by the named test.
const groups = new Map()
for (const row of audit)
  for (const label of row.names) {
    const k = row.buttonTag + '#' + normalize(label)
    groups.set(k, (groups.get(k) || 0) + 1)
  }
for (const row of audit) {
  const identified = [],
    direct = [],
    possible = []
  for (const a of actions) {
    if (a.cmd) {
      if (a.cmd === row.cmd && !(a.tag === 'BUTTON' && a.type === 'keydown')) identified.push(a)
      continue
    }
    if (a.tag !== row.buttonTag || row.legacy !== !!(a.route === 'legacy')) continue
    if (row.buttonTag === 'BUTTON' && a.type === 'keydown') continue
    const id = row.keys.find(([k]) => k === 'testid')
    if (id?.[2] && a.data.testid !== id[1]) continue
    const strong = row.keys.some(([k, v, lit]) => lit && v && a.data?.[k] === v)
    const label = row.names.find((x) => normalize(x) && normalize(x) === normalize(a.label))
    const unique = label && groups.get(a.tag + '#' + normalize(label)) === 1
    const weak = row.keys.some(
      ([k, v, lit]) =>
        !lit &&
        a.data?.[k] !== undefined &&
        (k !== 'testid' ||
          (v.match(/['"]([^'"]+)['"]/)?.[1] &&
            a.data.testid.startsWith(v.match(/['"]([^'"]+)['"]/)[1]))),
    )
    const match = strong || unique
    if (match || label || weak) (match ? direct : possible).push(a)
  }
  const events = identified.length ? identified : direct.length ? direct : possible
  row.labels = [...new Set(events.map((a) => a.label).filter(Boolean))].slice(0, 12)
  row.status = identified.length
    ? '实操定位'
    : direct.length
      ? '定位到事件'
      : possible.length
        ? '同类入口有记录'
        : '仅核代码'
  row.nativeEvents = identified.filter((a) => a.trusted).length
  row.dispatchedEvents = identified.length - row.nativeEvents
  row.test = [...new Set(events.map((a) => a.script))].join(' / ')
  row.refs = events.slice(0, 5).map((a) => a.ref)
  row.widths = [...new Set(events.map((a) => a.width))]
}
const stale = Object.keys(expected).filter((cmd) => !audit.some((r) => r.cmd === cmd))
const headers = [
  '命令 ID',
  '实操标签示例',
  '模块',
  '源文件及行',
  '所在组件',
  '控件',
  '入口或标签',
  '页面标识',
  '处理函数或表达式',
  '禁用条件',
  '业务',
  '预期状态变化',
  '结果复核方法',
  '验收项',
  '事件证据范围',
  '浏览器原生事件计数',
  '自动化派发事件计数',
  '关联脚本',
  '事件文件与序号',
]
const data = audit.map((r) => [
  r.cmd,
  r.labels.join(' / '),
  r.route,
  r.file + ':' + r.line,
  r.unit,
  r.tag,
  r.field,
  r.keys.map(([k, v]) => k + '=' + v).join(' '),
  r.handler,
  r.condition,
  r.category,
  r.change,
  r.result,
  r.accept,
  r.status,
  r.nativeEvents,
  r.dispatchedEvents,
  r.test,
  r.refs.join(' '),
])
const csv = (v) => {
  const s = String(v ?? '')
  return '"' + (/^[=+\-@\t\r]/.test(s) ? "'" : '') + s.replaceAll('"', '""') + '"'
}
const output = (key, lines) =>
  writeFileSync(
    join(path, key + '.csv'),
    '\ufeff' + lines.map((r) => r.map(csv).join(',')).join('\r\n') + '\r\n',
  )
output('controls', [headers, ...data])
const expanded = new Map()
for (const a of actions) {
  const key = [a.cmd, a.route, a.dialog, a.tag, a.type, a.label, JSON.stringify(a.data)].join('/')
  if (!expanded.has(key))
    expanded.set(key, [
      a.cmd,
      a.route,
      a.dialog,
      a.tag,
      a.type,
      a.label,
      JSON.stringify(a.data),
      a.ref,
      a.trusted ? '浏览器事件' : '自动化输入',
    ])
}
output('interactions', [
  [
    '命令 ID',
    '页面',
    '弹窗',
    '类型',
    '事件',
    '实际标签',
    '页面标识',
    '首次事件文件与序号',
    '事件来源',
  ],
  ...expanded.values(),
])
const totals = {}
for (const r of audit) {
  const k = (r.legacy ? 'classic' : 'studio') + ' / ' + r.status
  totals[k] = (totals[k] || 0) + 1
}
if (new Set(audit.map((r) => r.cmd)).size !== audit.length) throw Error('Duplicated command key')
const source = existsSync('dist/assets')
  ? readdirSync('dist/assets')
      .filter((v) => v.endsWith('.js') && !v.startsWith('render.worker-'))
      .map((v) => readFileSync(join('dist/assets', v), 'utf8'))
      .join(' ')
  : ''
const report = {
  total: audit.length,
  absentFromBuild: source ? audit.filter((r) => !source.includes(r.cmd)).map((r) => r.cmd) : null,
  totals,
  nativeEventControls: audit.filter((x) => x.nativeEvents > 0).length,
  dispatchOnlyControls: audit.filter((x) => !x.nativeEvents && x.dispatchedEvents > 0).length,
  events: actions.length,
  variants: expanded.size,
  unmapped,
  stale,
  unbound: audit.filter((r) => r.handler === '检查继承属性').map((r) => r.file + ':' + r.line),
  rows: audit,
}
writeFileSync(join(path, 'controls.json'), JSON.stringify(report, null, 1) + '\n')
console.log(JSON.stringify({ ...report, rows: undefined }))
if (unmapped.length || stale.length || report.unbound.length || report.absentFromBuild?.length) {
  throw Error(
    'Review controls.json and pair each changed command with a reviewed expectation in scripts/control-outcomes.json',
  )
}
if (
  process.env.REQUIRE_ALL_CONTROLS === '1' &&
  (!source || audit.some((r) => r.status !== '实操定位'))
) {
  throw Error(
    'Missing release or direct interaction evidence. Run the browser cases against the production build.',
  )
}
