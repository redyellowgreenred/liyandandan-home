import { useEffect, useRef, useState } from 'react'
import * as T from 'three'
import { group, studio, label } from './art'
import { companion } from './companions'
import { rig, loadAvatar } from './avatar'
import type { Stage } from './model'
import { levels } from './model'
const names: Record<string, string> = {
  desk: '专注书桌',
  shelf: '知识书架',
  closet: '衣柜',
  avatar: '我的角色',
  bed: '休息',
  plant: '房间布置',
  music: '音乐盒',
  tasks: '今日计划',
  share: '好友共学',
  rug: '地毯',
  prints: '照片墙',
}
function dispose(g: T.Object3D) {
  g.removeFromParent()
  g.traverse((o) => {
    if (o instanceof T.Mesh || o instanceof T.Points || o instanceof T.Sprite) {
      o.geometry.dispose()
      for (const m of [o.material].flat()) {
        for (const t of Object.values(m))
          if (t instanceof T.Texture) t.dispose()
        m.dispose()
      }
    }
  })
}
export default function Scene(s: Stage) {
  const host = useRef<HTMLDivElement>(null),
    tip = useRef<HTMLSpanElement>(null),
    latest = useRef(s)
  latest.current = s
  const [fallback, set] = useState(false)
  useEffect(() => {
    const el = host.current!,
      tooltip = tip.current!
    let gl: T.WebGLRenderer
    try {
      if (!document.createElement('canvas').getContext('webgl2')) throw Error()
      gl = new T.WebGLRenderer({ antialias: true, alpha: true })
    } catch {
      set(true)
      return
    }
    const canvas = gl.domElement
    el.append(canvas)
    canvas.addEventListener('webglcontextlost', () => set(true))
    const world = new T.Scene(),
      cam = new T.PerspectiveCamera(44, 1, 0.025, 24),
      target = new T.Vector3(0, 1, 0),
      V = T.Vector3
    const ambient = new T.HemisphereLight(),
      key = new T.DirectionalLight(),
      fill = new T.DirectionalLight('#ffdad0', 0.7)
    world.add(ambient, key, fill, key.target)
    fill.position.set(2, 3, 3)
    key.position.set(2.4, 3.6, -3)
    key.castShadow = true
    Object.assign(key.shadow.camera, {
      left: -3,
      right: 3,
      bottom: -3,
      top: 3,
      near: 0.1,
      far: 13,
    })
    key.shadow.mapSize.set(1536, 1536)
    key.shadow.normalBias = 0.004
    key.shadow.radius = 3.5
    key.shadow.bias = -0.0003
    gl.shadowMap.type = T.PCFShadowMap
    let room = group(world),
      avatar = label(group(world), 'avatar'),
      person: ReturnType<typeof rig> | undefined,
      skin = '',
      stopped = false,
      offset = 0,
      vertical = 0,
      zoom = 1,
      last = 0,
      frame = 0,
      stage: Stage | undefined,
      env: ReturnType<typeof studio> | undefined
    const book = group(avatar, 0, 0.882, 0.36)
    for (let i of [-1, 1]) {
      const leaf = group(book, i * 0.08, 0, 0, i * 0.28)
      for (let j = 0; j < 2; j++) {
        let a = new T.Mesh(
          new T.BoxGeometry(0.16, 0.22, 0.014),
          new T.MeshStandardMaterial({ color: j ? '#f2ddbd' : '#527477' }),
        )
        a.position.z = 0.014 - j * 0.015
        leaf.add(a)
      }
    }
    book.rotation.x = -0.5
    let actor: T.Object3D | undefined
    const ray = new T.Raycaster()
    function pick(e: PointerEvent) {
      ray.setFromCamera(
        new T.Vector2(
          (e.clientX / innerWidth) * 2 - 1,
          1 - (e.clientY / innerHeight) * 2,
        ),
        cam,
      )
      for (const hit of ray.intersectObjects([room, avatar])) {
        let o: T.Object3D | null = hit.object
        if (
          o instanceof T.Sprite ||
          o instanceof T.Points ||
          (o instanceof T.Mesh && o.material.transparent)
        )
          continue
        while (o) {
          if (o.userData.pick && o.visible) return String(o.userData.pick)
          o = o.parent
        }
        if (hit.distance > 1) break
      }
      return ''
    }
    let drag: number[] | null = null
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId)
      drag = [e.clientX, e.clientY, offset, vertical]
      tooltip.hidden = true
    }
    canvas.onpointermove = (e) => {
      if (drag) {
        offset = T.MathUtils.clamp(
          drag[2] + (e.clientX - drag[0]) * 0.003,
          -1.08,
          1.08,
        )
        vertical = T.MathUtils.clamp(
          drag[3] + (e.clientY - drag[1]) * 0.002,
          -0.43,
          0.48,
        )
        return
      }
      const id = pick(e),
        text =
          names[id] ||
          levels[+id.slice(5)] ||
          latest.current.items.find((a) => id === 'entry:' + a.id)?.title
      tooltip.hidden = !text || !!latest.current.panel || latest.current.photo
      tooltip.textContent = text || ''
      tooltip.style.left = Math.min(e.clientX + 16, innerWidth - 155) + 'px'
      tooltip.style.top = Math.min(e.clientY + 18, innerHeight - 50) + 'px'
      canvas.style.cursor = text ? 'pointer' : 'grab'
    }
    canvas.onpointerleave = () => (tooltip.hidden = true)
    canvas.onpointerup = (e) => {
      if (drag && Math.hypot(e.clientX - drag[0], e.clientY - drag[1]) < 6) {
        const id = pick(e)
        if (id) latest.current.onPick(id)
      }
      drag = null
      tooltip.hidden = true
    }
    canvas.onpointercancel = () => (drag = null)
    canvas.onwheel = (e) =>
      (zoom = T.MathUtils.clamp(zoom + e.deltaY * 0.0007, 0.62, 1.25))
    canvas.ondblclick = () => {
      zoom = 1
      vertical = offset = 0
    }
    // Take a high-resolution frame only when requested. The centered crop matches the CSS guide.
    s.camera.current = async (portrait, mono) => {
      if (canvas.dataset.avatar !== skin || !person)
        throw Error('角色加载中，请稍候再拍')
      const camera = cam.clone(),
        aspect = cam.aspect
      const ratio = portrait ? 0.75 : aspect
      const w = portrait ? 1536 : Math.round(2560 * Math.min(ratio, 1))
      const h = portrait ? 2048 : Math.round(2560 / Math.max(ratio, 1))
      if (portrait) {
        const width = Math.max(w, h * aspect),
          height = Math.max(h, w / aspect)
        camera.setViewOffset(
          width,
          height,
          (width - w) / 2,
          (height - h) / 2,
          w,
          h,
        )
      }
      const photo = document.createElement('canvas')
      photo.width = w
      photo.height = h
      const ctx = photo.getContext('2d')!
      const previous = gl.getSize(new T.Vector2()),
        dpr = gl.getPixelRatio()
      try {
        gl.setDrawingBufferSize(w, h, 1)
        gl.render(world, camera)
        if (mono) ctx.filter = 'grayscale(100%)'
        ctx.drawImage(canvas, 0, 0, w, h)
      } finally {
        gl.setDrawingBufferSize(previous.x, previous.y, dpr)
        gl.render(world, cam)
      }
      return new Promise<Blob>((resolve, reject) =>
        photo.toBlob(
          (blob) => (blob ? resolve(blob) : reject(Error('保存失败，请重试'))),
          'image/png',
        ),
      )
    }
    cam.position.set(0, 1.53, 2.82)
    function draw(n: number) {
      if (stopped) return
      frame = requestAnimationFrame(draw)
      let p = latest.current
      const dt = n - last
      if (
        document.hidden ||
        dt < 1000 / (p.reduce ? 12 : [20, 30, 48][p.quality]) - 1
      )
        return
      last = n
      if (
        p.quality !== stage?.quality ||
        canvas.width !== Math.floor(innerWidth * gl.getPixelRatio()) ||
        canvas.height !== Math.floor(innerHeight * gl.getPixelRatio())
      ) {
        gl.setPixelRatio(
          Math.min(devicePixelRatio, [0.8, 1.25, 1.8][p.quality]),
        )
        gl.setSize(innerWidth, innerHeight)
        gl.shadowMap.enabled = p.quality > 0
        cam.aspect = innerWidth / innerHeight
      }
      if (p.room !== stage?.room || p.items !== stage.items) {
        dispose(room)
        room = group(world)
        env = studio(room, p)
        let t = p.room.weather
        ambient.color.set(['#e1f6ff', '#ffebe4', '#929fea', '#c2d1eb'][t])
        ambient.groundColor.set(['#e3cfbb', '#d4a2b7', '#92658c', '#a7a8bf'][t])
        ambient.intensity = [2.26, 1.48, 1.0, 1.5][t]
        key.color.set(['#fff9e9', '#ffbf76', '#789aff', '#bedafa'][t])
        key.intensity = [2.85, 3.85, 1.5, 1.1][t]
        key.position.set(t === 0 ? -1.8 : 1.7, t === 1 ? 1.96 : 3.1, -4.25)
        fill.color.set(['#fff7ed', '#ffd4bb', '#c4b8ff', '#e4ebff'][t])
        fill.intensity = [0.68, 0.6, 0.29, 0.62][t]
      }
      if (skin !== p.avatar.style) {
        skin = p.avatar.style
        const name = skin
        const model = ['Mikan', 'Mochi', 'Orbit'].includes(name)
          ? Promise.resolve(companion(name))
          : loadAvatar(name).then((v) => ({ scene: v.scene, ...rig(v) }))
        model
          .then((v) => {
            if (stopped || name !== skin) {
              dispose(v.scene)
              return
            }
            if (actor) dispose(actor)
            actor = v.scene
            avatar.add(actor)
            canvas.dataset.avatar = name
            person = v
            person.apply(latest.current.avatar)
          })
          .catch(console.error)
      }
      if (
        p.avatar !== stage?.avatar &&
        canvas.dataset.avatar === p.avatar.style
      )
        person?.apply(p.avatar)
      const wardrobe = p.panel === 'closet',
        desk = p.room.layout[0],
        near =
          p.panel === 'desk' || p.action === 'focus' || p.action === 'read',
        edit = p.panel === 'edit',
        shelf = p.panel === 'shelf'
      if (p.photo) tooltip.hidden = true
      if (stage?.panel !== p.panel) {
        offset = vertical = 0
        zoom = 1
        tooltip.hidden = true
      }
      const tiny = innerWidth < 720
      room.visible = !wardrobe
      avatar.visible = !desk.hidden || wardrobe
      let angle = -1.15 + (desk.angle * Math.PI) / 180
      avatar.position.set(
        desk.x - 0.33 * Math.sin(angle),
        0,
        desk.z - 0.33 * Math.cos(angle),
      )
      avatar.rotation.y = angle
      if (wardrobe) {
        avatar.position.set(0, 0, 0)
        avatar.rotation.y = -0.09 + offset * 2
        ambient.intensity = 2.25
      }
      if (!wardrobe && stage?.panel === 'closet')
        ambient.intensity = [2.26, 1.48, 1.0, 1.5][p.room.weather]
      book.visible = p.action === 'read' && !wardrobe
      const tm = p.reduce ? 0 : n / 1000
      env?.(tm, p.playing)
      person?.update(tm, wardrobe ? 'stand' : p.action)
      let pos = new V(0.04, 1.335, 2.02),
        look = new V(tiny ? 0.155 : 0.032, 1.07, 0),
        fov = tiny ? 49 : 38
      if (edit) {
        pos.set(0, 3.91, 3.18)
        look.set(tiny ? 0 : 1.04, 0, tiny ? 0.51 : 0)
        fov = 54
      } else if (wardrobe) {
        pos.set(0, 1, 2.73)
        look.set(
          tiny ? 0 : 0.67,
          tiny ? 0.26 : skin === 'Fumiriya' ? 0.91 : 0.82,
          0,
        )
        fov = tiny ? 65 : skin === 'Fumiriya' ? 44 : 41
      } else if (near && avatar.visible) {
        pos.set(desk.x - 0.17, 1.265, desk.z + (tiny ? 1.82 : 1.58))
        look.set(
          desk.x + (p.panel && !tiny ? 0.46 : tiny ? 0.15 : 0.032),
          1.03,
          desk.z,
        )
        fov = 42
      } else if (shelf) {
        let f = p.room.layout[1]
        pos.set(f.x + 0.55, 1.24, f.z + 2.18)
        look.set(f.x + (tiny ? 0 : 0.58), 1.1, f.z)
        fov = 48
      } else if (p.panel === 'music') {
        let f = p.room.layout[4]
        pos.set(f.x + 0.23, 1.5, f.z + 1.45)
        look.set(f.x + (tiny ? 0 : 0.43), 0.832, f.z)
      }
      if (tiny && edit) {
        pos.set(0, 4.4, 3.35)
        look.set(0, 0, 1.5)
        fov = 76
      }
      if (tiny && wardrobe) {
        pos.set(0, 1.05, 2.95)
        look.set(0, skin === 'Fumiriya' ? -0.06 : -0.18, 0)
        fov = 74
      }
      if (!wardrobe) {
        pos.x += offset * 0.6
        look.x -= offset
        look.y += vertical
      }
      const k =
        p.reduce || !stage || wardrobe !== (stage.panel === 'closet')
          ? 1
          : 1 - Math.exp(-dt * 0.008)
      cam.position.lerp(pos, k)
      target.lerp(look, k)
      cam.lookAt(target)
      cam.fov += (fov * zoom - cam.fov) * k
      cam.updateProjectionMatrix()
      gl.render(world, cam)
      stage = p
    }
    frame = requestAnimationFrame(draw)
    return () => {
      s.camera.current = null
      stopped = true
      cancelAnimationFrame(frame)
      dispose(world)
      key.shadow.dispose()
      gl.dispose()
      canvas.remove()
    }
  }, [])
  return (
    <div ref={host} className="scene">
      <span ref={tip} className="tooltip" hidden />
      {fallback && (
        <div className="fallback">二维模式 · 通过菜单使用学习工具</div>
      )}
    </div>
  )
}
