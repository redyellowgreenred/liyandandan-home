import type { CloudList } from './cloudList'
import { CloudMusic } from './CloudMusic'
import { useEffect, useRef, useState } from 'react'
import {
  Repeat1,
  SkipBack,
  SkipForward,
  Play,
  Pause,
  Trash2,
} from 'lucide-react'
import { useRoom, readFile, type Update } from './store'
import type { Playlist } from './model'
import { credits, origin, synthesized } from './library'
import { duration } from './model'
import { Environment } from './Customize'
function piece(ctx: AudioContext, index: number) {
  const beat = [0.82, 0.72, 0.94][index],
    rate = 24000,
    buf = ctx.createBuffer(1, Math.ceil(rate * beat * 32), rate),
    data = buf.getChannelData(0)
  const chords = [
    [48, 55, 59, 64, 67],
    [45, 52, 55, 60, 64],
    [41, 48, 52, 57, 60],
    [43, 50, 53, 59, 62],
  ]
  function tone(note: number, b: number, d: number, v: number) {
    const f = 2 * Math.PI * 440 * 2 ** ((note - 69 + index * 2) / 12)
    for (let i = 0; i < d * rate; i++) {
      let t = i / rate,
        a = t * f
      data[(Math.floor(b * beat * rate) + i) % data.length] +=
        v *
        (Math.sin(a + 0.21 * Math.sin(2 * a) * Math.exp(-4 * t)) +
          0.23 * Math.sin(2 * a) +
          0.086 * Math.sin(3.005 * a)) *
        Math.min(1, t * 46) *
        Math.exp((-4 * t) / d) *
        (1 - t / d)
    }
  }
  for (let j = 0; j < 8; j++) {
    let c = chords[(j + index) % 4]
    c.forEach((n, k) => tone(n, j * 4 + k * 0.043, 3.6, k ? 0.084 : 0.14))
    tone(c[0] - 12, j * 4, 2.5, 0.16)
    for (let k = 0; k < 4; k++) {
      const b = j * 4 + k
      if ((j + k + index) % 3 !== 0)
        tone(
          c[2 + ((j * 3 + k * 7 + index) % 3)] + 12,
          b + (k === 1 ? 0.54 : 0),
          1.3,
          0.07,
        )
      for (let i = 0; i < rate * 0.24; i++) {
        let t = i / rate
        data[Math.floor(rate * b * beat) + i] +=
          (k % 2
            ? (Math.random() - 0.5) * 0.09
            : Math.sin(300 * t - 4 * Math.exp(-45 * t)) * 0.25) *
          Math.exp(-21 * t)
      }
    }
  }
  return buf
}
// Convert only the short original synth loops to PCM. All tracks can then
// share the same seekable player, with no full-track decoding in JS.
function wav(b: AudioBuffer) {
  const pcm = b.getChannelData(0),
    bytes = new DataView(new ArrayBuffer(44 + 2 * pcm.length))
  function tag(i: number, t: string) {
    for (const c of t) bytes.setUint8(i++, c.charCodeAt(0))
  }
  tag(0, 'RIFF')
  bytes.setUint32(4, 36 + 2 * pcm.length, true)
  tag(8, 'WAVEfmt ')
  bytes.setUint32(16, 16, true)
  bytes.setUint16(20, 1, true)
  bytes.setUint16(22, 1, true)
  bytes.setUint32(24, b.sampleRate, true)
  bytes.setUint32(28, 2 * b.sampleRate, true)
  bytes.setUint16(32, 2, true)
  bytes.setUint16(34, 16, true)
  tag(36, 'data')
  bytes.setUint32(40, pcm.length * 2, true)
  pcm.forEach((v, i) =>
    bytes.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true),
  )
  return URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' }))
}
export function useMusic(
  p: Playlist,
  update: Update,
  toast: (m: string) => void,
) {
  const player = useRef<HTMLAudioElement | null>(null)
  const [playing, play] = useState(false),
    [seq, bump] = useState(0)
  const mixer = useRef<{
    ctx: AudioContext
    volume: GainNode
    gains: GainNode[]
  } | null>(null)
  function init() {
    if (mixer.current) {
      void mixer.current.ctx.resume()
      return
    }
    const ctx = new AudioContext(),
      volume = ctx.createGain()
    volume.connect(ctx.destination)
    const audio = new Audio()
    audio.preload = 'none'
    ctx.createMediaElementSource(audio).connect(volume)
    player.current = audio
    audio.onended = () => {
      update((s) => ({
        playlist: {
          ...s.playlist,
          index: (s.playlist.index + 1) % s.playlist.tracks.length,
        },
      }))
    }
    const gains = [0, 1, 2].map((i) => {
      const gain = ctx.createGain()
      gain.gain.value = 0
      gain.connect(ctx.destination)
      const src = ctx.createBufferSource(),
        buf = ctx.createBuffer(1, ctx.sampleRate * 9, ctx.sampleRate),
        data = buf.getChannelData(0)
      let last = 0,
        crackle = 0
      for (let k = 0; k < data.length; k++) {
        const noise = Math.random() - 0.5
        if (Math.random() < 0.00044) crackle = 0.97
        last = 0.975 * last + noise * 0.065
        data[k] =
          i === 0
            ? noise * 0.19 + last
            : i === 1
              ? last * (1 + Math.sin((k / data.length) * 6.28) * 0.68)
              : last * 0.53 + noise * (crackle *= 0.985)
      }
      src.buffer = buf
      src.loop = true
      src.connect(gain)
      src.start()
      return gain
    })
    mixer.current = { ctx, volume, gains }
    bump((n) => n + 1)
  }
  const track = p.tracks[p.index]
  function music(dir: number) {
    init()
    if (dir === 0) play((v) => !v)
    else {
      update({
        playlist: {
          ...p,
          index: (p.index + dir + p.tracks.length) % p.tracks.length,
        },
      })
      play(true)
      bump((n) => n + 1)
    }
  }
  useEffect(() => {
    if (!mixer.current) return
    const { ctx, gains, volume } = mixer.current
    volume.gain.setTargetAtTime(p.volume, ctx.currentTime, 0.04)
    gains.forEach((g, i) =>
      g.gain.setTargetAtTime(p.ambient[i], ctx.currentTime, 0.04),
    )
  }, [p, seq])
  useEffect(() => {
    const el = player.current,
      ctx = mixer.current?.ctx
    if (!el || !ctx) return
    const url =
      track.src ||
      (credits(track.id)
        ? './music/' + track.id + '.m4a'
        : wav(piece(ctx, Number(track.id))))
    el.dataset.track = track.id
    el.src = url
    return () => {
      el.pause()
      el.removeAttribute('src')
      el.load()
      if (url.startsWith('blob:')) URL.revokeObjectURL(url)
    }
  }, [track, !!mixer.current])
  useEffect(() => {
    const el = player.current
    if (el) el.loop = p.loop
  }, [p.loop, seq])
  useEffect(() => {
    const el = player.current
    if (!el) return
    let active = true
    if (playing)
      void el.play().catch(() => {
        if (active) {
          play(false)
          toast('音频暂时无法播放，请检查网络或换一首')
        }
      })
    else el.pause()
    return () => {
      active = false
    }
  }, [track, playing, seq])
  useEffect(
    () => () => {
      player.current?.pause()
      void mixer.current?.ctx.close()
    },
    [],
  )
  return { music, playing, init, player }
}
export function Music({
  cloud,
  select,
  init,
  player,
}: {
  cloud?: CloudList
  select: (id: string) => void
  init: () => void
  player: React.RefObject<HTMLAudioElement | null>
}) {
  const { s, playing, update, music, toast } = useRoom(),
    p = s.playlist
  const [online, switchSource] = useState(!!cloud)
  const [filter, show] = useState('全部')
  const current = p.tracks[p.index],
    credit = credits(current.id)
  const details = (id: string) =>
    credits(id) ?? synthesized.find((t) => t.id === id)
  const info = details(current.id),
    audio = player.current
  const total =
    audio && Number.isFinite(audio.duration)
      ? audio.duration
      : info?.seconds || 0
  const patch = (x: Partial<Playlist>) => update({ playlist: { ...p, ...x } })
  return (
    <>
      <div className="tabs source">
        <button
          aria-pressed={!online}
          className={online ? '' : 'active'}
          onClick={() => {
            select('')
            switchSource(false)
          }}
        >
          小屋音乐
        </button>
        <button
          aria-pressed={online}
          className={online ? 'active' : ''}
          onClick={() => switchSource(true)}
        >
          网易云
        </button>
      </div>
      {online ? (
        <CloudMusic current={cloud} select={select} />
      ) : (
        <>
          <div className="album">
            <i className={playing ? 'spin' : ''} />
            <div className="song-heading">
              <h2>{current.title}</h2>
              {credit ? (
                <>
                  <a href={origin(credit.id)} target="_blank" rel="noreferrer">
                    {credit.original} · Kevin MacLeod
                  </a>
                  <small>
                    <a
                      href="https://creativecommons.org/licenses/by/4.0/"
                      target="_blank"
                      rel="noreferrer"
                    >
                      CC BY 4.0
                    </a>{' '}
                    · 转码及音量调整
                  </small>
                </>
              ) : (
                <small>{current.src ? '本地音乐' : '小屋原创 · 合成器'}</small>
              )}
            </div>
          </div>
          <div className="tabs">
            <button title="上一首" onClick={() => music(-1)}>
              <SkipBack />
            </button>
            <button
              title={playing ? '暂停播放' : '播放'}
              className="active"
              onClick={() => music(0)}
            >
              {playing ? <Pause /> : <Play />}
            </button>
            <button title="下一首" onClick={() => music(1)}>
              <SkipForward />
            </button>
            <button
              title="单曲循环"
              className={p.loop ? 'active' : ''}
              onClick={() => patch({ loop: !p.loop })}
            >
              <Repeat1 />
            </button>
          </div>
          <div className="timeline">
            {duration(1000 * (audio?.currentTime || 0))}
            <input
              type="range"
              min={0}
              max={total || 1}
              step=".1"
              disabled={!audio || !Number.isFinite(audio.duration)}
              value={audio?.currentTime || 0}
              aria-label="播放进度"
              data-track={audio?.dataset.track}
              onInput={(e) => {
                if (audio) audio.currentTime = +e.currentTarget.value
              }}
            />
            {duration(1000 * Math.round(total))}
          </div>
          <label>
            音乐音量
            <input
              type="range"
              min={0}
              max={1}
              step=".01"
              value={p.volume}
              onChange={(e) => patch({ volume: +e.target.value })}
            />
          </label>
          <h3>我的歌单 · {p.tracks.length} 首</h3>
          <div className="tabs wrap genre">
            {[
              '全部',
              '小屋',
              '琴键',
              '原声',
              '爵士',
              '氛围',
              ...(p.tracks.some((t) => t.src) ? ['本地'] : []),
            ].map((c) => (
              <button
                key={c}
                className={filter === c ? 'active' : ''}
                onClick={() => show(c)}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="queue">
            {p.tracks.map((t, i) => {
              const data = details(t.id)
              if (filter !== '全部' && filter !== (data?.category || '本地'))
                return null
              return (
                <div key={t.id} className="line">
                  <button
                    aria-current={i === p.index ? 'true' : undefined}
                    data-track={t.id}
                    className="plain grow song"
                    onClick={() => music(i - p.index)}
                  >
                    <small>
                      {i === p.index && playing
                        ? '▶'
                        : String(i + 1).padStart(2, '0')}
                    </small>
                    <span>{t.title}</span>
                    <small>
                      {data ? duration(data.seconds * 1000) : '本地'}
                    </small>
                  </button>
                  {t.src && (
                    <button
                      aria-label="移除歌曲"
                      onClick={() => {
                        if (p.tracks.filter((x) => x.src).length === 1)
                          show('全部')
                        patch({
                          tracks: p.tracks.filter((a) => a !== t),
                          index:
                            p.index === i
                              ? 0
                              : p.index > i
                                ? p.index - 1
                                : p.index,
                        })
                      }}
                    >
                      <Trash2 />
                    </button>
                  )}
                </div>
              )
            })}
          </div>
          <label className="file">
            ＋ 导入本地音乐
            <input
              type="file"
              accept="audio/*"
              multiple
              onChange={async (e) => {
                let files = [...(e.target.files || [])]
                if (files.some((f) => f.size > 25e6))
                  return toast('单首音乐请小于 25 MB')
                const tracks = await Promise.all(
                  files.map(async (f) => ({
                    id: crypto.randomUUID(),
                    title: f.name,
                    src: await readFile(f),
                  })),
                )
                patch({ tracks: p.tracks.concat(tracks) })
              }}
            />
          </label>
        </>
      )}
      <h3>环境混音</h3>
      {['细雨', '晚风', '壁炉'].map((t, i) => (
        <label key={t} className="row">
          {t}
          <input
            type="range"
            aria-label={t}
            min={0}
            max={1}
            step=".01"
            value={p.ambient[i]}
            onChange={(e) => {
              init()
              patch({
                ambient: p.ambient.map((v, j) =>
                  i === j ? +e.target.value : v,
                ),
              })
            }}
          />
        </label>
      ))}
      <Environment />
    </>
  )
}
