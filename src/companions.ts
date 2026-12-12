import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { group } from './art'
import type { Avatar } from './model'

// Small articulated characters in desk-local coordinates. +Z faces the keyboard.
export function companion(style: string) {
  const bot = style === 'Orbit',
    bunny = style === 'Mochi'
  const scene = new T.Group(),
    body = group(scene, 0, 0.55, 0.038),
    upper = group(body),
    head = group(upper, 0, 0.587, 0)
  const material = (color: string, shine = 0) =>
    new T.MeshStandardMaterial({
      color,
      roughness: shine ? 0.3 : 0.81,
      metalness: shine,
    })
  const shell = material('#fff4db', bot ? 0.15 : 0),
    accent = material('#c15838'),
    cream = material('#fff6e6'),
    dark = material('#332632', 0.25),
    pink = material('#f09386'),
    top = material('#478678'),
    trim = material('#e4a64d'),
    pants = material('#3b576d'),
    shoes = material('#483642'),
    irises = material('#392631', 0.2)
  const light = new T.MeshBasicMaterial({ color: '#fff' }),
    display = new T.MeshBasicMaterial({ color: '#83ffe3' })
  const shared = new T.SphereGeometry(1, 32, 20)
  function draw(
    p: T.Object3D,
    m: T.Material,
    g: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
  ) {
    const a = new T.Mesh(g, m)
    a.position.set(x, y, z)
    a.castShadow = a.receiveShadow = true
    p.add(a)
    return a
  }
  function oval(
    p: T.Object3D,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    d = w,
  ) {
    const a = draw(p, m, shared, x, y, z)
    a.scale.set(w, h, d)
    return a
  }
  function rounded(
    p: T.Object3D,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r: number,
  ) {
    return draw(p, m, new RoundedBoxGeometry(w, h, d, 4, r), x, y, z)
  }
  function line(p: T.Object3D, m: T.Material, r: number, ...pts: number[][]) {
    return draw(
      p,
      m,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(pts.map(([x, y, z]) => new T.Vector3(x, y, z))),
        24,
        r,
        8,
      ),
      0,
      0,
      0,
    )
  }
  const neck = group(upper, 0, 0.338, 0.129),
    phones = group(head)
  if (bot) {
    rounded(head, shell, 0, 0, 0, 0.576, 0.432, 0.404, 0.11)
    rounded(head, dark, 0, 0, 0.157, 0.535, 0.362, 0.153, 0.073)
    rounded(
      head,
      material('#152432', 0.25),
      0,
      0,
      0.193,
      0.495,
      0.327,
      0.102,
      0.05,
    )
    line(head, dark, 0.012, [0, 0.19, 0], [0.025, 0.266, 0], [0.066, 0.328, 0])
    oval(head, trim, 0.067, 0.328, 0, 0.04)
    oval(head, light, 0.073, 0.342, 0.032, 0.012)
    for (let i = 0; i < 5; i++)
      rounded(
        head,
        dark,
        (i - 2) * 0.041,
        -0.067,
        -0.202,
        0.017,
        0.072,
        0.008,
        0.004,
      )
    rounded(upper, top, 0, 0.192, 0, 0.364, 0.357, 0.257, 0.084)
    rounded(upper, dark, 0, 0.197, 0.122, 0.166, 0.086, 0.029, 0.014)
    for (let j = 0; j < 4; j++)
      rounded(
        upper,
        j === 3 ? trim : display,
        (j - 1.5) * 0.034,
        0.198,
        0.141,
        0.022,
        0.047,
        0.008,
        0.003,
      )
  } else {
    oval(head, shell, 0, 0, 0, 0.298, 0.242, 0.237)
    oval(head, shell, 0, -0.058, 0.011, 0.307, 0.19, 0.222)
    oval(head, cream, 0, -0.087, 0.19, 0.137, 0.093, 0.062)
    oval(head, bunny ? pink : dark, 0, -0.054, 0.254, 0.024, 0.017, 0.013)
    if (!bunny)
      for (const i of [-1, 0, 1])
        oval(
          head,
          accent,
          i * 0.063,
          0.177,
          0.125,
          0.024,
          0.074,
          0.033,
        ).rotation.x = -0.61
    oval(upper, top, 0, 0.173, 0, 0.191, 0.234, 0.158)
    oval(upper, top, 0, 0.302, -0.081, 0.222, 0.11, 0.136)
    rounded(upper, trim, 0, 0.143, 0.138, 0.203, 0.091, 0.025, 0.012)
    for (let i of [-1, 1])
      line(
        upper,
        cream,
        0.006,
        [0.049 * i, 0.321, 0.113],
        [0.061 * i, 0.264, 0.15],
        [0.052 * i, 0.22, 0.164],
      )
  }
  oval(body, pants, 0, 0.027, 0, 0.192, 0.125, 0.143)
  oval(neck, trim, 0, 0, 0.029, 0.029, 0.028, 0.023)
  const limbs: T.Group[][] = [],
    eyes: T.Group[] = [],
    ears: T.Group[] = []
  const range = [-1, 1]
  for (const i of range) {
    const eye = group(head, i * 0.112, -0.007, bot ? 0.248 : 0.217)
    eyes.push(eye)
    if (bot) {
      rounded(eye, display, 0, 0, 0, 0.047, 0.094, 0.011, 0.005)
      rounded(head, accent, i * 0.293, 0.015, 0, 0.062, 0.18, 0.154, 0.03)
      for (let j = 0; j < 3; j++)
        rounded(
          head,
          trim,
          i * (0.178 + j * 0.018),
          -0.064,
          0.242,
          0.01,
          0.022,
          0.005,
          0.002,
        ).rotation.z = -0.25
    } else {
      eye.rotation.y = 0.37 * i
      oval(eye, dark, 0, 0, 0, 0.037, 0.046, 0.019)
      oval(eye, irises, 0, -0.005, 0.006, 0.029, 0.036, 0.016)
      oval(eye, light, -0.011, 0.016, 0.021, 0.01)
      oval(eye, light, 0.011, -0.015, 0.022, 0.004)
      oval(
        head,
        pink,
        i * 0.176,
        -0.067,
        0.197,
        0.048,
        0.021,
        0.011,
      ).rotation.y = 0.52 * i
      if (!bunny)
        for (let k = 0; k < 2; k++)
          line(
            head,
            dark,
            0.0027,
            [0.19 * i, -0.07 - 0.023 * k, 0.18],
            [0.254 * i, -0.073 - 0.033 * k, 0.17],
            [0.31 * i, -0.06 - 0.047 * k, 0.148],
          )
      const ear = group(head, i * (bunny ? 0.115 : 0.185), 0.144, 0)
      ears.push(ear)
      if (bunny) {
        oval(ear, shell, 0, 0.113, 0, 0.083, 0.205, 0.065)
        oval(ear, pink, 0, 0.122, 0.029, 0.053, 0.163, 0.044)
      } else {
        const contour = new T.Shape()
        contour.moveTo(-0.105, 0)
        contour.quadraticCurveTo(-0.042, 0.153, 0.021, 0.178)
        contour.quadraticCurveTo(0.076, 0.15, 0.099, 0)
        contour.closePath()
        const g = new T.ExtrudeGeometry(contour, {
          depth: 0.048,
          bevelSize: 0.015,
          bevelThickness: 0.027,
          bevelSegments: 5,
        })
        draw(ear, accent, g, 0, -0.034, -0.042)
        draw(ear, pink, g, 0, -0.013, 0.009).scale.set(0.63, 0.64, 0.66)
        ear.rotation.y = 0.23 * i
      }
    }
    line(
      head,
      bot ? display : dark,
      bot ? 0.005 : 0.0035,
      [0, bot ? -0.08 : -0.059, bot ? 0.251 : 0.253],
      [0.021 * i, -0.087, bot ? 0.251 : 0.253],
      [0.044 * i, -0.076, bot ? 0.251 : 0.25],
    )
    oval(neck, trim, 0.054 * i, 0, 0.013, 0.053, 0.04, 0.018).rotation.z =
      i * 0.29
    const pad = group(phones, i * 0.302, 0.003, 0)
    oval(pad, dark, 0, 0, 0, 0.049, 0.106, 0.101)
    oval(pad, trim, i * 0.026, 0, 0, 0.04, 0.089, 0.084)
    oval(pad, top, i * 0.05, 0, 0, 0.026, 0.061, 0.057)
    const shoulder = group(upper, i * 0.169, 0.278, 0),
      elbow = group(shoulder, 0, -0.211, 0),
      hip = group(body, i * 0.095, 0, 0),
      knee = group(hip, 0, -0.246, 0)
    limbs.push([shoulder, elbow, hip, knee])
    oval(shoulder, bot ? dark : top, 0, -0.088, 0, 0.071, 0.148, 0.071)
    oval(elbow, bot ? accent : top, 0, -0.073, 0, 0.072, 0.14, 0.071)
    oval(elbow, trim, 0, -0.168, 0, 0.068, 0.026, 0.069)
    oval(elbow, shell, 0, -0.225, 0.006, 0.065, 0.088, 0.06)
    oval(elbow, shell, -0.046 * i, -0.218, 0.036, 0.028, 0.046, 0.026)
    oval(hip, pants, 0, -0.106, 0, 0.083, 0.18, 0.091)
    oval(knee, bot ? dark : pants, 0, -0.101, 0, 0.074, 0.161, 0.072)
    oval(knee, shoes, 0, -0.199, 0.048, 0.09, 0.078, 0.123)
    oval(knee, cream, 0, -0.239, 0.048, 0.09, 0.039, 0.124)
  }
  line(
    phones,
    dark,
    0.017,
    ...Array.from({ length: 19 }, (_, i) => [
      0.316 * Math.cos((i * Math.PI) / 18),
      0.277 * Math.sin((i * Math.PI) / 18),
      -0.052,
    ]),
  )
  const tail = group(body, 0, 0.047, -0.11)
  if (bunny) oval(tail, cream, 0, 0.035, -0.072, 0.077)
  else if (!bot) {
    line(
      tail,
      accent,
      0.041,
      [0, 0, 0],
      [-0.154, 0, -0.078],
      [-0.31, 0.1, -0.12],
      [-0.32, 0.25, -0.102],
    )
    oval(tail, cream, -0.32, 0.259, -0.105, 0.042, 0.059, 0.043)
  }
  function apply(a: Avatar) {
    shell.color.set(a.skin)
    accent.color.set(a.hair)
    trim.color.set(a.top)
    top.color.set(a.coat || a.top)
    pants.color.set(a.bottom)
    shoes.color.set(a.shoes)
    irises.color.set(a.eyes)
    if (bot) display.color.set(a.eyes)
    neck.visible = a.accessory === '领结'
    phones.visible = a.accessory === '耳机'
    head.scale.x = a.face
    upper.scale.z = a.build
  }
  function update(t: number, activity: string) {
    const stand = activity === 'stand',
      rest = activity === 'rest',
      read = activity === 'read',
      focus = activity === 'focus',
      breathe = Math.sin(1.62 * t)
    body.position.set(0, stand ? 0.526 : 0.56, stand ? 0 : 0.047)
    upper.rotation.x =
      (stand ? 0 : rest ? -0.14 : focus ? 0.093 : 0.029) + breathe * 0.013
    upper.position.y = 0.004 * breathe
    head.rotation.set(
      (rest ? 0.16 : stand ? -0.026 : focus ? 0.19 : read ? 0.24 : -0.045) +
        0.016 * breathe,
      (stand ? 0 : focus || read ? 0.012 : 0.728) + 0.038 * Math.sin(0.65 * t),
      rest ? -0.15 : 0.031 * Math.sin(0.9 * t),
    )
    eyes.forEach(
      (e) =>
        (e.scale.y = rest
          ? 0.09
          : 1 - 0.94 * Math.max(0, 1 - Math.abs((t % 4.7) - 2.6) * 9)),
    )
    ears.forEach(
      (e, k) =>
        (e.rotation.z =
          (k ? 1 : -1) *
          ((bunny ? -0.246 : -0.32) + 0.055 * Math.sin(1.6 * t + k))),
    )
    tail.rotation.z = Math.sin(t * 1.4) * 0.18
    limbs.forEach(([arm, elbow, hip, knee], k) => {
      arm.rotation.set(
        stand ? -0.028 : rest ? -0.53 : read ? -0.99 : -1.18,
        0,
        (k ? 1 : -1) * (stand ? 0.18 : 0.03),
      )
      elbow.rotation.x = stand
        ? -0.09
        : rest
          ? -0.34
          : read
            ? -1.28
            : -0.51 + (focus ? 0.054 * Math.sin(t * 8 + k * 3) : 0.01 * breathe)
      hip.rotation.x = stand ? 0 : -1.54
      knee.rotation.x = stand ? 0 : 1.61 + 0.035 * Math.sin(t * 1.25 + k)
    })
  }
  return { scene, apply, update }
}
