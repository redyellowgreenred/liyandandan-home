import { restoreLists } from './cloudList'
import { createContext, useContext } from 'react'
import { get, set } from 'idb-keyval'
import {
  defaults,
  type State,
  type Entry,
  type Timer,
  elapsed,
  uid,
} from './model'
export type Update = (
  patch: Partial<State> | ((s: State) => Partial<State>),
) => void
export const context = createContext<{
  s: State
  update: Update
  open: (panel?: string) => void
  toast: (msg: string) => void
  now: number
  panel: string
  draft: Entry | null
  edit: (a: Entry | null) => void
  level: number
  choose: (n: number) => void
  playing: boolean
  music: (cmd: number) => void
  start: (subject: string, count: boolean) => void
  finish: () => void
  pause: () => void
}>(null!)
export const useRoom = () => useContext(context)
// Keep the original storage key so that older room saves remain accessible.
const key = 'inkroom.v1'
export function valid(s: State) {
  if (
    s.version !== 1 ||
    !s.user?.avatar ||
    !s.playlist?.tracks?.length ||
    ![s.items, s.sessions, s.tasks, s.user.favorites].every(Array.isArray) ||
    s.room?.layout?.length !== defaults().room.layout.length ||
    !s.room.layout.every(
      (f, i) =>
        f.id === defaults().room.layout[i].id &&
        [f.x, f.z, f.angle].every(Number.isFinite),
    ) ||
    !s.items.every(
      (e) =>
        typeof e.title === 'string' && e.notebook && Array.isArray(e.chapters),
    ) ||
    ![0, 1, 2, 3].includes(s.room.weather) ||
    ![0, 1, 2].includes(s.quality)
  )
    throw Error('无法读取此版本的备份')
  const originals = defaults().playlist.tracks
  const imported = s.playlist.tracks.filter(
    (t) => typeof t.src === 'string' && t.src.startsWith('data:'),
  )
  const current = s.playlist.tracks[s.playlist.index]?.id
  const tracks = [...originals, ...imported]
  return {
    ...s,
    playlist: {
      ...s.playlist,
      cloud: restoreLists(s.playlist.cloud),
      tracks,
      index: Math.max(
        0,
        tracks.findIndex((t) => t.id === current),
      ),
    },
  }
}
export async function load() {
  const backup = localStorage.getItem(key)
  if (backup) {
    const fresh = valid(JSON.parse(backup))
    await save(fresh)
    return fresh
  }
  const saved = await get<State>(key)
  return saved ? valid(saved) : defaults()
}
// Close the gap between the Save click and the asynchronous IndexedDB commit.
export async function save(s: State) {
  let pending = ''
  try {
    if (!s.playlist.tracks.some((t) => t.src)) {
      const json = JSON.stringify(s)
      if (json.length < 1600000) {
        localStorage.setItem(key, json)
        pending = json
      }
    }
    if (!pending) localStorage.removeItem(key)
  } catch {
    localStorage.removeItem(key)
  }
  await set(key, s)
  if (pending && localStorage.getItem(key) === pending)
    localStorage.removeItem(key)
}
export function stop(s: State, n: number, automatic = false): Partial<State> {
  const t = s.timer
  if (!t || t.breakTime) return { timer: null }
  const ms = t.limit ? Math.min(elapsed(t, n), t.limit) : elapsed(t, n),
    end = n - Math.max(0, elapsed(t, n) - ms)
  const record = { id: t.id, subject: t.subject, start: t.start, end, ms }
  const limit = t.rest * 60000
  const rest: Timer = {
    ...t,
    breakTime: true,
    id: uid(),
    start: end,
    since: end,
    bank: 0,
    limit,
  }
  return {
    timer: automatic && limit > n - end ? rest : null,
    sessions: s.sessions.some((x) => x.id === t.id)
      ? s.sessions
      : [record, ...s.sessions],
  }
}
export function readFile(f: File) {
  return new Promise<string>((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result))
    r.onerror = reject
    r.readAsDataURL(f)
  })
}
export function safeUrl(s: string) {
  try {
    const u = new URL(s)
    return ['http:', 'https:'].includes(u.protocol) ? u.href : ''
  } catch {
    return ''
  }
}
