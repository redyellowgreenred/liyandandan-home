import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Stage } from './model'
export const group = (p: T.Object3D, x = 0, y = 0, z = 0, angle = 0) => {
  const g = new T.Group()
  p.add(g)
  g.position.set(x, y, z)
  g.rotation.y = angle
  return g
}
export function label(p: T.Object3D, id: string) {
  p.userData.pick = id
  return p
}
export function paint(
  w: number,
  h: number,
  fn: (c: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  fn(canvas.getContext('2d')!)
  const t = new T.CanvasTexture(canvas)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
type Color = string | T.Material
export function studio(root: T.Group, s: Stage) {
  let seed = 559
  function rand() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const materials = new Map<string, T.Material>(),
    cache = new Map<string, T.BufferGeometry>()
  const wood = paint(512, 512, (c) => {
    c.fillStyle = 'white'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 1800; i++) {
      let y = rand() * 512,
        x = rand() * 620 - 210
      c.strokeStyle = 'rgba(83,36,23,' + rand() * 0.13 + ')'
      c.lineWidth = rand() * 3
      c.beginPath()
      c.moveTo(x, y)
      c.bezierCurveTo(x + 100, y - 9, x + 190, y + 7, x + 320, y)
      c.stroke()
    }
  })
  const fabric = paint(256, 256, (c) => {
    c.fillStyle = '#fffaf3'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 256; i += 4) {
      c.fillStyle = '#532e2417'
      c.fillRect(i, 0, 2, 256)
      c.fillRect(0, i, 256, 1)
    }
  })
  fabric.wrapS = fabric.wrapT = T.RepeatWrapping
  fabric.repeat.set(6, 6)
  const mat = (v: Color) => {
    if (typeof v !== 'string') return v
    if (!materials.has(v))
      materials.set(
        v,
        v[0] === '!'
          ? new T.MeshBasicMaterial({ color: v.slice(1) })
          : new T.MeshStandardMaterial({
              color: v.slice(-7),
              map: v[0] === 'w' ? wood : v[0] === 'f' ? fabric : null,
              roughness: 0.84,
            }),
      )
    return materials.get(v)!
  }
  function mesh(
    p: T.Object3D,
    geo: T.BufferGeometry,
    col: Color,
    x: number,
    y: number,
    z: number,
  ) {
    let o = new T.Mesh(geo, mat(col))
    o.position.set(x, y, z)
    o.castShadow = o.receiveShadow = true
    p.add(o)
    return o
  }
  function cached(key: string, build: () => T.BufferGeometry) {
    if (!cache.has(key)) cache.set(key, build())
    return cache.get(key)!
  }
  function box(
    p: T.Object3D,
    c: Color,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0,
  ) {
    let a = mesh(
      p,
      r
        ? cached(
            [w, h, d, r].join(),
            () => new RoundedBoxGeometry(w, h, d, 2, r),
          )
        : cached('cube', () => new T.BoxGeometry()),
      c,
      x,
      y,
      z,
    )
    if (!r) a.scale.set(w, h, d)
    return a
  }
  function ball(
    p: T.Object3D,
    c: Color,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    d = w,
  ) {
    let a = mesh(
      p,
      cached('b', () => new T.SphereGeometry(1, 16, 12)),
      c,
      x,
      y,
      z,
    )
    a.scale.set(w, h, d)
    return a
  }
  function tube(
    p: T.Object3D,
    c: Color,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    b = 1,
  ) {
    const m = mesh(
      p,
      cached('t' + b, () => new T.CylinderGeometry(1, b, 1, 28)),
      c,
      x,
      y,
      z,
    )
    m.scale.set(r, h, r)
    return m
  }
  function wire(p: T.Object3D, c: Color, pts: number[][], r: number) {
    return mesh(
      p,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(pts.map(([x, y, z]) => new T.Vector3(x, y, z))),
        Math.max(12, pts.length * 3),
        r,
        6,
      ),
      c,
      0,
      0,
      0,
    )
  }
  function pic(
    p: T.Object3D,
    map: T.Texture,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    lit = false,
  ) {
    return mesh(
      p,
      cached('panel', () => new T.PlaneGeometry(w / w, 1)),
      lit
        ? new T.MeshBasicMaterial({ map })
        : new T.MeshStandardMaterial({ map }),
      x,
      y,
      z,
    )
  }
  function print(
    p: T.Object3D,
    map: T.Texture,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    lit = false,
  ) {
    let a = pic(p, map, x, y, z, w, h, lit)
    a.scale.set(w, h, 1)
    a.castShadow = false
    return a
  }
  const halo = paint(128, 128, (c) => {
    let g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#fff')
    g.addColorStop(0.23, '#ffffff70')
    g.addColorStop(1, '#ffffff00')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  const glowMat = new T.SpriteMaterial({
    map: halo,
    blending: T.AdditiveBlending,
    color: '#ffb353',
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  })
  function glow(p: T.Object3D, x: number, y: number, z: number, k: number) {
    let a = new T.Sprite(glowMat)
    a.position.set(x, y, z)
    a.scale.setScalar(k)
    p.add(a)
  }
  const aoMat = new T.MeshBasicMaterial({
    map: halo,
    color: '#39162a',
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
  })
  function ao(
    p: T.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
  ) {
    let o = mesh(
      p,
      cached('panel', () => new T.PlaneGeometry()),
      aoMat,
      x,
      y,
      z,
    )
    o.scale.set(w, d, 1)
    o.rotation.x = -Math.PI / 2
    o.castShadow = false
  }
  const { room } = s,
    night = room.weather === 2,
    rain = room.weather === 3
  const dark = '#2a2130',
    cream = '#ffedcd',
    gold = '#e4a04b',
    trim = 'w#704439',
    oak = 'w#965740'
  const palette = [
    '#b34737',
    '#3d6172',
    '#edbe72',
    '#648987',
    '#eed4aa',
    '#475372',
    '#9f5345',
    '#f6e6c9',
  ]
  const sky = new T.TextureLoader().load('./bay.webp')
  sky.colorSpace = T.SRGBColorSpace
  let view = print(root, sky, 0, 1.36, -2.13, 4.6, 2.75, true)
  // One bay panorama. Grade sky, clouds and water separately in linear light.
  const windowMaterial = view.material as T.MeshBasicMaterial
  if (rain) windowMaterial.color.set('#8a9dc1')
  if (night || room.weather === 0) {
    windowMaterial.customProgramCacheKey = () => (night ? 'moon' : 'noon')
    windowMaterial.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
        #include <map_fragment>
        vec3 bay = diffuseColor.rgb;
        float l=dot(bay,vec3(.32,.52,.16));
        float high=smoothstep(.43,.59,vMapUv.y);
        float sun=distance((vMapUv-vec2(.713,.602))*vec2(1.75,1.),vec2(0.));
        ${
          night
            ? `
          vec3 water=vec3(.006,.011,.045)+vec3(.063,.124,.32)*l*l;
          float moon=smoothstep(.96,1.,l);
          vec3 air=mix(vec3(.036,.064,.21),vec3(.002,.007,.049),smoothstep(.47,.81,vMapUv.y));
          diffuseColor.rgb=mix(water,air+vec3(.062,.104,.28)*pow(l,2.),high);
          diffuseColor.rgb+=vec3(.55,.83,1.)*(moon*.75+exp(-sun*27.)*.36);
          diffuseColor.rgb+=vec3(1.,.52,.21)*smoothstep(.53,.8,l)*(1.-high)*(1.-smoothstep(.52,.61,vMapUv.x));
        `
            : `
          vec3 sea=mix(vec3(.012,.076,.13),vec3(.4,.88,1.),l);
          vec3 clouds=mix(vec3(.035,.35,.84),vec3(.99,1.,1.),smoothstep(.10,.71,l));
          diffuseColor.rgb=mix(mix(sea,bay.bgr,.29),clouds,high)*smoothstep(.0,.095,l);
        `
        }
      `,
      )
    }
  }
  if (night) {
    for (let i = 0; i < 130; i++) {
      const y = rand() * 0.48 + 0.77,
        x = rand() * 3.1 - 1.55
      if (x < 0.38 || rand() > 0.67)
        ball(root, '!#ffdda1', x, y, -2.115, 0.002 + rand() * 0.006)
    }
    for (let i = 0; i < 68; i++)
      ball(
        root,
        '!#e6f5ff',
        rand() * 3.1 - 1.55,
        1.68 + rand() * 0.72,
        -2.11,
        0.001 + rand() * 0.0036,
      )
  }
  const wall = room.wall
  for (let i = -1; i <= 1; i += 2) {
    box(root, wall, i * 2.55, 1.5, -1.93, 1.9, 3, 0.16)
    box(root, wall, i * 3.29, 1.5, 0.75, 0.15, 3, 5.4)
    box(root, trim, i * 3.18, 0.075, 0.75, 0.055, 0.15, 5.4)
  }
  for (let i = 0; i < 28; i++)
    box(
      root,
      'w' + room.floor,
      0,
      -0.025,
      -1.86 + i * 0.202,
      6.55,
      0.048,
      0.2,
      0.002,
    )
  box(root, wall, 0, 0.29, -1.93, 3.2, 0.58, 0.16)
  box(root, wall, 0, 2.74, -1.93, 3.2, 0.52, 0.16)
  box(root, trim, 0, 0.07, -1.82, 6.5, 0.14, 0.055)
  for (let x of [-1.6, -0.62, 0.78, 1.6]) {
    box(root, trim, x, 1.54, -1.84, 0.052, 1.96, 0.085)
    box(root, oak, x + 0.021, 1.54, -1.79, 0.012, 1.96, 0.014)
  }
  for (let y of [0.58, 2.12, 2.47])
    box(root, trim, 0, y, -1.84, 3.3, 0.055, 0.084)
  box(root, oak, 0, 0.585, -1.79, 3.41, 0.075, 0.24, 0.012)
  tube(root, trim, 0, 2.56, -1.66, 0.025, 3.95).rotation.z = 1.571
  for (let side of [-1, 1]) {
    const geo = new T.PlaneGeometry(1, 1, 64, 32),
      at = geo.attributes.position
    for (let i = 0; i < at.count; i++) {
      let u = at.getX(i) + 0.5,
        v = at.getY(i) + 0.5
      at.setXYZ(
        i,
        side *
          (1.85 - u * (0.56 + v * 0.14 - 0.37 * Math.sin(v * 3.8)) - 0.04 * v),
        0.23 + 2.32 * v + 0.036 * Math.sin(u * 20) * (1 - v),
        -1.61 + 0.054 * Math.cos(u * 32) + 0.14 * Math.sin(v * 6),
      )
    }
    geo.computeVertexNormals()
    const cloth = mat('f' + room.curtain)
    cloth.side = T.DoubleSide
    mesh(root, geo, cloth, 0, 0, 0)
    box(root, gold, side * 1.72, 1.13, -1.46, 0.285, 0.075, 0.12, 0.035)
  }
  function lights(
    a: number,
    b: number,
    y: number,
    sag: number,
    z: number,
    count: number,
  ) {
    const pts = []
    for (let i = 0; i <= count; i++) {
      let t = i / count,
        x = a + t * (b - a),
        h = y - sag * 4 * t * (1 - t)
      pts.push([x, h, z])
      if (i % 2) {
        tube(root, dark, x, h - 0.02, z, 0.012, 0.055)
        ball(root, '!#fff8bf', x, h - 0.058, z, 0.024, 0.032, 0.024)
        glow(root, x, h - 0.064, z, night ? 0.39 : 0.235)
      }
    }
    wire(root, dark, pts, 0.005)
  }
  lights(-2.72, -0.6, 2.41, 0.54, -1.33, 18)
  lights(-0.6, 1.89, 2.41, 0.566, -1.33, 20)
  lights(1.89, 3.23, 2.41, 0.55, -1.33, 12)
  const leafShape = new T.PlaneGeometry(1, 1, 8, 12)
  const blades = leafShape.attributes.position
  for (let i = 0; i < blades.count; i++) {
    const u = blades.getX(i) * 2,
      t = blades.getY(i) + 0.5
    const curve = Math.sin(Math.PI * t)
    blades.setXYZ(
      i,
      0.054 * u * curve,
      0.029 * curve - 0.014 * Math.abs(u) * curve,
      0.205 * t - 0.05,
    )
  }
  leafShape.computeVertexNormals()
  function plant(
    p: T.Object3D,
    x: number,
    y: number,
    z: number,
    k: number,
    color = cream,
  ) {
    const a = group(p, x, y, z)
    a.scale.setScalar(k)
    tube(a, color, 0, 0.097, 0, 0.122, 0.192, 0.69)
    tube(a, color, 0, 0.18, 0, 0.132, 0.043)
    tube(a, trim, 0, 0.205, 0, 0.115, 0.008)
    for (let i = 0; i < 19; i++) {
      let t = rand() * 6.28,
        r = rand() * 0.2 + 0.04,
        h = 0.52 - r * 1.25 + rand() * 0.11,
        X = Math.sin(t) * r,
        Z = Math.cos(t) * r
      wire(
        a,
        '#547044',
        [
          [0, 0.2, 0],
          [X * 0.48, h - 0.03, Z * 0.48],
          [X, h, Z],
        ],
        0.003,
      )
      const leaf = group(a, X, h, Z, t)
      let col = ['#658445', '#2f664a', '#a1ac50', '#42805c'][i % 4]
      leaf.rotation.x = r * 4 - 0.72
      const green = mat(col)
      green.side = T.DoubleSide
      mesh(leaf, leafShape, green, 0, 0, 0)
      wire(
        leaf,
        '#a3b573',
        [
          [0, 0.001, -0.05],
          [0, 0.03, 0.052],
          [0, 0.01, 0.135],
        ],
        0.0014,
      )
    }
  }
  function vine(p: T.Object3D, x: number, y: number, z: number, k: number) {
    let pts = []
    for (let i = 0; i < k; i++) {
      let xx = x + Math.sin(i * 0.56) * 0.041,
        yy = y - i * 0.056
      pts.push([xx, yy, z])
      let sign = i % 2 ? 1 : -1
      let b = ball(
        p,
        ['#56834c', '#8b9e51', '#376549'][i % 3],
        xx + 0.029 * sign,
        yy - 0.023,
        z + 0.01,
        0.033,
        0.058,
        0.012,
      )
      b.rotation.set(0.21, rand() * 0.7, 0.76 * sign)
    }
    wire(p, '#455134', pts, 0.005)
  }
  vine(root, 1.207, 2.27, -1.44, 15)
  vine(root, -1.217, 2.26, -1.44, 10)
  const door = label(group(root, -3.19, 0, 0.45, Math.PI / 2), 'share')
  box(door, trim, 0, 1.09, 0, 1, 2.18, 0.07)
  box(door, oak, 0, 1.053, 0.04, 0.888, 2.11, 0.05)
  box(door, gold, 0.34, 0.99, 0.1, 0.15, 0.04, 0.082, 0.01)
  const calendar = label(group(root, 2.14, 1.46, -1.79), 'tasks')
  const now = new Date(),
    cal = paint(300, 365, (c) => {
      c.fillStyle = '#fff7e7'
      c.fillRect(0, 0, 300, 365)
      c.fillStyle = '#cd3524'
      c.fillRect(0, 0, 300, 74)
      c.fillStyle = 'white'
      c.textAlign = 'center'
      c.font = 'bold 42px sans-serif'
      c.fillText(
        now.toLocaleString('en', { month: 'long' }).toUpperCase(),
        150,
        55,
      )
      c.fillStyle = '#312231'
      c.font = 'bold 175px sans-serif'
      c.fillText('' + now.getDate(), 150, 265)
      c.font = 'bold 25px sans-serif'
      c.fillText(
        now.toLocaleString('en', { weekday: 'long' }).toUpperCase(),
        150,
        323,
      )
    })
  print(calendar, cal, 0, 0, 0, 0.41, 0.5)
  const disc: T.Group = group(root)
  for (const f of room.layout) {
    if (f.hidden) continue
    const p = label(group(root, f.x, 0, f.z, (f.angle * Math.PI) / 180), f.id),
      wc = 'w' + f.material,
      fc = 'f' + f.material,
      alt = f.model.endsWith('-alt')
    if (f.id !== 'prints' && f.id !== 'rug')
      ao(p, 0, 0.011, 0, f.w * 1.68, f.d * 1.8)
    if (f.id === 'prints') {
      for (let i = 0; i < 5; i++) {
        let a = group(p, (i - 2) * 0.24, 2.28 + 0.06 * Math.sin(i * 4), 0.015)
        a.rotation.z = i * 0.085 - 0.18
        box(a, f.material, 0, 0, 0, 0.21, 0.252, 0.012)
        print(a, sky, 0, 0.02, 0.009, 0.18, 0.16)
        box(a, gold, 0, 0.117, 0.014, 0.06, 0.034, 0.006)
      }
    }
    if (f.id === 'rug') {
      if (alt)
        for (let i = -4; i <= 4; i++)
          box(p, cream, i * 0.268, 0.008, 0, 0.062, 0.002, 1.78)
      box(p, fc, 0, 0.003, 0, 2.75, 0.008, 2)
      for (let i of [-1, 1]) {
        for (let k of [0, 0.018, 0.059]) {
          box(p, cream, i * (1.29 - k), 0.0075, 0, 0.01, 0.001, 1.89)
          box(p, cream, 0, 0.0075, i * (0.945 - k), 2.58, 0.001, 0.01)
        }
        for (let j = 0; j < 56; j++)
          box(p, cream, i * 1.401, 0.004, j * 0.035 - 0.97, 0.069, 0.006, 0.009)
      }
    }
    if (f.id === 'plant') {
      if (alt) {
        tube(p, f.material, 0, 0.205, 0, 0.235, 0.41, 0.87)
        for (let i = 0; i < 6; i++)
          plant(
            p,
            0.126 * Math.sin(i * 1.047),
            0.41,
            0.126 * Math.cos(i * 1.047),
            0.49,
            trim,
          )
      } else plant(p, 0, 0, 0, 1.54, f.material)
    }
    if (f.id === 'closet') {
      box(p, wc, 0, 1, 0, 1.17, 2, 0.54, 0.019)
      for (let i of [-1, 1]) {
        box(p, wc, i * 0.286, 1, 0.28, 0.561, 1.96, 0.032, 0.01)
        box(p, gold, i * 0.064, 1, 0.32, 0.019, 0.23, 0.04, 0.009)
        for (let j of [-1, 1])
          box(p, trim, 0.286 * i + j * 0.216, 1, 0.3, 0.008, 1.77, 0.006)
      }
      if (alt)
        for (let i = 0; i < 19; i++)
          box(p, trim, 0.13 + i * 0.018, 1.01, 0.303, 0.006, 1.72, 0.013)
      box(p, trim, 0, 2, 0, 1.22, 0.066, 0.6, 0.012)
      plant(p, -0.33, 2.035, 0.024, 0.84)
      vine(p, -0.47, 2.06, 0.33, 12)
      calendar.position.set(-0.29, 1.5, 0.31)
      p.add(calendar)
    }
    if (f.id === 'bed') {
      box(p, trim, 0, 0.19, 0, 1.98, 0.29, 0.77, 0.044)
      box(p, fc, 0, 0.38, 0.02, 2.05, 0.226, 0.84, 0.087)
      box(p, fc, 0, 0.665, -0.31, 2, 0.68, 0.19, 0.087).rotation.x = -0.14
      for (let i of [-1, 1]) {
        box(p, fc, i * 0.94, 0.58, 0, 0.17, 0.41, 0.835, 0.068)
        const pillow = box(
          p,
          i === 1 ? 'f#d48462' : 'f#f0ceaf',
          i * 0.675,
          0.679,
          -0.04,
          0.389,
          0.392,
          0.172,
          0.086,
        )
        pillow.rotation.set(-0.28, 0.31 * i, 0.18 * i)
        // Plump center, pinched corners and a woven contrasting edge.
        const g = (pillow.geometry = pillow.geometry.clone())
        const xy = g.attributes.position
        for (let j = 0; j < xy.count; j++) {
          const x = xy.getX(j),
            y = xy.getY(j),
            z = xy.getZ(j)
          xy.setXYZ(
            j,
            x * (0.91 + 4 * y * y),
            y * (0.91 + 4 * x * x),
            z * (1.19 - 3 * (x * x + y * y)),
          )
        }
        const seam = group(
          p,
          pillow.position.x,
          pillow.position.y,
          pillow.position.z,
        )
        seam.rotation.copy(pillow.rotation)
        for (let k of [-1, 1])
          wire(
            seam,
            'f#f5d5a0',
            [
              [k * 0.105, -0.169, 0.079],
              [k * 0.109, 0, 0.102],
              [k * 0.105, 0.169, 0.079],
            ],
            0.005,
          )
        ao(p, 0.65 * i, 0.497, 0, 0.68, 0.54)
      }
      if (alt) {
        for (let x = -0.81; x < 0.89; x += 0.18)
          for (let y of [0.64, 0.84]) ball(p, gold, x, y, -0.187, 0.015)
        box(p, fc, 0, 0.985, -0.27, 2, 0.26, 0.238, 0.1)
      }
      box(p, 'f#de8b59', 0.28, 0.49, 0.092, 0.43, 0.027, 0.74, 0.013)
      box(p, 'f#de8b59', 0.28, 0.333, 0.446, 0.43, 0.327, 0.03, 0.013)
      for (let i = 0; i < 17; i++)
        tube(
          p,
          'f#ffdcab',
          0.082 + i * 0.025,
          0.15,
          0.451,
          0.005,
          0.072,
        ).rotation.z = Math.sin(i) * 0.12
      for (const y of [0.21, 0.229, 0.26])
        box(p, 'f#ffd49f', 0.28, y, 0.462, 0.43, 0.009, 0.003)
      for (let k = -3; k <= 3; k++)
        ball(p, 'f#394862', k * 0.224, 0.809, -0.197, 0.016, 0.016, 0.008)
    }
    if (f.id === 'shelf') {
      box(p, trim, 0, 0.98, -0.203, 1.23, 1.96, 0.037)
      for (let i of [-1, 1])
        box(p, wc, i * 0.59, 0.98, 0, 0.056, 1.96, 0.437, 0.01)
      if (alt) {
        for (let i of [-1, 1]) {
          box(p, trim, i * 0.59, 1, 0.23, 0.043, 1.97, 0.045)
          box(p, gold, i * 0.59, 1.97, 0.23, 0.048, 0.061, 0.049)
        }
      }
      for (let j = 0; j <= 4; j++)
        box(
          p,
          alt ? trim : wc,
          0,
          0.324 + j * 0.406,
          0,
          1.224,
          0.05,
          0.45,
          0.009,
        )
      for (let j of [-1, 1]) {
        box(p, wc, 0.29 * j, 0.168, 0.013, 0.568, 0.282, 0.416, 0.01)
        box(p, gold, 0.29 * j, 0.2, 0.23, 0.13, 0.02, 0.03, 0.009)
      }
      for (let row = 0; row < 4; row++) {
        const slot = label(
          group(p, 0, 0.349 + (3 - row) * 0.406, 0),
          'shelf' + row,
        )
        const data = s.items.filter((a) => a.kind === row && !a.archived)
        let x = -0.54
        for (let j = 0; j < 17; j++) {
          const item = data[j],
            w = item ? 0.071 : 0.031 + rand() * 0.031,
            h = item ? 0.344 : 0.202 + rand() * 0.132
          if (x + w > 0.54) break
          const b = group(slot, x + w / 2, 0, rand() * 0.04)
          if (item) label(b, 'entry:' + item.id)
          const col =
            item?.color || palette[Math.floor(rand() * palette.length)]
          box(b, col, 0, h / 2, 0, w, h, 0.298, 0.004)
          box(b, cream, 0, h - 0.004, 0, w * 0.79, 0.008, 0.277)
          for (let k of [0.027, 0.042, h - 0.024])
            box(b, rand() > 0.32 ? cream : gold, 0, k, 0.15, w, 0.006, 0.003)
          if (item) {
            let spine = paint(96, 420, (c) => {
              c.fillStyle = col
              c.fillRect(0, 0, 96, 420)
              c.fillStyle = 'white'
              c.textAlign = 'center'
              c.font = 'bold 50px sans-serif'
              ;[...item.title]
                .slice(0, 7)
                .forEach((a, i) => c.fillText(a, 48, 54 + i * 54))
            })
            print(b, spine, 0, 0.18, 0.154, w, 0.25)
            b.position.z = 0.071
          } else
            box(
              b,
              rand() > 0.5 ? cream : trim,
              0,
              h * 0.68,
              0.151,
              w * 0.6,
              0.052,
              0.004,
            )
          x += w + 0.005
          if (j === 4 + row && data.length < 5) x += 0.064
        }
        if (x < 0.38) {
          for (let j = 0; j < 3; j++)
            box(
              slot,
              palette[row + j],
              0.45,
              0.024 + 0.048 * j,
              0.04,
              0.217,
              0.045,
              0.28,
            ).rotation.y = 0.12 * j
        }
      }
      plant(p, 0.29, 1.98, 0, 1.05)
      vine(p, 0.496, 2.02, 0.26, 13)
      vine(p, 0.387, 1.98, 0.255, 7)
    }
    if (f.id === 'music') {
      box(p, wc, 0, 0.36, 0, 0.74, 0.72, 0.55, 0.025)
      box(p, trim, 0, 0.39, 0.272, 0.658, 0.476, 0.035)
      if (alt)
        for (let i of [-1, 1]) {
          tube(p, dark, 0.17 * i, 0.381, 0.306, 0.132, 0.022).rotation.x =
            Math.PI / 2
          tube(p, gold, 0.17 * i, 0.381, 0.324, 0.047, 0.021).rotation.x =
            Math.PI / 2
        }
      else
        for (let i = -7; i <= 7; i++)
          box(p, wc, i * 0.042, 0.388, 0.298, 0.016, 0.466, 0.017, 0.004)
      box(p, dark, 0, 0.752, 0, 0.678, 0.087, 0.492, 0.015)
      p.add(disc)
      disc.position.y = 0.81
      disc.position.x = -0.054
      tube(disc, dark, 0, 0, 0, 0.215, 0.024)
      tube(disc, '#cf372f', 0, 0.014, 0, 0.087, 0.006)
      tube(disc, cream, 0.045, 0.019, 0, 0.018, 0.003)
      for (let i = 0; i < 7; i++)
        tube(
          disc,
          i % 2 ? '#383044' : dark,
          0,
          0.012 + i * 0.0002,
          0,
          0.203 - 0.014 * i,
          0.001,
        )
      wire(
        p,
        gold,
        [
          [0.25, 0.8, -0.16],
          [0.25, 0.85, -0.16],
          [0.19, 0.855, 0.075],
          [0.08, 0.838, 0.12],
        ],
        0.012,
      )
      box(p, cream, 0.079, 0.837, 0.122, 0.062, 0.025, 0.032)
      for (let j of [-1, 1])
        tube(p, gold, j * 0.265, 0.755, 0.251, 0.017, 0.027).rotation.x = 1.57
    }

    if (f.id === 'desk') {
      const a = group(p, 0, 0, 0, -1.15)
      const table = group(a, 0, 0, 0.403)
      box(table, wc, 0, 0.717, 0, 1.62, 0.066, 0.79, alt ? 0.033 : 0.018)
      if (alt) {
        for (let i of [-1, 1])
          box(table, dark, i * 0.734, 0.066, 0, 0.071, 0.07, 0.685, 0.012)
        box(table, trim, 0, 0.63, 0.33, 1.46, 0.13, 0.034)
      }
      box(table, trim, 0, 0.665, 0, 1.53, 0.043, 0.735, 0.009)
      for (let i of [-1, 1])
        for (let j of [-1, 1])
          box(
            table,
            alt ? dark : trim,
            i * 0.734,
            0.331,
            j * 0.302,
            0.063,
            0.656,
            0.065,
            0.011,
          )
      box(table, wc, -0.61, 0.344, 0, 0.364, 0.62, 0.679, 0.024)
      for (let i = 0; i < 3; i++) {
        box(
          table,
          wc,
          -0.61,
          0.157 + i * 0.19,
          -0.346,
          0.342,
          0.179,
          0.027,
          0.012,
        )
        box(table, gold, -0.61, 0.19 + i * 0.19, -0.372, 0.14, 0.013, 0.04)
      }
      // desk chair
      const chair = group(a, 0, 0, -0.329)
      for (let i of [-1, 1])
        for (let j of [-1, 1])
          tube(chair, trim, 0.179 * i, 0.198, 0.161 * j, 0.023, 0.389, 0.86)
      box(
        chair,
        alt ? 'f#ce7538' : 'f#35545b',
        0,
        0.423,
        0,
        0.463,
        0.116,
        0.452,
        0.056,
      )
      for (let i of [-1, 1])
        box(
          chair,
          trim,
          i * 0.185,
          0.655,
          -0.207,
          0.035,
          0.478,
          0.04,
          0.01,
        ).rotation.x = -0.12
      box(
        chair,
        alt ? 'f#ce7538' : 'f#38525a',
        0,
        0.873,
        -0.244,
        0.477,
        0.347,
        0.091,
        0.045,
      ).rotation.x = -0.13
      // laptop
      const pc = group(table, -0.012, 0.756, -0.188, -0.05)
      ao(pc, 0, -0.005, 0, 0.7, 0.52)
      box(pc, '#bab1af', 0, 0.003, 0, 0.48, 0.018, 0.317, 0.008)
      box(pc, '#918c92', 0, 0.012, -0.099, 0.131, 0.002, 0.072)
      for (let i = 0; i < 13; i++)
        for (let j = 0; j < 5; j++)
          box(
            pc,
            dark,
            (i - 6) * 0.034,
            0.014,
            j * 0.031 - 0.018,
            0.031,
            0.006,
            0.028,
          )
      const lid = group(pc, 0, 0, 0.15, Math.PI)
      lid.rotation.x = -0.22
      box(lid, dark, 0, 0.159, 0, 0.48, 0.318, 0.021, 0.01)
      print(lid, sky, 0, 0.161, 0.012, 0.455, 0.282, true)
      ball(lid, cream, 0, 0.154, -0.012, 0.033, 0.033, 0.002)
      // task lamp
      const lamp = group(table, -0.543, 0.75, 0.014)
      tube(lamp, room.lamp, 0, 0.02, 0, 0.138, 0.04, 0.945)
      wire(
        lamp,
        gold,
        [
          [0, 0, 0],
          [-0.089, 0.375, 0.035],
          [-0.064, 0.455, 0.042],
          [0.198, 0.595, 0.021],
        ],
        0.013,
      )
      ball(lamp, room.lamp, -0.08, 0.412, 0.037, 0.033)
      const shade = group(lamp, 0.22, 0.581, 0)
      shade.rotation.z = 0.43
      tube(shade, room.lamp, 0, 0, 0, 0.06, 0.143, 2.34)
      tube(shade, gold, 0, -0.072, 0, 0.141, 0.014)
      tube(shade, '!#ffefbc', 0, -0.08, 0, 0.133, 0.003)
      ball(shade, '!#ffffce', 0, -0.081, 0, 0.058)
      glow(shade, 0, -0.113, 0, 0.49)
      const light = new T.PointLight(
        night ? '#ffc584' : '#ffe2b6',
        [0.24, 0.63, 1.04, 0.67][room.weather],
        1.55,
      )
      shade.add(light)
      light.position.y = -0.145
      const screenLight = new T.PointLight(
        '#d0eeff',
        night ? 0.134 : 0.053,
        0.95,
      )
      pc.add(screenLight)
      screenLight.position.set(0, 0.16, 0.062)
      glow(shade, 0, -0.13, 0, night ? 0.7 : 0.24)
      ao(table, -0.543, 0.751, 0.014, 0.56, 0.53)
      ao(table, -0.69, 0.751, 0.221, 0.36, 0.39)
      plant(table, -0.69, 0.75, 0.221, 0.74)
      // cup, stationery, notebook
      const mug = group(table, 0.358, 0.75, 0.161)
      tube(mug, cream, 0, 0.074, 0, 0.075, 0.147, 0.836)
      tube(mug, '#7b4327', 0, 0.149, 0, 0.067, 0.003)
      for (let i = 0; i < 5; i++) {
        const k = 1 - i * 0.15
        for (let side of [-1, 1])
          ball(
            mug,
            '#ffe0ab',
            side * k * 0.013,
            0.151,
            i * 0.014 - 0.029,
            k * 0.019,
            0.001,
            0.008,
          ).rotation.y = side * 0.32
      }
      wire(
        mug,
        cream,
        [
          [0.058, 0.11, 0],
          [0.129, 0.127, 0],
          [0.13, 0.048, 0],
          [0.055, 0.027, 0],
        ],
        0.011,
      )
      ao(mug, 0, 0.001, 0, 0.29, 0.246)
      for (const h of [0.037, 0.048, 0.14])
        tube(mug, '#638e94', 0, h, 0, 0.064 + h * 0.08, 0.005)
      ao(table, 0.5, 0.751, -0.18, 0.77, 0.56)
      ao(table, 0.65, 0.751, 0.18, 0.55, 0.52)
      const note = label(group(table, 0.482, 0.757, -0.18, -0.14), 'shelf2')
      box(note, '#513335', 0, 0, 0, 0.407, 0.01, 0.269)
      for (let i of [-1, 1]) {
        box(note, cream, 0.101 * i, 0.012, 0, 0.196, 0.019, 0.262, 0.005)
        for (let j = 0; j < 13; j++)
          box(
            note,
            '#b1a796',
            0.099 * i,
            0.022,
            j * 0.016 - 0.101,
            0.16,
            0.0004,
            0.001,
          )
      }
      const ink = paint(512, 384, (c) => {
        c.strokeStyle = '#594549'
        c.lineWidth = 2.4
        for (let j = 0; j < 9; j++) {
          c.beginPath()
          for (let x = 0; x < 355 - 75 * Math.cos(j * 7); x += 3)
            c.lineTo(
              36 + x,
              46 +
                j * 34 +
                5 * Math.sin(x * 0.32 + j) +
                3 * Math.cos(x * 0.65) +
                Math.sin(j * 6 + x * 0.02) * 3,
            )
          c.stroke()
        }
        c.fillStyle = '#efb35488'
        c.fillRect(33, 64, 256, 26)
        c.fillRect(37, 197, 146, 26)
      })
      const scribble = print(note, ink, -0.1, 0.023, 0, 0.18, 0.22)
      scribble.rotation.set(-Math.PI / 2, 0, Math.PI)
      scribble.material.transparent = true
      tube(note, '#bc4224', 0.132, 0.029, 0.01, 0.006, 0.21).rotation.x = 1.33
      for (let i = 0; i < 3; i++) {
        let pad = group(table, 0.676, 0.773 + 0.044 * i, 0.181, i * 0.07)
        box(pad, palette[i + 1], 0, 0, 0, 0.207, 0.043, 0.305, 0.004)
        box(pad, cream, 0.004, 0, 0, 0.207, 0.031, 0.297)
      }
      const holder = group(table, -0.45, 0.75, -0.224)
      tube(holder, '#556d72', 0, 0.065, 0, 0.055, 0.13)
      for (let j = 0; j < 6; j++)
        tube(
          holder,
          palette[j],
          0.012 * j - 0.034,
          0.147,
          0,
          0.006,
          0.2 + rand() * 0.045,
        ).rotation.z = 0.15 - j * 0.06
    }
  }
  // Batch static opaque geometry by pick target and material.
  root.updateMatrixWorld(true)
  const batches = new Map<T.Object3D, Map<T.Material, T.Mesh[]>>()
  root.traverse((o) => {
    if (
      !(o instanceof T.Mesh) ||
      o.material.transparent ||
      o.material.map === sky ||
      o.parent === disc
    )
      return
    let a: T.Object3D = o
    while (a.parent && a !== root && !a.userData.pick) a = a.parent
    if (!batches.has(a)) batches.set(a, new Map())
    const m = batches.get(a)!
    if (!m.has(o.material)) m.set(o.material, [])
    m.get(o.material)!.push(o)
  })
  for (const [owner, m] of batches)
    for (const [col, meshes] of m) {
      if (meshes.length < 2) continue
      let inv = owner.matrixWorld.clone().invert()
      const parts = meshes.map((o) => {
        let g = o.geometry.index
          ? o.geometry.toNonIndexed()
          : o.geometry.clone()
        g.applyMatrix4(inv.clone().multiply(o.matrixWorld))
        o.removeFromParent()
        return g
      })
      mesh(owner, mergeGeometries(parts), col, 0, 0, 0)
      parts.forEach((g) => g.dispose())
    }
  const dust = new T.BufferGeometry(),
    points: number[] = []
  for (let i = 0; i < (rain ? 580 : 116); i++)
    points.push(
      rand() * 3.1 - 1.55,
      rain ? 0.61 + rand() * 1.82 : rand() * 2.45,
      rain ? -1.94 : rand() * 2.8 - 1.64,
    )
  dust.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  const particles = new T.Points(
    dust,
    new T.PointsMaterial({
      map: halo,
      color: rain ? '#c3e8ff' : '#fff5bd',
      transparent: true,
      opacity: rain ? 0.92 : 0.78,
      size: rain ? 0.024 : 0.014,
      depthWrite: false,
    }),
  )
  root.add(particles)
  return (time: number, play: boolean) => {
    if (play) disc.rotation.y = time * 1.22
    const attr = dust.attributes.position
    for (let i = 0; i < attr.count; i++)
      attr.setY(
        i,
        rain
          ? 0.61 + ((points[i * 3 + 1] + (100000 - time * 2.4)) % 1.82)
          : points[i * 3 + 1] + 0.065 * Math.sin(i + time * 0.45),
      )
    attr.needsUpdate = true
  }
}
