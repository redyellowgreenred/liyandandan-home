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
export function useMusic(
  p: Playlist,
  update: Update,
  toast: (m: string) => void,
) {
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
    if (!mixer.current || !track) return
    const { ctx, volume } = mixer.current
    let active = true,
      source: AudioBufferSourceNode | undefined,
      offset = 0,
      from = 0

    async function begin() {
      try {
        let buffer = track.src
          ? await ctx.decodeAudioData(
              await (await fetch(track.src)).arrayBuffer(),
            )
          : piece(ctx, Number(track.id))
        if (!active) return
        source = ctx.createBufferSource()
        source.buffer = buffer
        source.loop = p.loop
        source.connect(volume)
        source.onended = () => {
          if (!active) return
          update((s) => ({
            playlist: {
              ...s.playlist,
              index: (s.playlist.index + 1) % s.playlist.tracks.length,
            },
          }))
          bump((n) => n + 1)
        }
        from = ctx.currentTime
        offset =
          resume.current?.id === track.id
            ? resume.current.time % buffer.duration
            : 0
        source.start(0, offset)
      } catch {
        play(false)
        toast('浏览器无法解码此音频')
      }
    }
    if (playing) void begin()
    return () => {
      active = false
      if (source) {
        resume.current = { id: track.id, time: ctx.currentTime - from + offset }
        source.stop()
        source.disconnect()
      }
    }
  }, [track, playing, p.loop, seq])
  const resume = useRef<{ id: string; time: number } | null>(null)
  useEffect(
    () => () => {
      void mixer.current?.ctx.close()
    },
    [],
  )
  return { music, playing, init }
}
export function Music({ init }: { init: () => void }) {
  const { s, playing, update, music, toast } = useRoom(),
    p = s.playlist
  const patch = (x: Partial<Playlist>) => update({ playlist: { ...p, ...x } })
  return (
    <>
      <div className="album">
        <i className={playing ? 'spin' : ''} />
        <h2>{p.tracks[p.index].title}</h2>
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
      <h3>我的歌单</h3>
      {p.tracks.map((t, i) => (
        <div key={t.id} className="line">
          <button
            className="plain grow"
            onClick={() => {
              if (i === p.index) {
                music(0)
              } else music(i - p.index)
            }}
          >
            {i === p.index ? '▶' : ''} {t.title}
          </button>
          {t.src && (
            <button
              aria-label="移除歌曲"
              onClick={() =>
                patch({
                  tracks: p.tracks.filter((a) => a !== t),
                  index:
                    p.index === i ? 0 : p.index > i ? p.index - 1 : p.index,
                })
              }
            >
              <Trash2 />
            </button>
          )}
        </div>
      ))}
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
  )
}
