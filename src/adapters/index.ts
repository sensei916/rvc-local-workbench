import { localRvcEngine } from './localRvcEngine'
export * from './localRvcEngine'
export type { Task, Update } from '../engine/runtime/worker'
// Registration is owned by the consuming UI. No side effects on import.
export function installLocalEngine(
  registerEngineAdapter: (engine: typeof localRvcEngine) => void,
) {
  registerEngineAdapter(localRvcEngine)
}
