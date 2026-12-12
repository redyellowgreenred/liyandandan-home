import { useState } from 'react'
import {
  Check,
  Trash2,
  Plus,
  Play,
  Pause,
  Square,
  History,
  CheckCheck,
} from 'lucide-react'
import { useRoom } from './store'
import { dateKey, duration, elapsed, uid } from './model'
export function Subjects({
  id,
  onChange,
}: {
  id: string
  onChange: (v: string) => void
}) {
  const { s } = useRoom()
  return (
    <select
      aria-label="关联科目"
      value={id}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">自由学习</option>
      {s.items
        .filter((a) => !a.kind && (!a.archived || a.id === id))
        .map((a) => (
          <option key={a.id} value={a.id}>
            {a.title}
          </option>
        ))}
    </select>
  )
}
export function Tasks({ subject = '', full = false }) {
  const { s, update, now } = useRoom(),
    [date, select] = useState(dateKey(now)),
    [text, set] = useState(''),
    [sub, link] = useState(subject)
  const list = s.tasks.filter((t) =>
    subject ? t.subject === subject : t.date === date,
  )
  return (
    <section>
      <div className="row spread">
        <h3>
          {subject
            ? '科目任务'
            : date === dateKey(now)
              ? '今日待办'
              : '计划清单'}
          　{list.filter((t) => t.done).length}/{list.length}
        </h3>
        {(full || subject) && (
          <input
            aria-label="计划日期"
            type="date"
            value={date}
            onChange={(e) => select(e.target.value)}
          />
        )}
      </div>
      {full && <Subjects id={sub} onChange={link} />}
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault()
          if (!text.trim() || !date) return
          update({
            tasks: [
              ...s.tasks,
              {
                id: uid(),
                date,
                subject: sub,
                title: text.trim(),
                done: false,
              },
            ],
          })
          set('')
        }}
      >
        <input
          placeholder="添加任务"
          aria-label="添加任务"
          value={text}
          onChange={(e) => set(e.target.value)}
        />
        <button className="primary" aria-label="添加">
          <Plus />
        </button>
      </form>
      {list.map((t) => (
        <div className="line" key={t.id}>
          <button
            className={'plain grow ' + (t.done ? 'done' : '')}
            onClick={() =>
              update({
                tasks: s.tasks.map((x) =>
                  x === t ? { ...x, done: !x.done } : x,
                ),
              })
            }
          >
            {t.done ? <CheckCheck /> : <Square />}
            {t.title}
          </button>
          <small>
            {subject ? t.date : s.items.find((i) => i.id === t.subject)?.title}
          </small>
          <button
            className="plain"
            aria-label="删除任务"
            onClick={() => update({ tasks: s.tasks.filter((x) => x !== t) })}
          >
            <Trash2 size={17} />
          </button>
        </div>
      ))}
      {full && (
        <>
          <h3>其他日期的待办</h3>
          {[
            ...new Set(
              s.tasks
                .filter((t) => t.date !== date && !t.done)
                .map((t) => t.date),
            ),
          ]
            .sort()
            .map((d) => (
              <button key={d} onClick={() => select(d)}>
                {d} · {s.tasks.filter((t) => t.date === d && !t.done).length}
              </button>
            ))}
        </>
      )}
    </section>
  )
}
export function Stats({ subject = '' }) {
  const { s, now } = useRoom(),
    today = dateKey(now),
    monday = new Date(now)
  monday.setHours(0, 0, 0, 0)
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7))
  const records = s.sessions.filter((t) => !subject || t.subject === subject),
    sum = (a: typeof records) => duration(a.reduce((n, r) => n + r.ms, 0))
  return (
    <section>
      <h3>学习记录</h3>
      <div className="stats">
        {['今日', '本周', '累计'].map((name, i) => (
          <div key={name}>
            {name}
            <strong>
              {sum(
                records.filter((t) =>
                  i === 0
                    ? dateKey(t.end) === today
                    : i === 1
                      ? t.end >= +monday
                      : true,
                ),
              )}
            </strong>
          </div>
        ))}
      </div>
      {records.length === 0 && <p>结束第一次专注后，记录会出现在这里。</p>}
      {records.map((r) => (
        <div key={r.id} className="line">
          <span>
            {dateKey(r.end)}　{new Date(r.end).toTimeString().slice(0, 5)}
          </span>
          <b className="grow">
            {s.items.find((a) => a.id === r.subject)?.title || '自由学习'}
          </b>
          {duration(r.ms)}
        </div>
      ))}
    </section>
  )
}
export function Desk() {
  const { s, update, start, open } = useRoom(),
    [sub, link] = useState(''),
    [count, mode] = useState(false)
  return (
    <>
      <div className="tabs">
        {['番茄钟', '正向计时'].map((x, i) => (
          <button
            key={x}
            className={!!i === count ? 'active' : ''}
            onClick={() => mode(!!i)}
          >
            {x}
          </button>
        ))}
      </div>
      <div className="digits">
        {count ? '00:00' : duration(s.minutes * 60000)}
      </div>
      {!count && (
        <div className="row">
          {(['minutes', 'rest'] as const).map((k, i) => (
            <label className="grow" key={k}>
              {i ? '休息' : '专注'}（分钟）
              <input
                type="number"
                min={i ? 0 : 1}
                max={180}
                value={s[k] || ''}
                placeholder="0"
                onChange={(e) =>
                  update({
                    [k]: Math.min(
                      180,
                      Math.max(0, Math.floor(+e.target.value)),
                    ),
                  })
                }
              />
            </label>
          ))}
        </div>
      )}
      <h3>当前科目</h3>
      <Subjects id={sub} onChange={link} />
      <button
        className="primary wide"
        disabled={!!s.timer || (!count && !s.minutes)}
        onClick={() => start(sub, count)}
      >
        <Play fill="currentColor" /> 开始学习
      </button>
      <Tasks />
      <button className="wide" onClick={() => open('history')}>
        <History /> 学习记录
      </button>
    </>
  )
}
export function Clock() {
  const { s, now, finish, pause, open } = useRoom(),
    t = s.timer!
  const ms = elapsed(t, now)
  return (
    <div className="clock">
      <div>
        <small>
          {t.breakTime
            ? '休息中'
            : t.pause
              ? '暂停中'
              : s.items.find((i) => i.id === t.subject)?.title || '自由学习'}
        </small>
        <strong>
          {duration(
            t.limit ? Math.ceil(Math.max(t.limit - ms, 0) / 1000) * 1000 : ms,
          )}
        </strong>
      </div>
      <button title={t.pause ? '继续' : '暂停'} onClick={pause}>
        {t.pause ? <Play /> : <Pause />}
      </button>
      <button title="结束" onClick={() => finish()}>
        {t.breakTime ? <Check /> : <Square fill="currentColor" size={17} />}
      </button>
      <button onClick={() => open('music')}>音乐</button>
      <button onClick={() => open('tasks')}>待办</button>
    </div>
  )
}
