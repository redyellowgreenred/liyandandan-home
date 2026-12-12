import { useState } from 'react'
import Markdown from 'react-markdown'
import math from 'remark-math'
import gfm from 'remark-gfm'
import katex from 'rehype-katex'
import 'katex/dist/katex.min.css'
import { ArrowLeft, Plus, Save, Search, X, ChevronRight } from 'lucide-react'
import { useRoom, safeUrl, readFile } from './store'
import { levels, type Entry, uid, dateKey } from './model'
import { Subjects, Tasks, Stats } from './Study'
const nouns = ['科目', '藏书', '笔记', '作品']
export function createEntry(kind: number, subject = ''): Entry {
  return {
    kind,
    subject,
    id: uid(),
    title: '',
    color: ['#bd3c35', '#2e686c', '#505786', '#a76734'][kind],
    cover: '',
    content: '',
    published: false,
    url: '',
    created: Date.now(),
    chapters: [],
    archived: false,
    author: '',
    category: '',
    progress: 0,
    review: '',
    tags: '',
    notebook: { title: '随笔' },
    intro: '',
    file: '',
  }
}
export function MarkdownView({ text }: { text: string }) {
  return (
    <article>
      <Markdown
        remarkPlugins={[gfm, math]}
        rehypePlugins={[katex]}
        components={{
          img: ({ alt }) => <span>{alt}</span>,
          a: ({ href, children }) => (
            <a href={safeUrl(href || '')} target="_blank" rel="noreferrer">
              {children}
            </a>
          ),
        }}
      >
        {text}
      </Markdown>
    </article>
  )
}
function Cover({ item: a }: { item: Entry }) {
  return (
    <div className="cover" style={{ backgroundColor: a.color }}>
      {a.cover.startsWith('data:image/') ? (
        <img src={a.cover} alt="封面" />
      ) : (
        <b>{a.title.slice(0, 10)}</b>
      )}
    </div>
  )
}
export default function Shelf() {
  const {
      s,
      update,
      edit,
      draft: a,
      level: l,
      choose,
      toast,
      start,
    } = useRoom(),
    [search, find] = useState(''),
    [archived, show] = useState(false),
    [preview, read] = useState(false),
    [chapter, set] = useState(''),
    [book, filter] = useState('')
  const list = s.items.filter(
    (t) =>
      t.kind === l &&
      (l !== 0 || t.archived === archived) &&
      (!book || t.notebook.title === book) &&
      [
        t.title,
        t.content,
        t.author,
        t.category,
        t.tags,
        t.notebook.title,
        t.intro,
      ]
        .join(' ')
        .toLowerCase()
        .includes(search.toLowerCase()),
  )
  const saved = s.items.find((t) => t.id === a?.id)
  function leave() {
    if (
      a &&
      JSON.stringify(a) !== JSON.stringify(saved) &&
      !confirm('放弃未保存的修改？')
    )
      return
    edit(null)
    read(false)
  }
  if (!a)
    return (
      <>
        <div className="tabs">
          {levels.map((x, i) => (
            <button
              key={x}
              className={i === l ? 'active' : ''}
              onClick={() => {
                choose(i)
                find('')
                filter('')
              }}
            >
              {x}
            </button>
          ))}
        </div>
        <div className="row">
          <Search />
          <input
            placeholder="搜索标题、正文或标签"
            value={search}
            onChange={(e) => find(e.target.value)}
          />
        </div>
        <div className="row spread">
          <button
            className="primary"
            onClick={() => {
              edit(createEntry(l))
              read(false)
            }}
          >
            <Plus />
            新建{nouns[l]}
          </button>
          {l === 0 && (
            <button onClick={() => show(!archived)}>
              {archived ? '返回科目' : '已归档'}
            </button>
          )}
          {l === 2 && (
            <select
              aria-label="选择笔记本"
              value={book}
              onChange={(e) => filter(e.target.value)}
            >
              <option value="">全部笔记本</option>
              {[
                ...new Set(
                  s.items
                    .filter((t) => t.kind === 2)
                    .map((t) => t.notebook.title),
                ),
              ].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          )}
        </div>
        {!list.length && (
          <p className="empty">
            {search
              ? '没有匹配的内容'
              : archived && l === 0
                ? '没有已归档的科目'
                : '这一层还是空的'}{' '}
          </p>
        )}
        {list.map((t) => (
          <button
            key={t.id}
            className="entry"
            onClick={() => {
              edit(t)
              read(false)
            }}
          >
            <Cover item={t} />
            <div className="grow">
              <b>{t.title}</b>
              <small>
                {
                  [
                    t.chapters.length
                      ? t.chapters.filter((c) => c.done).length +
                        ' / ' +
                        t.chapters.length +
                        ' 章'
                      : '尚无章节',
                    t.author +
                      ' · ' +
                      (t.progress === 100
                        ? '已读'
                        : t.progress
                          ? '在读'
                          : '想读') +
                      ' ' +
                      t.progress +
                      '%',
                    t.notebook.title + '　' + t.tags,
                    dateKey(t.created) + '　' + t.intro,
                  ][l]
                }
              </small>
            </div>
            <ChevronRight />
          </button>
        ))}
      </>
    )
  function change(p: Partial<Entry>) {
    edit({ ...a!, ...p })
  }
  function save() {
    if (!a?.title.trim()) return toast('请输入标题')
    if (a.url && !safeUrl(a.url)) return toast('请输入 http 或 https 链接')
    update({ items: [a, ...s.items.filter((x) => x.id !== a.id)] })
    toast('已保存到书架')
    show(a.archived)
    filter('')
    find('')
    read(false)
    edit(null)
  }
  const field = (
    key:
      | 'title'
      | 'url'
      | 'author'
      | 'category'
      | 'tags'
      | 'intro'
      | 'review'
      | 'file',
    label: string,
  ) => (
    <label className="grow">
      {label}
      <input
        value={a[key]}
        onChange={(e) => change({ [key]: e.target.value })}
      />
    </label>
  )
  const n = a.kind,
    links = s.items.filter((t) => t.subject === a.id)
  return (
    <div key={a.id}>
      <div className="row spread sticky">
        <button onClick={leave}>
          <ArrowLeft />
          {levels[n]}
        </button>
        <button className="primary" onClick={save}>
          <Save />
          保存{nouns[n]}
        </button>
      </div>
      <div className="row">
        <Cover item={a} />
        {field('title', n === 0 ? '科目名称' : '标题')}
        <label>
          书色
          <input
            type="color"
            value={a.color}
            onChange={(e) => change({ color: e.target.value })}
          />
        </label>
      </div>
      <div className="row">
        <label className="file">
          上传封面
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={async (e) => {
              const f = e.target.files?.[0]
              if (!f) return
              if (f.size > 2e6) return toast('封面请小于 2 MB')
              change({ cover: await readFile(f) })
            }}
          />
        </label>
        {a.cover && (
          <button onClick={() => change({ cover: '' })}>恢复默认</button>
        )}
        {n !== 0 && (
          <Subjects id={a.subject} onChange={(v) => change({ subject: v })} />
        )}
      </div>
      {n === 1 && (
        <>
          <div className="row">
            {field('author', '作者')}
            {field('category', '分类')}
          </div>
          <label>
            阅读进度　{a.progress}% ·{' '}
            {a.progress === 100 ? '已读' : a.progress ? '在读' : '想读'}
            <input
              type="range"
              min="0"
              max="100"
              value={a.progress}
              onChange={(e) => change({ progress: +e.target.value })}
            />
          </label>
          {field('review', '个人评价')}
        </>
      )}
      {n === 2 && (
        <div className="row">
          <label className="grow">
            笔记本
            <input
              list="books"
              value={a.notebook.title}
              onChange={(e) => change({ notebook: { title: e.target.value } })}
            />
            <datalist id="books">
              {s.items
                .filter((t) => t.kind === 2)
                .map((t) => (
                  <option key={t.id}>{t.notebook.title}</option>
                ))}
            </datalist>
          </label>
          {field('tags', '标签')}
        </div>
      )}
      {n === 3 && (
        <>
          <p>创建于 {dateKey(a.created)}</p>
          {field('intro', '作品简介')}
          {field('file', '本地文件引用（仅记录名称或路径）')}
        </>
      )}
      <div className="row">
        {field('url', '资料链接')}
        {safeUrl(a.url) && (
          <a href={safeUrl(a.url)} target="_blank" rel="noreferrer">
            打开
          </a>
        )}
      </div>
      <div className="row spread">
        <h3>{n === 0 ? '学习资料' : '正文'} · Markdown</h3>
        <button onClick={() => read(!preview)}>
          {preview ? '编辑' : '预览'}
        </button>
      </div>
      {preview ? (
        <MarkdownView text={a.content} />
      ) : (
        <textarea
          rows={n === 2 ? 12 : 5}
          aria-label="正文"
          placeholder="支持 Markdown、代码块和 $公式$"
          value={a.content}
          onChange={(e) => change({ content: e.target.value })}
        />
      )}
      {n === 0 && (
        <>
          <h3>
            章节进度　{a.chapters.filter((c) => c.done).length} /{' '}
            {a.chapters.length}
          </h3>
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault()
              if (!chapter.trim()) return
              change({
                chapters: [
                  ...a.chapters,
                  { id: uid(), title: chapter, done: false },
                ],
              })
              set('')
            }}
          >
            <input
              placeholder="章节名称"
              value={chapter}
              onChange={(e) => set(e.target.value)}
            />
            <button aria-label="添加章节">
              <Plus />
            </button>
          </form>
          {a.chapters.map((c) => (
            <div key={c.id} className="line">
              <input
                type="checkbox"
                aria-label="完成章节"
                checked={c.done}
                onChange={() =>
                  change({
                    chapters: a.chapters.map((t) =>
                      t === c ? { ...t, done: !t.done } : t,
                    ),
                  })
                }
              />
              <input
                aria-label="编辑章节"
                value={c.title}
                onChange={(e) =>
                  change({
                    chapters: a.chapters.map((t) =>
                      t === c ? { ...t, title: e.target.value } : t,
                    ),
                  })
                }
              />
              <button
                onClick={() =>
                  change({ chapters: a.chapters.filter((t) => t !== c) })
                }
              >
                <X />
              </button>
            </div>
          ))}
          {saved && (
            <>
              <Tasks subject={a.id} />
              <Stats subject={a.id} />
              <button
                className="primary wide"
                disabled={!!s.timer || saved !== a}
                onClick={() => start(a.id, false)}
              >
                专注学习 · {s.minutes || 25} 分钟
              </button>
              <h3>关联内容</h3>
              {links.map((t) => (
                <button
                  key={t.id}
                  className="wide"
                  disabled={saved !== a}
                  onClick={() => {
                    edit(t)
                    choose(t.kind)
                  }}
                >
                  {levels[t.kind]} · {t.title}
                </button>
              ))}
              <div className="tabs">
                {[1, 2, 3].map((i) => (
                  <button
                    key={i}
                    disabled={saved !== a}
                    onClick={() => {
                      edit(createEntry(i, a.id))
                      choose(i)
                    }}
                  >
                    ＋{nouns[i]}
                  </button>
                ))}
              </div>
            </>
          )}
          <button
            className="wide"
            onClick={() => change({ archived: !a.archived })}
          >
            {a.archived ? '恢复科目' : '归档科目'} · 保存后生效
          </button>
        </>
      )}
      {n === 3 && (
        <label className="row">
          <input
            type="checkbox"
            checked={a.published}
            onChange={() => change({ published: !a.published })}
          />
          允许在参观链接中展示标题、简介、正文和链接
        </label>
      )}
      {saved && n !== 0 && (
        <button
          className="wide"
          onClick={() => {
            if (confirm('从书架永久删除此条目？')) {
              update({ items: s.items.filter((t) => t.id !== a.id) })
              edit(null)
            }
          }}
        >
          删除{nouns[n]}
        </button>
      )}
    </div>
  )
}
