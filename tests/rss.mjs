import { readdirSync, readFileSync } from 'node:fs'
export function readBytes(root) {
  try {
    // PID namespaces may not expose /proc/.../children. Build the parent
    // map from process IDs and sum RSS for our own launch subtree only.
    const pp = new Map()
    for (const id of readdirSync('/proc').filter((name) => /^\d+$/.test(name))) {
      try {
        const line = readFileSync('/proc/' + id + '/stat', 'utf8')
        const parent = line.slice(line.lastIndexOf(')') + 2).split(' ')[1]
        if (!pp.has(parent)) pp.set(parent, [])
        pp.get(parent).push(id)
      } catch {}
    }
    const seen = new Set()
    function sum(pid) {
      if (seen.has(pid)) return 0
      seen.add(pid)
      let value = 0
      try {
        value =
          Number(
            readFileSync('/proc/' + pid + '/status', 'utf8').match(/^VmRSS:\s+(\d+)\s+kB/m)?.[1] ||
              0,
          ) * 1024
      } catch {}
      return (pp.get(pid) || []).reduce((n, id) => n + sum(id), value)
    }
    const value = sum(String(root))
    return value ? { bytes: value, processes: seen.size } : null
  } catch {
    return null
  }
}
