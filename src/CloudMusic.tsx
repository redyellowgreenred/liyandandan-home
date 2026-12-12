import { useState } from 'react'
import {
  ArrowUpRight,
  BookmarkPlus,
  ListMusic,
  Square,
  Trash2,
} from 'lucide-react'
import { useRoom } from './store'

import { playlistId, type CloudList } from './cloudList'
export function CloudMusic({
  current,
  select,
}: {
  current?: CloudList
  select: (id: string) => void
}) {
  const { s, update, playing, music } = useRoom()
  const [input, setInput] = useState('')
  const [alias, setAlias] = useState('')
  const [error, warn] = useState('')
  const lists = s.playlist.cloud || []
  const save = (cloud: CloudList[]) =>
    update({ playlist: { ...s.playlist, cloud } })
  function launch(id: string) {
    if (playing) music(0)
    select(id)
    warn('')
  }
  return (
    <section className="cloud">
      {current && (
        <div className="cloud-now">
          <div className="row">
            <b className="grow">{current.name}</b>
            <button onClick={() => select('')} title="停止网易云播放">
              <Square />
              停止
            </button>
          </div>
          <iframe
            key={current.id}
            title="网易云歌单播放器"
            referrerPolicy="no-referrer"
            sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
            src={
              'https://music.163.com/outchain/player?type=0&id=' +
              current.id +
              '&auto=0&height=320'
            }
          />
          <div className="row spread">
            <small>点上方播放，收起后继续听</small>
            <a
              target="_blank"
              rel="noreferrer"
              href={'https://music.163.com/playlist?id=' + current.id}
            >
              去网易云听
              <ArrowUpRight size={15} />
            </a>
          </div>
        </div>
      )}
      <h3>添加公开歌单</h3>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const id = playlistId(input)
          if (!id) {
            warn(
              /163cn\.tv|163\.cn|163cn\.link/i.test(input)
                ? '请在浏览器打开短链接，再复制跳转后的完整歌单网址。'
                : '请输入网易云公开歌单的完整链接或数字 ID，单曲链接不可用。',
            )
            return
          }
          const name =
            alias.trim() ||
            lists.find((t) => t.id === id)?.name ||
            input.match(/《([^》]+)》/)?.[1]?.slice(0, 40) ||
            '歌单 ' + id
          save([{ id, name }, ...lists.filter((t) => t.id !== id)])
          launch(id)
          setInput('')
          setAlias('')
          e.currentTarget.closest('.body')?.scrollTo(0, 0)
        }}
      >
        <label>
          歌单链接或 ID
          <input
            placeholder="粘贴网易云歌单分享内容或数字 ID"
            value={input}
            maxLength={2048}
            onChange={(e) => {
              setInput(e.target.value)
              warn('')
            }}
          />
        </label>
        <input
          aria-label="歌单备注"
          placeholder="给歌单起个名字（可选）"
          value={alias}
          maxLength={40}
          onChange={(e) => setAlias(e.target.value)}
        />
        {error && <p role="alert">{error}</p>}
        <button className="primary wide" disabled={!input.trim()}>
          <BookmarkPlus />
          保存并打开
        </button>
      </form>
      <small>
        打开歌单会连接网易云音乐并暂停小屋音乐。部分曲目可能无法外放，请在网易云收听。
      </small>
      {lists.length > 0 && (
        <>
          <h3>已保存的歌单 · {lists.length}</h3>
          {lists.map(({ id, name }) => (
            <div key={id} className="line">
              <button
                className="plain grow"
                aria-current={id === current?.id ? 'true' : undefined}
                onClick={(e) => {
                  launch(id)
                  e.currentTarget.closest('.body')?.scrollTo(0, 0)
                }}
              >
                <ListMusic />
                <span>
                  {name}
                  <small>ID {id}</small>
                </span>
              </button>
              <button
                aria-label={'移除歌单 ' + name}
                onClick={() => {
                  if (current?.id === id) select('')
                  save(lists.filter((t) => t.id !== id))
                }}
              >
                <Trash2 />
              </button>
            </div>
          ))}
        </>
      )}
    </section>
  )
}
