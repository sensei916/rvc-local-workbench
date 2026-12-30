import { studioDB } from './database'
import { restored, type Session } from '../timeline/model'

type Lease = { owner: string; expires: number; at: number }
const ttl = 45000
export const tabOwner = () => (id ??= crypto.randomUUID())
let id: string | undefined
const valid = (l?: Lease) => !!l && l.expires > Date.now() && l.at <= Date.now() + ttl
export async function takeLease(key: string, owner: string, exclusive = false) {
  const tx = (await studioDB()).transaction('leases', 'readwrite')
  const prev: Lease | undefined = await tx.store.get(key)
  if (!exclusive && valid(prev) && prev?.owner !== owner) {
    await tx.done
    return false
  }
  await tx.store.put({ owner, expires: Date.now() + ttl, at: Date.now() }, key)
  await tx.done
  return true
}
export async function dropLease(key: string, owner: string) {
  const tx = (await studioDB()).transaction('leases', 'readwrite')
  if ((await tx.store.get(key))?.owner === owner) await tx.store.delete(key)
  await tx.done
}
export async function isLeased(key: string, except?: string) {
  if (typeof globalThis.navigator?.locks?.query === 'function') {
    const active = await navigator.locks.query().catch(() => undefined)
    if (active && !active.held?.some((v) => v.name === 'vela/aurora/' + key)) return false
  }
  const lease = await (await studioDB()).get('leases', key)
  return valid(lease) && lease.owner !== except
}

// Web Locks survive background throttling, and are released on process death.
// The IDB owner is checked again in the same transaction as every foreground save.
export async function lockResource(
  key: string,
  owner = tabOwner(),
): Promise<undefined | (() => Promise<void>)> {
  let unlock: (() => void) | undefined
  const locks = globalThis.navigator?.locks
  if (locks) {
    const acquired = await new Promise<boolean>((resolve, reject) => {
      locks
        .request('vela/aurora/' + key, { ifAvailable: true }, async (lock) => {
          if (!lock) {
            resolve(false)
            return
          }
          await new Promise<void>((release) => {
            unlock = release
            resolve(true)
          })
        })
        .catch(reject)
    })
    if (!acquired) return
  }
  try {
    if (!(await takeLease(key, owner, !!unlock))) {
      unlock?.()
      return
    }
  } catch (e) {
    unlock?.()
    throw e
  }
  const timer = setInterval(() => {
    void takeLease(key, owner, !!unlock).catch(() => {})
  }, ttl / 3)
  return async () => {
    clearInterval(timer)
    try {
      await dropLease(key, owner)
    } finally {
      unlock?.()
    }
  }
}
let active: { key: string; release: () => Promise<void> } | undefined
export async function depart() {
  const prev = active
  active = undefined
  await prev?.release()
}
export async function claimSession(s: Session) {
  const key = 'project/' + s.project.id
  if (active?.key === key) return s
  let release = await lockResource(key)
  if (!release) {
    const copy = { ...s, project: restored(s.project) }
    release = await lockResource('project/' + copy.project.id)
    if (!release) throw Error('PROJECT OWNER')
    await depart()
    active = { key: 'project/' + copy.project.id, release }
    return copy
  }
  await depart()
  active = { key, release }
  return s
}
