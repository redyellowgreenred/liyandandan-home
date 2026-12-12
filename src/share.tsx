import { useState, useEffect, useRef } from 'react'
import { gzipSync, gunzipSync, strToU8, strFromU8 } from 'fflate'
import type { Peer, DataConnection } from 'peerjs'
import { type State, type Room, type Avatar, defaults, duration } from './model'
import { safeUrl, useRoom } from './store'
export type SharedRoom = {
  name: string
  room: Room
  avatar: Avatar
  works: { title: string; intro: string; content: string; url: string }[]
}
function snapshot(s: State): SharedRoom {
  return {
    name: s.user.name,
    room: s.room,
    avatar: s.user.avatar,
    works: s.items
      .filter((a) => a.kind === 3 && a.published)
      .map(({ title, intro, content, url }) => ({
        title,
        intro,
        content,
        url: safeUrl(url),
      })),
  }
}
export function link(s: State) {
  return (
    location.href.split('#')[0] +
    '#visit=' +
    btoa(String.fromCharCode(...gzipSync(strToU8(JSON.stringify(snapshot(s))))))
      .replaceAll('+', '-')
      .replaceAll('/', '_')
  )
}
function parse(a: SharedRoom) {
  const d = defaults()
  if (
    typeof a.name !== 'string' ||
    !Array.isArray(a.works) ||
    a.works.some((t) =>
      ['title', 'intro', 'content', 'url'].some(
        (x) => typeof t[x as keyof typeof t] !== 'string',
      ),
    ) ||
    ![0, 1, 2, 3].includes(a.room.weather) ||
    a.room.layout.length !== d.room.layout.length ||
    a.room.layout.some(
      (f, i) =>
        f.id !== d.room.layout[i].id ||
        ![f.angle, f.x, f.z].every(Number.isFinite) ||
        typeof f.material !== 'string',
    ) ||
    Object.keys(d.user.avatar).some(
      (k) =>
        typeof a.avatar[k as keyof Avatar] !==
        typeof d.user.avatar[k as keyof Avatar],
    )
  )
    throw Error()
  return a
}
export function visit(): SharedRoom | false | null {
  if (!location.hash.startsWith('#visit=')) return null
  try {
    const text = location.hash.slice(7)
    if (text.length > 30000) throw Error()
    const bytes = Uint8Array.from(
      atob(text.replaceAll('-', '+').replaceAll('_', '/')),
      (c) => c.charCodeAt(0),
    )
    if (new DataView(bytes.buffer).getUint32(bytes.length - 4, true) > 150000)
      throw Error()
    return parse(JSON.parse(strFromU8(gunzipSync(bytes))))
  } catch {
    return false
  }
}
type Person = { name: string; busy: boolean }
type Packet = { people: Person[]; until: number; space: SharedRoom }
export function usePeers(s: State) {
  const [code, setCode] = useState(''),
    [status, statusSet] = useState(''),
    [host, setHost] = useState(false),
    [data, setData] = useState<Packet | null>(null),
    [busy, setBusy] = useState(false)
  const local = useRef<BroadcastChannel | null>(null),
    localGuest = useRef(false)
  const localPerson = useRef<Person | null>(null)
  const peer = useRef<Peer | null>(null),
    all = useRef(new Map<DataConnection, Person>()),
    latest = useRef(s),
    until = useRef(0),
    conn = useRef<DataConnection | null>(null)
  latest.current = s
  function broadcast() {
    const x = latest.current,
      pkt = {
        people: [
          { name: x.user.name, busy: !!x.timer || until.current > Date.now() },
          ...all.current.values(),
          ...(localPerson.current ? [localPerson.current] : []),
        ],
        until: until.current,
        space: snapshot(x),
      }
    local.current?.postMessage({ pkt })
    setData(pkt)
    for (let c of all.current.keys()) if (c.open) c.send(pkt)
  }
  function leave() {
    local.current?.postMessage({ leave: true })
    local.current?.close()
    local.current = null
    localPerson.current = null
    localGuest.current = false
    const p = peer.current
    peer.current = null
    conn.current = null
    p?.destroy()
    all.current.clear()
    setData(null)
    setCode('')
    setHost(false)
    statusSet('')
    until.current = 0
    setBusy(false)
  }
  function localRoom(invite = '') {
    leave()
    const id = invite || 'local-' + crypto.randomUUID().slice(0, 8)
    const ch = new BroadcastChannel('liyandandan-home-' + id)
    local.current = ch
    localGuest.current = !!invite
    ch.onmessage = ({ data }) => {
      if (ch !== local.current) return
      if (data.leave) {
        if (invite) {
          leave()
          statusSet('房主已关闭同机房间')
        } else {
          localPerson.current = null
          statusSet('等待另一个标签页加入')
          broadcast()
        }
      } else if (!invite && data.person) {
        localPerson.current = data.person
        statusSet('共学中 · 同机')
        broadcast()
      } else if (invite && data.pkt) {
        setData(data.pkt)
        statusSet('共学中 · 同机')
      }
    }
    setHost(!invite)
    setCode(id)
    if (!invite) {
      statusSet('等待另一个标签页加入')
      broadcast()
    } else {
      statusSet('等待同机房主响应')
      ch.postMessage({
        person: { name: latest.current.user.name, busy: false },
      })
    }
  }
  async function join(invite = '') {
    if (invite.startsWith('local-')) return localRoom(invite)
    leave()
    statusSet('连接中…')
    try {
      const { Peer } = await import('peerjs')
      const id = invite || crypto.randomUUID().replaceAll('-', '').slice(0, 12)
      const p = invite
        ? new Peer('study-' + crypto.randomUUID())
        : new Peer('liyandandan-home-' + id)
      peer.current = p
      const fail = () => {
        if (peer.current === p) {
          leave()
          statusSet('连接失败或已断开，请检查网络与房间码')
        }
      }
      p.on('error', fail)
      p.on('disconnected', fail)
      const timeout = setTimeout(() => {
        if (
          peer.current === p &&
          !all.current.size &&
          !conn.current &&
          (!p.open || invite)
        )
          fail()
      }, 25000)
      p.on('open', () => {
        if (!invite) clearTimeout(timeout)
        if (invite) {
          const c = p.connect('liyandandan-home-' + id, { reliable: true })
          c.on('error', fail)
          c.on('close', fail)
          c.on('open', () => {
            clearTimeout(timeout)
            conn.current = c
            c.send({ name: latest.current.user.name, busy: false })
            setCode(id)
            statusSet('共学中')
          })
          c.on('data', (msg) => {
            try {
              let a = msg as Packet
              parse(a.space)
              if (
                !a.people.every((t) => typeof t.name === 'string') ||
                !Number.isFinite(a.until)
              )
                throw Error()
              setData(a)
            } catch {
              fail()
            }
          })
        } else {
          setHost(true)
          setCode(id)
          statusSet('等待好友加入')
          broadcast()
        }
      })
      p.on('connection', (c) => {
        if (invite) {
          c.close()
          return
        }
        c.on('data', (msg) => {
          let t = msg as Person
          if (!t || typeof t.name !== 'string' || peer.current !== p) return
          all.current.set(c, { name: t.name.slice(0, 18), busy: !!t.busy })
          statusSet('共学中')
          broadcast()
        })
        c.on('close', () => {
          if (peer.current === p) {
            all.current.delete(c)
            broadcast()
          }
        })
      })
    } catch {
      statusSet('共学服务暂时不可用')
    }
  }
  useEffect(() => {
    if (host) broadcast()
    if (localGuest.current)
      local.current?.postMessage({
        person: { name: s.user.name, busy: busy || !!s.timer },
      })
    if (conn.current?.open)
      conn.current.send({ name: s.user.name, busy: busy || !!s.timer })
  }, [busy, s.user, s.timer, s.room, s.items, host])
  useEffect(() => {
    const close = () => {
      local.current?.postMessage({ leave: true })
      local.current?.close()
      local.current = null
      peer.current?.destroy()
    }
    window.addEventListener('pagehide', close)
    return () => {
      window.removeEventListener('pagehide', close)
      close()
    }
  }, [])
  return {
    data,
    host,
    code,
    status,
    join,
    localRoom,
    leave,
    busy,
    setBusy,
    clock: (v: number) => {
      until.current = v
      broadcast()
    },
  }
}
export function Social({ peers: p }: { peers: ReturnType<typeof usePeers> }) {
  const { s, now, toast } = useRoom(),
    [url, set] = useState(''),
    [input, setInput] = useState('')
  async function copy(text: string) {
    set(text)
    try {
      await navigator.clipboard.writeText(text)
      toast('已复制')
    } catch {
      toast('请手动复制下方内容')
    }
  }
  return (
    <>
      <h3>只读参观</h3>
      <p>
        链接会包含此刻的昵称、造型、布置和 {snapshot(s).works.length}{' '}
        件公开作品的正文与链接。任何获得链接的人都能查看这份快照。
      </p>
      <button
        onClick={() => {
          try {
            const a = link(s)
            if (a.length > 30000) throw Error()
            void copy(a)
          } catch {
            toast('作品过长，请减少公开内容')
          }
        }}
      >
        复制参观链接
      </button>
      {url && <input readOnly onFocus={(e) => e.target.select()} value={url} />}
      <h3>好友共学</h3>
      <p>
        使用 PeerJS
        公共信令与点对点连接。仅与信任的人分享房间码。房主开放房间快照，成员共享昵称与学习状态。
      </p>
      {p.status && <p>{p.status}</p>}
      {!p.code ? (
        <>
          <button className="primary wide" onClick={() => p.join()}>
            创建共学房间
          </button>
          <button className="wide" onClick={() => p.localRoom()}>
            同机双标签页共学
          </button>
          <div className="row">
            <input
              value={input}
              placeholder="输入好友房间码"
              onChange={(e) => setInput(e.target.value.trim())}
            />
            <button
              disabled={!/^(?:[a-z0-9]{12}|local-[a-f0-9]{8})$/.test(input)}
              onClick={() => p.join(input)}
            >
              加入
            </button>
          </div>
        </>
      ) : (
        <>
          <button onClick={() => copy(p.code)}>复制房间码　{p.code}</button>
          {p.data?.people.map((t, i) => (
            <div key={i} className="line spread">
              {t.name}
              {i ? '' : ' · 房主'}
              <b>{t.busy ? '学习中' : '休息中'}</b>
            </div>
          ))}
          <h3>共享计时　{duration(Math.max((p.data?.until || 0) - now, 0))}</h3>
          {p.host ? (
            <button
              onClick={() =>
                p.clock(
                  (p.data?.until || 0) > now
                    ? 0
                    : Date.now() + (s.minutes || 25) * 60000,
                )
              }
            >
              {(p.data?.until || 0) > now
                ? '停止计时'
                : '开始 ' + (s.minutes || 25) + ' 分钟'}
            </button>
          ) : (
            <button onClick={() => p.setBusy(!p.busy)}>
              {p.busy ? '休息一下' : '加入学习'}
            </button>
          )}
          <button onClick={p.leave}>离开房间</button>
        </>
      )}
    </>
  )
}
