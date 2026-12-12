import {
  useLayoutEffect,
  useEffect,
  useState,
  lazy,
  Suspense,
  useRef,
} from 'react'
import { createRoot } from 'react-dom/client'
import {
  Camera,
  Download,
  Settings2,
  Sun,
  Sunset,
  Moon,
  CloudRain,
  Maximize,
  EyeOff,
  Eye,
  Play,
  Pause,
  SkipForward,
  Square,
  SkipBack,
  Shirt,
  LibraryBig,
  CalendarCheck,
  Armchair,
  Menu,
  X,
  Users,
  History,
  BookOpen,
  Headphones,
  Coffee,
  Zap,
  Settings,
  ArrowUpRight,
  Clock3,
} from 'lucide-react'
import Scene from './Scene'
import { context, load, save, stop, type Update, safeUrl } from './store'
import {
  uid,
  elapsed,
  duration,
  type State,
  type Entry,
  weather,
} from './model'
import { Settings as Options, Wardrobe, Editor, Environment } from './Customize'
import { Desk, Tasks, Stats, Clock } from './Study'
import { useMusic, Music } from './Music'
import { visit, Social, usePeers } from './share'
import './style.css'
import '@fontsource/anton/latin-400.css'
const Shelf = lazy(() => import('./Shelf'))
const titles: Record<string, string[]> = {
  desk: ['专注书桌', 'FOCUS'],
  shelf: ['知识书架', 'LIBRARY'],
  tasks: ['今日计划', 'TASKS'],
  closet: ['角色衣柜', 'STYLE'],
  edit: ['房间布置', 'ROOM'],
  settings: ['偏好设置', 'OPTIONS'],
  weather: ['环境', 'SCENE'],
  menu: ['快捷菜单', 'MENU'],
  music: ['音乐盒', 'RADIO'],
  share: ['好友共学', 'TOGETHER'],
  history: ['学习记录', 'LOG'],
  works: ['公开作品', 'WORKS'],
}
const nav = [
  ['shelf', LibraryBig],
  ['tasks', CalendarCheck],
  ['closet', Shirt],
  ['edit', Armchair],
  ['menu', Menu],
] as const
function App({ initial }: { initial: State }) {
  const [s, set] = useState(initial),
    [now, tick] = useState(Date.now()),
    [panel, show] = useState(''),
    [cloudId, selectCloud] = useState(''),
    [level, choose] = useState(0),
    [draft, edit] = useState<Entry | null>(null),
    [selected, pick] = useState('desk'),
    [photo, frame] = useState(false),
    [portrait, crop] = useState(false),
    [saving, busy] = useState(false),
    [hidden, hide] = useState(false),
    [message, say] = useState(''),
    [pose, act] = useState('idle'),
    [guest] = useState(visit),
    [error, fail] = useState('')
  const camera = useRef<
    null | ((portrait: boolean, mono: boolean) => Promise<Blob>)
  >(null)
  async function savePhoto() {
    if (!camera.current) return toast('当前设备未启用三维渲染')
    busy(true)
    try {
      const blob = await camera.current(portrait, s.mono)
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download =
        '李彦蛋蛋的温馨小屋-' +
        weather[s.room.weather] +
        '-' +
        Date.now() +
        '.png'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 30000)
    } catch (e) {
      toast(e instanceof Error ? e.message : '照片保存失败，请重试')
    } finally {
      busy(false)
    }
  }
  const alarm = useRef(0),
    scroll = useRef<HTMLDivElement>(null),
    previous = useRef(initial)
  const toast = (m: string) => {
    say(m)
    clearTimeout(alarm.current)
    alarm.current = window.setTimeout(() => say(''), 2800)
  }
  const update: Update = (v) =>
    set((x) => ({ ...x, ...(typeof v === 'function' ? v(x) : v) }))
  const { music, playing, init, player } = useMusic(s.playlist, update, toast),
    peers = usePeers(s)
  const room = guest || (!peers.host && peers.data?.space) || null
  useEffect(() => {
    const id = setInterval(() => tick(Date.now()), 350)
    return () => clearInterval(id)
  }, [])
  useEffect(() => {
    if (guest === false) toast('参观链接无效或不完整')
    const f = () => location.reload()
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  useLayoutEffect(() => {
    if (guest || previous.current === s) return
    previous.current = s
    save(s)
      .then(() => fail(''))
      .catch(() => fail('未能写入浏览器存储，请在设置中导出备份'))
  }, [s])
  const timer = s.timer
  const open = (name = '') => {
    if (
      draft &&
      s.items.find((t) => t.id === draft.id) !== draft &&
      !confirm('放弃未保存的修改？')
    )
      return
    edit(null)
    hide(false)
    show(name)
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (photo) frame(false)
        else if (panel) open()
        else hide(!hidden)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [panel, hidden, draft, photo])
  useEffect(() => {
    scroll.current?.scrollTo(0, 0)
  }, [draft?.id, panel])
  function start(subject: string, count: boolean) {
    const n = Date.now()
    if (timer) return
    update({
      timer: {
        subject,
        id: uid(),
        start: n,
        since: n,
        limit: count ? 0 : (s.minutes || 25) * 60000,
        rest: count ? 0 : s.rest,
        bank: 0,
        pause: false,
        breakTime: false,
      },
    })
    act('idle')
    edit(null)
    show('')
    tick(n)
  }
  function finish(auto = false) {
    if (!timer) return
    const n = Date.now()
    update((x) => stop(x, n, auto))
    toast(
      timer.breakTime
        ? '休息结束'
        : '专注完成　' +
            duration(Math.min(timer.limit || Infinity, elapsed(timer, n))),
    )
  }
  function pause() {
    if (timer) {
      let n = Date.now()
      tick(n)
      update({
        timer: {
          ...timer,
          bank: elapsed(timer, n),
          since: n,
          pause: !timer.pause,
        },
      })
    }
  }
  useEffect(() => {
    if (
      !guest &&
      timer?.limit &&
      !timer.pause &&
      elapsed(timer, now) >= timer.limit
    )
      finish(true)
  }, [timer, now])
  function select(id: string) {
    if (!id || hidden || photo || guest) return
    if (panel === 'edit') {
      pick(
        id.startsWith('shelf') || id.startsWith('entry')
          ? 'shelf'
          : id === 'avatar'
            ? 'desk'
            : id,
      )
      return
    }
    if (
      (panel && !(panel === 'shelf' && !draft && id.startsWith('entry:'))) ||
      timer
    )
      return
    if (id.startsWith('entry:')) {
      const item = s.items.find((x) => x.id === id.slice(6))
      if (item) {
        open('shelf')
        choose(item.kind)
        edit(item)
      }
      return
    }
    if (id.startsWith('shelf')) {
      choose(+id.slice(5))
      open('shelf')
      return
    }
    if (['plant', 'rug', 'prints'].includes(id)) {
      pick(id)
      open('edit')
      return
    }
    if (id === 'bed' || id === 'read') {
      act(pose === 'idle' ? (id === 'bed' ? 'rest' : 'read') : 'idle')
      show('')
      return
    }
    open(id === 'avatar' ? 'closet' : id)
  }
  const date = new Date(now),
    Weather = [Sun, Sunset, Moon, CloudRain][s.room.weather],
    playlist = s.playlist,
    cloud = playlist.cloud?.find((list) => list.id === cloudId)
  const focus = timer && !guest,
    action = focus ? (timer.breakTime || timer.pause ? 'rest' : 'focus') : pose
  const fullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen()
    else
      document.documentElement
        .requestFullscreen?.()
        .catch(() => toast('此设备不支持全屏'))
  }
  return (
    <context.Provider
      value={{
        s,
        update,
        toast,
        open,
        now,
        panel,
        draft,
        edit,
        level,
        choose,
        playing,
        music,
        start,
        finish,
        pause,
      }}
    >
      <main
        className={
          (s.mono ? 'mono ' : '') +
          (s.reduce ? 'reduce ' : '') +
          'mode-' +
          panel
        }
      >
        <Scene
          camera={camera}
          photo={photo}
          room={room?.room || s.room}
          avatar={room?.avatar || s.user.avatar}
          items={room ? empty : s.items}
          panel={panel}
          quality={s.quality}
          reduce={s.reduce}
          onPick={select}
          playing={playing}
          action={action}
          selected={selected}
        />
        {!photo && <div className="light" />}
        {photo && (
          <>
            {portrait && <div className="photo-guide" />}
            <div className="viewfinder">
              <button aria-pressed={!portrait} onClick={() => crop(false)}>
                原比例
              </button>
              <button aria-pressed={portrait} onClick={() => crop(true)}>
                3:4
              </button>
              <button
                className="save-photo"
                onClick={savePhoto}
                disabled={saving}
              >
                <Download size={18} />
                {saving ? '导出中' : '保存高清图'}
              </button>
              <button title="退出摄影" onClick={() => frame(false)}>
                <X size={20} />
              </button>
            </div>
          </>
        )}
        {!panel &&
          !photo &&
          (guest ? (
            <div className="visitor">
              <b>{guest.name} 的房间 · 只读</b>
              <button onClick={() => show('works')}>公开作品</button>
              <a href={location.pathname}>回到我的房间</a>
            </div>
          ) : hidden ? (
            <button
              title="显示界面"
              className="reveal"
              onClick={() => hide(false)}
            >
              <Eye />
            </button>
          ) : focus ? (
            <Clock />
          ) : (
            <>
              <button
                className="date"
                title="环境"
                onClick={() => open('weather')}
              >
                <div className="stamp">
                  <span>{date.getMonth() + 1}</span>
                  <em>/</em>
                  <span>{date.getDate()}</span>
                  <b>
                    {
                      ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][
                        date.getDay()
                      ]
                    }
                  </b>
                </div>
                <div className="time">
                  <Weather size={20} />
                  {weather[s.room.weather]}
                  <i />
                  {date.toTimeString().slice(0, 5)}
                </div>
                <span className="home-name">李彦蛋蛋的温馨小屋</span>
              </button>
              <div className="top">
                {[
                  [Camera, '摄影模式', () => frame(true)],
                  [EyeOff, '隐藏界面', () => hide(true)],
                  [Maximize, '全屏', fullscreen],
                  [Settings, '设置', () => open('settings')],
                ].map(([Icon, text, click]: any) => (
                  <button title={text} key={text} onClick={click}>
                    <Icon />
                  </button>
                ))}
              </div>
              <nav>
                {nav.map(([id, Icon], i) => (
                  <button
                    key={id}
                    onClick={() => open(id)}
                    title={titles[id][0]}
                  >
                    <span>
                      <Icon strokeWidth={2.65} />
                    </span>
                    <b>{['书架', '计划', '衣柜', '布置', '菜单'][i]}</b>
                  </button>
                ))}
              </nav>
              <div className="player">
                <button
                  className="track"
                  title="音乐盒"
                  onClick={() => open('music')}
                >
                  <i className={'disc ' + (playing ? 'spin' : '')} />
                  <div>
                    <small>{cloud ? '网易云' : '小屋 FM'}</small>
                    <b>
                      {cloud?.name || playlist.tracks[playlist.index].title}
                    </b>
                  </div>
                </button>
                {cloud ? (
                  <button
                    className="stop-cloud"
                    title="停止网易云播放"
                    onClick={() => selectCloud('')}
                  >
                    <Square size={16} fill="currentColor" />
                  </button>
                ) : (
                  <>
                    <button title="上一首" onClick={() => music(-1)}>
                      <SkipBack size={16} fill="currentColor" />
                    </button>
                    <button
                      title={playing ? '暂停音乐' : '播放音乐'}
                      onClick={() => music(0)}
                    >
                      {playing ? (
                        <Pause fill="currentColor" />
                      ) : (
                        <Play fill="currentColor" />
                      )}
                    </button>
                    <button title="下一首" onClick={() => music(1)}>
                      <SkipForward size={16} fill="currentColor" />
                    </button>
                  </>
                )}
              </div>
              <button className="cta" onClick={() => open('desk')}>
                <span>
                  <Zap fill="currentColor" />
                  开始专注
                </span>
                <em>FOCUS !</em>
              </button>
              {pose !== 'idle' && (
                <button className="resume" onClick={() => act('idle')}>
                  回到书桌
                </button>
              )}
            </>
          ))}
        {focus && !photo && !hidden && !panel && (
          <div className="top">
            <button title="摄影模式" onClick={() => frame(true)}>
              <Camera />
            </button>
          </div>
        )}
        {peers.data && !panel && !photo && (
          <button className="together" onClick={() => open('share')}>
            共学 · {peers.data.people.length} 人　
            {duration(Math.max(peers.data.until - now, 0))}
          </button>
        )}
        {panel && <div className="scrim" onClick={() => open()} />}
        {/* Keep the cross-origin player mounted while studying, including with another panel open. */}
        {(panel === 'music' || cloud) && (
          <aside
            className={panel === 'music' ? '' : 'radio-away'}
            aria-label="音乐盒"
            aria-hidden={panel !== 'music'}
            inert={panel !== 'music'}
          >
            <header>
              <h1>
                音乐盒<em>RADIO</em>
              </h1>
              <button title="关闭" onClick={() => open()}>
                <X />
              </button>
            </header>
            <div className="body">
              <Music
                cloud={cloud}
                select={selectCloud}
                player={player}
                init={init}
              />
            </div>
          </aside>
        )}
        {panel && panel !== 'music' && (
          <>
            <aside key={panel} aria-label={titles[panel][0]}>
              <header>
                <h1>
                  {titles[panel][0]}
                  <em>{titles[panel][1]}</em>
                </h1>
                <button title="关闭" onClick={() => open()}>
                  <X />
                </button>
              </header>
              <div ref={scroll} className="body">
                {panel === 'desk' ? (
                  <Desk />
                ) : panel === 'shelf' ? (
                  <Suspense fallback="正在打开书架…">
                    <Shelf />
                  </Suspense>
                ) : panel === 'tasks' ? (
                  <Tasks full />
                ) : panel === 'history' ? (
                  <Stats />
                ) : panel === 'edit' ? (
                  <Editor selected={selected} pick={pick} />
                ) : panel === 'closet' ? (
                  <Wardrobe />
                ) : panel === 'settings' ? (
                  <Options />
                ) : panel === 'share' ? (
                  <Social peers={peers} />
                ) : panel === 'weather' ? (
                  <Environment />
                ) : panel === 'works' && guest ? (
                  <>
                    {!guest.works.length && <p>还没有公开作品。</p>}
                    {guest.works.map((a, i) => (
                      <section key={i}>
                        <h3>{a.title}</h3>
                        <p>{a.intro}</p>
                        <pre>{a.content}</pre>
                        {safeUrl(a.url) && (
                          <a
                            href={safeUrl(a.url)}
                            target="_blank"
                            rel="noreferrer"
                          >
                            访问作品
                          </a>
                        )}
                      </section>
                    ))}
                  </>
                ) : (
                  <div className="quick">
                    {(
                      [
                        ['desk', Clock3],
                        ['shelf', LibraryBig],
                        ['tasks', CalendarCheck],
                        ['closet', Shirt],
                        ['edit', Armchair],
                        ['history', History],
                        ['music', Headphones],
                        ['weather', Weather],
                        ['share', Users],
                        ['settings', Settings2],
                        ['read', BookOpen],
                        ['bed', Coffee],
                      ] as const
                    ).map(([id, Icon]) => (
                      <button
                        key={id}
                        onClick={() => {
                          if (id === 'bed' || id === 'read') {
                            act(id === 'bed' ? 'rest' : 'read')
                            show('')
                          } else open(id)
                        }}
                      >
                        <Icon />
                        {titles[id]?.[0] || (id === 'bed' ? '小憩' : '阅读')}
                        <ArrowUpRight size={17} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </aside>
          </>
        )}
        {(error || message) && (
          <div role="status" className="toast">
            {error || message}
          </div>
        )}
      </main>
    </context.Provider>
  )
}
const empty: Entry[] = []
const root = createRoot(document.getElementById('root')!)
load()
  .then((initial) => root.render(<App initial={initial} />))
  .catch(() =>
    root.render(
      <p style={{ color: 'white' }}>
        无法读取本地存档。请允许浏览器访问 IndexedDB 后刷新。原存档未被覆盖。
      </p>,
    ),
  )
