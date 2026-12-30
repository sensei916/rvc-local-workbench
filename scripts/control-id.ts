// Language-independent command IDs let offline automation and keyboard users
// address controls without depending on translated captions. Build time only:
// no event handlers, analytics, file paths, or user information in the output.
import ts from 'typescript'
import { createHash } from 'node:crypto'
import { relative } from 'node:path'
import type { Plugin } from 'vite'
const prefix =
  /^src\/(?:studio\/.*|classic|components\/(?:studio\/.*|scrolltide\/.*|glass\/index))\.tsx$/
const controls = new Set([
  'button',
  'input',
  'select',
  'textarea',
  'a',
  'summary',
  'Action',
  'Icon',
  'Toggle',
  'Slider',
  'NumberBox',
  'Tabs',
  'Glass',
  'GlassSlideToConfirm',
])
const forwarded = new Set(['Icon', 'Action', 'Slider', 'NumberBox', 'Tabs', 'Toggle', 'Glass'])
type Entry = ts.JsxOpeningElement | ts.JsxSelfClosingElement
export function commandKeys(file: string, source: ts.SourceFile) {
  const seen = new Map<string, number>()
  const ids = new Map<number, string>()
  function visit(n: ts.Node) {
    if (ts.isJsxSelfClosingElement(n) || ts.isJsxOpeningElement(n)) control(n)
    ts.forEachChild(n, visit)
  }
  function control(n: Entry) {
    const tag = n.tagName.getText(source)
    const props = n.attributes.properties
      .filter(ts.isJsxAttribute)
      .map((a) => a.name.getText(source))
    if (
      !controls.has(tag) &&
      (!/^[a-z]/.test(tag) ||
        !props.some((k) =>
          /^on(Click|Change|PointerDown|KeyDown|Input|DoubleClick|Drop|Submit|Blur|TouchStart|Confirm|Select|Pick|Cancel)$/.test(
            k,
          ),
        ))
    )
      return
    let unit = ''
    for (let p: ts.Node | undefined = n.parent; p; p = p.parent) {
      if (ts.isFunctionDeclaration(p) && p.name) {
        unit = p.name.getText(source)
        break
      }
      if (ts.isVariableDeclaration(p) && /^[A-Z]/.test(p.name.getText(source))) {
        unit = p.name.getText(source)
        break
      }
    }
    if (forwarded.has(unit)) return
    const signature = file + '/' + unit + '/' + n.getText(source).replace(/\s+/g, '')
    const occurrence = seen.get(signature) ?? 0
    seen.set(signature, occurrence + 1)
    const id = createHash('sha256')
      .update(signature + '/' + occurrence)
      .digest('hex')
      .slice(0, 12)
    ids.set(n.tagName.end, id)
  }
  visit(source)
  return ids
}
export function commandIds(): Plugin {
  return {
    name: 'vela-commands',
    enforce: 'pre',
    transform(code, path) {
      const file = relative(process.cwd(), path).replaceAll('\\', '/')
      if (!prefix.test(file)) return
      const src = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
      const slots = [...commandKeys(file, src)]
      if (!slots.length) return
      let pos = 0
      const out: string[] = []
      for (const [end, id] of slots.sort((a, b) => a[0] - b[0])) {
        out.push(code.slice(pos, end), ' data-command="' + id + '"')
        pos = end
      }
      out.push(code.slice(pos))
      return { code: out.join(''), map: null }
    },
  }
}
