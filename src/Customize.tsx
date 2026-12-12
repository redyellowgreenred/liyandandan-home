import { useState } from 'react'
import {
  ArrowUp,
  ArrowLeft,
  ArrowDown,
  ArrowRight,
  RotateCcw,
  RotateCw,
  Heart,
  Save,
} from 'lucide-react'
import { useRoom, valid } from './store'
import {
  styles,
  defaults,
  weather,
  layout,
  characters,
  startingLook,
  type Outfit,
  type Room,
  type FurnitureItem,
} from './model'
export const colors = [
  '#fff2df',
  '#e6ac72',
  '#ad5445',
  '#a37e97',
  '#556584',
  '#377473',
  '#643d2e',
  '#30263d',
]
function Paint({
  value,
  select,
}: {
  value: string
  select: (v: string) => void
}) {
  return (
    <div className="row palette">
      {colors.map((c) => (
        <button
          key={c}
          aria-label={c}
          aria-pressed={c === value}
          style={{ background: c }}
          onClick={() => select(c)}
        />
      ))}
      <input
        aria-label="自定义颜色"
        type="color"
        value={value || '#333333'}
        onChange={(e) => select(e.target.value)}
      />
    </div>
  )
}
export function Wardrobe() {
  const { s, update, toast, open } = useRoom(),
    u = s.user,
    a = u.avatar,
    [original] = useState(u),
    [tab, T] = useState(8)
  const plush = ['Mikan', 'Mochi', 'Orbit'].includes(a.style)
  function apply(v: Partial<typeof a>) {
    if (v.style && v.style !== a.style) {
      const looks = { ...u.looks, [a.style]: a }
      const avatar = { ...(looks[v.style] || startingLook(v.style)), ...v }
      update({ user: { ...u, looks, avatar } })
    } else update({ user: { ...u, avatar: { ...a, ...v } } })
  }
  function dress(o: Outfit) {
    const style = plush || a.style === 'Fumiriya' ? a.style : o.style
    apply({ ...o, style, hair: plush ? a.hair : o.hair })
  }
  const k = (
    ['top', 'top', 'bottom', 'coat', 'shoes', 'hair', 'accessory'] as const
  )[tab]
  const { skin, eyes, face, build, ...outfit } = a
  function favorite(o: Outfit) {
    return JSON.stringify(o) === JSON.stringify(outfit)
  }
  return (
    <>
      <div className="tabs wrap wardrobe-tabs">
        <button onClick={() => T(8)} className={tab === 8 ? 'active' : ''}>
          角色
        </button>
        {[
          '套装',
          '上衣',
          '下装',
          '外套',
          '鞋子',
          plush ? '点缀' : '发型',
          '配饰',
          '身份',
        ].map((t, i) => (
          <button
            key={t}
            onClick={() => T(i)}
            className={tab === i ? 'active' : ''}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === 8 ? (
        <div className="cast">
          {characters.map((c) => (
            <button
              className="portrait"
              aria-pressed={a.style === c.id}
              key={c.id}
              onClick={() => apply({ style: c.id })}
            >
              <img src={'./portraits/' + c.id + '.jpg'} alt="" />
              <b>{c.name}</b>
              <small>{c.type}</small>
            </button>
          ))}
        </div>
      ) : tab === 0 ? (
        <>
          <h3>完整搭配</h3>
          {['放学路上', '薄荷假日', '深夜电台'].map((t, i) => (
            <button className="look" key={t} onClick={() => dress(styles[i])}>
              <b>
                0{i + 1}　{t}
              </b>
              {[
                styles[i].hair,
                styles[i].coat || styles[i].top,
                styles[i].bottom,
              ].map((color, j) => (
                <i key={j} style={{ background: color }} />
              ))}
            </button>
          ))}
          <h3>按心情推荐 · 配色规则</h3>
          <div className="tabs">
            {['明朗', '平静', '酷感'].map((t, i) => (
              <button
                key={t}
                onClick={() =>
                  dress({
                    ...styles[i],
                    hair: a.hair,
                    top: colors[[1, 0, 4][i]],
                    bottom: colors[[4, 5, 7][i]],
                    accessory: i === 0 ? '领结' : '耳机',
                  })
                }
              >
                {t}
              </button>
            ))}
          </div>
          <h3>收藏搭配</h3>
          {u.favorites.map((o, i) => (
            <div className="row" key={i}>
              <button className="look" onClick={() => apply(o)}>
                搭配 {i + 1}
                {[o.hair, o.coat || o.top, o.bottom].map((c, j) => (
                  <i key={j} style={{ background: c }} />
                ))}
              </button>
              <button
                onClick={() =>
                  update({
                    user: {
                      ...u,
                      favorites: u.favorites.filter((t) => t !== o),
                    },
                  })
                }
              >
                移除
              </button>
            </div>
          ))}
        </>
      ) : tab === 7 ? (
        <>
          <h3>角色身份</h3>
          {u.locked ? (
            <>
              <p>{u.name} · 身份已锁定</p>
              <button
                onClick={() => {
                  if (confirm('解锁昵称和基础外观以便修改？'))
                    update({ user: { ...u, locked: false } })
                }}
              >
                修正身份
              </button>
            </>
          ) : (
            <>
              <label>
                昵称
                <input
                  maxLength={18}
                  value={u.name}
                  onChange={(e) =>
                    update({ user: { ...u, name: e.target.value } })
                  }
                />
              </label>
              {(['skin', 'eyes'] as const).map((x, i) => (
                <div key={x}>
                  <h3>{[plush ? '外观底色' : '肤色', '瞳色'][i]}</h3>
                  <Paint value={a[x]} select={(v) => apply({ [x]: v })} />
                </div>
              ))}
              {(['face', 'build'] as const).map((x, i) => (
                <label key={x}>
                  {['脸型', '身形'][i]}
                  <input
                    type="range"
                    min=".9"
                    max="1.12"
                    step=".01"
                    value={a[x]}
                    onChange={(e) => apply({ [x]: +e.target.value })}
                  />
                </label>
              ))}
            </>
          )}
        </>
      ) : tab === 6 ? (
        <div className="tabs">
          {['无', '领结', '耳机'].map((t) => (
            <button
              key={t}
              className={t === a.accessory ? 'active' : ''}
              onClick={() => apply({ accessory: t })}
            >
              {t}
            </button>
          ))}
        </div>
      ) : (
        <>
          {tab === 5 && !plush && a.style !== 'Fumiriya' && (
            <div className="tabs">
              {['Shibu', 'Shino', 'Aoi'].map((t, i) => (
                <button
                  key={t}
                  className={a.style === t ? 'active' : ''}
                  onClick={() => apply({ style: t })}
                >
                  {['短发', '长发', '双马尾'][i]}
                </button>
              ))}
            </div>
          )}
          <h3>{tab === 5 ? (plush ? '点缀颜色' : '发色') : '选择颜色'}</h3>
          {tab === 1 && a.coat && (
            <p>外套会遮挡上衣。可在「外套」中脱下查看。</p>
          )}
          <Paint value={a[k]} select={(v) => apply({ [k]: v })} />
          {tab === 3 && (
            <button onClick={() => apply({ coat: '' })}>脱下外套</button>
          )}
        </>
      )}
      <div className="actions">
        <button title="恢复原有搭配" onClick={() => update({ user: original })}>
          <RotateCcw />
        </button>
        <button
          title="收藏搭配"
          disabled={u.favorites.some(favorite)}
          onClick={() => {
            update({ user: { ...u, favorites: [...u.favorites, outfit] } })
            toast('搭配已收藏')
          }}
        >
          <Heart />
        </button>
        <button
          className="primary grow"
          onClick={() => {
            update({
              user: { ...u, name: u.name.trim() || '凛', locked: true },
            })
            toast('造型已保存')
            open()
          }}
        >
          <Save />
          保存形象
        </button>
      </div>
    </>
  )
}
export function fits(f: FurnitureItem, others: FurnitureItem[]) {
  if (f.hidden) return true
  const axes = (a: FurnitureItem) => {
    const r = (a.angle * Math.PI) / 180
    return [
      [Math.cos(r), -Math.sin(r)],
      [Math.sin(r), Math.cos(r)],
    ]
  }
  function radius(a: FurnitureItem, [x, y]: number[]) {
    const [u, v] = axes(a)
    return (
      (a.w * Math.abs(x * u[0] + y * u[1]) +
        a.d * Math.abs(x * v[0] + y * v[1])) /
      2
    )
  }
  if (
    Math.abs(f.x) + radius(f, [1, 0]) > 3.21 ||
    f.z - radius(f, [0, 1]) < -1.846 ||
    f.z + radius(f, [0, 1]) > 1.88
  )
    return false
  const floor = (a: FurnitureItem) => !['rug', 'prints'].includes(a.id)
  return (
    !floor(f) ||
    others.every(
      (g) =>
        g.id === f.id ||
        g.hidden ||
        !floor(g) ||
        axes(f)
          .concat(axes(g))
          .some(
            (v) =>
              Math.abs(v[0] * (f.x - g.x) + v[1] * (f.z - g.z)) >=
              radius(f, v) + radius(g, v) - 0.002,
          ),
    )
  )
}
export function Editor({
  selected,
  pick,
}: {
  selected: string
  pick: (id: string) => void
}) {
  const { s, update, toast, open } = useRoom(),
    [original] = useState(s.room),
    room = s.room,
    f = room.layout.find((v) => v.id === selected) || room.layout[0]
  const change = (v: Partial<Room>) => update({ room: { ...room, ...v } })
  function move(p: Partial<FurnitureItem>) {
    let item = { ...f, ...p }
    if (!fits(item, room.layout)) return toast('此处放不下，请移动或旋转后再试')
    change({ layout: room.layout.map((a) => (a === f ? item : a)) })
  }
  const wall = f.id === 'prints'
  return (
    <>
      <div className="tabs wrap">
        {room.layout.map((i) => (
          <button
            key={i.id}
            onClick={() => pick(i.id)}
            className={f === i ? 'active' : ''}
          >
            {i.hidden ? '＋' : ''}
            {i.name}
          </button>
        ))}
      </div>
      <h3>摆放 · 10 cm 网格</h3>
      <div className="tabs">
        {[
          [-1, 0],
          [0, -1],
          [0, 1],
          [1, 0],
        ].map(([x, z], i) => {
          const Icon = [ArrowLeft, ArrowUp, ArrowDown, ArrowRight][i]
          return (
            <button
              title={['左移', '向后', '向前', '右移'][i]}
              key={i}
              disabled={wall && !!z}
              onClick={() => move({ x: f.x + x * 0.1, z: f.z + z * 0.1 })}
            >
              <Icon />
            </button>
          )
        })}
        {!wall &&
          [-1, 1].map((n) => (
            <button
              title={n === 1 ? '左转' : '右转'}
              key={n}
              onClick={() => move({ angle: f.angle + 15 * n })}
            >
              {n === 1 ? <RotateCcw /> : <RotateCw />}
            </button>
          ))}
      </div>
      <h3>材质配色</h3>
      <Paint value={f.material} select={(material) => move({ material })} />
      <div className="row">
        <button onClick={() => move({ hidden: !f.hidden })}>
          {f.hidden ? '放回房间' : '移除家具'}
        </button>
        {!wall && (
          <button
            onClick={() =>
              move({ model: f.model === f.id ? f.id + '-alt' : f.id })
            }
          >
            更换款式
          </button>
        )}
        <button onClick={() => move(layout.find((a) => a.id === f.id)!)}>
          恢复此件
        </button>
      </div>
      <h3>软装与灯光</h3>
      <div className="row spread">
        {(['wall', 'floor', 'curtain', 'lamp'] as const).map((t, i) => (
          <label key={t}>
            {['墙面', '地板', '窗帘', '台灯'][i]}
            <input
              type="color"
              value={room[t]}
              onChange={(e) => change({ [t]: e.target.value })}
            />
          </label>
        ))}
      </div>
      <div className="actions">
        <button onClick={() => update({ room: original })}>撤销更改</button>
        <button
          className="primary grow"
          onClick={() => {
            open()
            toast('布局已保存')
          }}
        >
          <Save />
          保存布局
        </button>
      </div>
    </>
  )
}
export function Environment() {
  const { s, update } = useRoom()
  return (
    <>
      <h3>窗外风景</h3>
      <div className="tabs">
        {weather.map((t, i) => (
          <button
            className={s.room.weather === i ? 'active' : ''}
            onClick={() => update({ room: { ...s.room, weather: i } })}
            key={t}
          >
            {t}
          </button>
        ))}
      </div>
      <label className="line">
        <input
          type="checkbox"
          checked={s.mono}
          onChange={() => update({ mono: !s.mono })}
        />
        全局黑白模式
      </label>
    </>
  )
}
export function Settings() {
  const { s, update, toast } = useRoom()
  return (
    <>
      <Environment />
      <h3>渲染画质</h3>
      <div className="tabs">
        {['低 · Low', '中 · Medium', '高 · High'].map((t, i) => (
          <button
            className={s.quality === i ? 'active' : ''}
            onClick={() => update({ quality: i })}
            key={t}
          >
            {t}
          </button>
        ))}
      </div>
      <label className="line">
        <input
          type="checkbox"
          checked={s.reduce}
          onChange={() => update({ reduce: !s.reduce })}
        />
        减少动态效果
      </label>
      <h3>本地存档</h3>
      <p>数据保存在此浏览器。清除站点数据或更换设备前，请导出备份。</p>
      <div className="row">
        <button
          onClick={() => {
            const a = document.createElement('a')
            a.href = URL.createObjectURL(
              new Blob([JSON.stringify(s)], { type: 'application/json' }),
            )
            a.download = '李彦蛋蛋的温馨小屋-' + Date.now() + '.json'
            a.click()
            setTimeout(() => URL.revokeObjectURL(a.href), 2000)
          }}
        >
          导出备份
        </button>
        <label className="file">
          导入备份
          <input
            type="file"
            accept=".json"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              if (!file) return
              try {
                const data = valid(JSON.parse(await file.text()))
                if (confirm('用此备份覆盖当前数据？进行中的专注将结束。')) {
                  update({ ...defaults(), ...data, timer: null })
                  toast('已恢复备份')
                }
              } catch {
                toast('备份格式不正确')
              }
              e.target.value = ''
            }}
          />
        </label>
      </div>
      <p>拖动画面调整视角，滚轮缩放，双击复位。按 Esc 关闭菜单。</p>
    </>
  )
}
