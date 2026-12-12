import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import {
  VRMLoaderPlugin,
  VRMUtils,
  type VRM,
  type VRMHumanBoneName,
} from '@pixiv/three-vrm'
import type { Avatar } from './model'
import { group } from './art'
export async function loadAvatar(style: string) {
  const loader = new GLTFLoader()
  loader.register((p) => new VRMLoaderPlugin(p))
  const gltf = await loader.loadAsync(
    './' +
      (style === 'Aoi'
        ? 'Aoi'
        : style === 'Fumiriya'
          ? 'Fumiriya'
          : style === 'Shino'
            ? 'Shino'
            : 'Shibu') +
      '.vrm',
  )
  const vrm = gltf.userData.vrm as VRM
  VRMUtils.rotateVRM0(vrm)
  if (style === 'Fumiriya') vrm.scene.scale.setScalar(0.91)
  vrm.springBoneManager?.reset()
  vrm.scene.traverse((o) => {
    if (o instanceof T.Mesh) {
      o.frustumCulled = false
      o.castShadow = true
    }
  })
  return vrm
}
export function rig(v: VRM) {
  const aoi = (v.meta as { title?: string }).title === 'HairSample_Female'
  const get = (name: string) =>
    v.humanoid.getNormalizedBoneNode(name as VRMHumanBoneName)!
  const pose = (name: string, x = 0, y = 0, z = 0) =>
    get(name)?.rotation.set(-x, y, -z)
  const hips = get('hips'),
    head = get('head')
  const base = hips.position.clone()
  const phones = group(v.humanoid.getRawBoneNode('head')!, 0, 0.09, 0)
  const band = new T.MeshStandardMaterial({ color: '#2b2633' }),
    brass = new T.MeshStandardMaterial({ color: '#e69a66' })
  const arch = new T.Mesh(
    new T.TorusGeometry(0.139, 0.012, 10, 36, Math.PI),
    band,
  )
  arch.scale.y = 1.1
  phones.add(arch)
  for (let i of [-1, 1])
    for (let j = 0; j < 3; j++) {
      let pad = new T.Mesh(
        new T.CylinderGeometry(
          [0.075, 0.066, 0.042][j],
          [0.075, 0.066, 0.042][j],
          0.025,
          32,
        ),
        j === 1 ? brass : band,
      )
      pad.rotation.z = Math.PI / 2
      pad.position.x = i * (0.111 + j * 0.018)
      phones.add(pad)
    }
  // Tailor two long sleeves to the rig, including cuffs and seam bands.
  const cloth = new T.MeshStandardMaterial({ color: '#587866' }),
    cuff = new T.MeshStandardMaterial({ color: '#382d43' })
  const sleeves: T.Group[] = []
  for (const side of aoi ? [] : ['left', 'right'])
    for (const arm of [true, false]) {
      const bone = v.humanoid.getRawBoneNode(
        (side + (arm ? 'UpperArm' : 'LowerArm')) as VRMHumanBoneName,
      )!
      const child = v.humanoid.getRawBoneNode(
        (side + (arm ? 'LowerArm' : 'Hand')) as VRMHumanBoneName,
      )!
      const a = group(bone),
        len = child.position.length()
      a.quaternion.setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        child.position.clone().normalize(),
      )
      const shape = new T.LatheGeometry(
        (arm
          ? [
              [0, -0.04],
              [0.046, -0.03],
              [0.074, 0.055],
              [0.079, 0.33],
              [0.082, 0.68],
              [0.064, 0.97],
              [0.05, 1.06],
              [0, 1.1],
            ]
          : [
              [0, -0.12],
              [0.052, -0.09],
              [0.062, 0.11],
              [0.058, 0.56],
              [0.06, 0.73],
              [0.052, 0.86],
              [0.038, 0.94],
              [0, 0.955],
            ]
        ).map(([r, y]) => new T.Vector2(r, y * len)),
        24,
      )
      const body = new T.Mesh(shape, cloth)
      a.add(body)
      body.castShadow = true
      if (!arm) {
        const b = new T.Mesh(
          new T.CylinderGeometry(0.039, 0.044, len * 0.14, 24),
          cuff,
        )
        b.position.y = 0.91 * len
        a.add(b)
      }
      sleeves.push(a)
    }
  // Use bind-space coordinates so the woven motifs bend with the skinned dress.
  const skirt = new T.Color(),
    ribbon = { value: 0 }
  const colors = new Map<any, T.Color>()
  v.scene.traverse((o) => {
    if (o instanceof T.Mesh)
      for (let m of [o.material].flat())
        if (m.color) colors.set(m, m.color.clone())
  })
  for (const [m] of colors) {
    if (aoi && m.name.includes('Tops') && m.fragmentShader) {
      m.uniforms.skirt = { value: skirt }
      m.uniforms.ribbon = ribbon
      m.vertexShader =
        'varying vec3 patternPos;\n' +
        m.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n patternPos = position;',
        )
      m.fragmentShader =
        'varying vec3 patternPos; uniform vec3 skirt; uniform float ribbon;\n' +
        m.fragmentShader
          .replace(
            'diffuseColor *= sampledDiffuseColor;',
            `
        diffuseColor *= sampledDiffuseColor;
        vec3 q=patternPos;
        float x=abs(q.x), y=q.y;
        bool cuff=x>.52;
        float edge=cuff ? .588-x : y-.635;
        vec3 gold=vec3(.98,.56,.18);
        vec3 ink=skirt;
        if(y<1.01 || cuff || (x<.09 && y>1.329)) {
          float plaid = smoothstep(.84,.98,cos(mapUv.x*350.))+smoothstep(.82,1.,cos(mapUv.y*285.));
          ink=mix(ink,vec3(.87,.67,.55),plaid*.13);
          if(abs(edge-.021)<.004 || abs(edge-.033)<.002 || abs(y-.997)<.004) ink=gold;
          diffuseColor.rgb=sampledDiffuseColor.rgb*ink;
        } else {
          vec2 st=mapUv*vec2(33.,39.);
          st.x+=.5*mod(floor(st.y),2.);
          vec2 d=abs(fract(st)-.5);
          float stitch=1.-smoothstep(.135,.2,(d.x+d.y));
          diffuseColor.rgb=mix(diffuseColor.rgb,skirt,stitch*.37);
          if (x<.1 && q.z<0.) {
            vec2 b=vec2(x,y-1.308);
            bool loop=x<.059 && abs(b.y-.1*x)<.006+.38*x;
            bool tail=abs(x+.34*b.y)<.011 && b.y>-.078 && b.y<0.;
            if(ribbon>.5 && (loop||tail)) diffuseColor.rgb=skirt;
            if(length(b)<.012 || (x<.005 && abs(y-1.16)<.095 && abs(fract(y*19.)-.5)<.09)) diffuseColor.rgb=gold;
          }
        }
      `,
          )
          .replace(
            'material.shadeColor *= texture2D( shadeMultiplyTexture, shadeMultiplyTextureUv ).rgb;',
            'material.shadeColor = material.diffuseColor * vec3(.76,.71,.84);',
          )
      m.needsUpdate = true
      continue
    }
    if (aoi && !/(HAIR|EyeIris)/.test(m.name)) continue
    if (!m.fragmentShader || !/(HAIR|Bottoms|Shoes|EyeIris|Tops)/.test(m.name))
      continue
    // Preserve the original highlights and UV details while letting dark textures accept a tint.
    m.fragmentShader = m.fragmentShader
      .replace(
        'diffuseColor *= sampledDiffuseColor;',
        'float inkL = dot(sampledDiffuseColor.rgb,vec3(.28,.55,.17)); sampledDiffuseColor.rgb = vec3(clamp(pow(inkL,.52)*1.98,.02,1.25)); diffuseColor *= sampledDiffuseColor;',
      )
      .replace(
        'material.shadeColor *= texture2D( shadeMultiplyTexture, shadeMultiplyTextureUv ).rgb;',
        'material.shadeColor = material.diffuseColor * vec3(.78,.64,.73);',
      )
    if (aoi)
      m.fragmentShader = m.fragmentShader.replace(
        'vec3(clamp(pow(inkL,.52)*1.98,.02,1.25))',
        'mix(vec3(inkL*4.2), vec3(1.) / max(diffuseColor.rgb,vec3(.01)), smoothstep(.26,.9,inkL))',
      )
    m.needsUpdate = true
  }
  function apply(a: Avatar) {
    skirt.set(a.bottom)
    ribbon.value = a.accessory === '领结' ? 1 : 0
    phones.visible = a.accessory === '耳机'
    for (let [m, c] of colors) {
      let n = m.name
      m.color.copy(c)
      if (aoi && !/(HAIR|EyeIris)/.test(n)) {
        if (n.includes('Tops')) m.color.multiply(new T.Color(a.coat || a.top))
        if (n.includes('Shoes')) m.color.multiply(new T.Color(a.shoes))
        if (n.includes('SKIN')) m.color.multiply(new T.Color(a.skin))
        continue
      }
      for (let [key, tint] of Object.entries({
        SKIN: a.skin,
        EyeIris: a.eyes,
        Tops: a.coat || a.top,
        Bottoms: a.bottom,
        Shoes: a.shoes,
        HAIR: a.hair,
        AccessoryNeck: a.top,
      })) {
        if (!n.includes(key)) continue
        const factor = aoi
          ? key === 'HAIR'
            ? 1.65
            : 0.72
          : key === 'HAIR'
            ? 1.15
            : key === 'SKIN'
              ? 0.87
              : 1
        m.color.multiply(new T.Color(tint).multiplyScalar(factor))
        if (m.shadeColorFactor)
          m.shadeColorFactor.copy(m.color).multiply(new T.Color('#e4c1cd'))
      }
      if (n.includes('AccessoryNeck')) m.visible = a.accessory !== '无'
    }
    for (const aSleeve of sleeves) aSleeve.visible = !aoi && !!a.coat
    if (a.coat) cloth.color.set(a.coat)
    cuff.color.set(a.top)
    head.scale.set(a.face, 1, 1)
    get('chest').scale.x = a.build
  }
  function update(time: number, action: string) {
    let stand = action === 'stand',
      focus = action === 'focus',
      read = action === 'read',
      rest = action === 'rest'
    let breath = Math.sin(time * 1.73),
      tap = focus ? Math.sin(time * 8) * 0.036 : 0
    const glance = Math.sin(time * 0.42)
    const settle = 0.5 + 0.5 * Math.sin(time * 0.68)
    hips.position.copy(base)
    if (!stand) {
      hips.position.y = 0.556 / v.scene.scale.y
      hips.position.z = focus ? -0.05 : -0.067
    }
    pose('spine', stand ? 0.015 : rest ? 0.03 : focus ? 0.294 : 0.188)
    pose(
      'chest',
      0.011 * breath,
      stand || focus || read ? 0 : 0.085 + glance * 0.025,
    )
    pose('neck', 0, stand ? 0 : 0.09)
    pose(
      'head',
      (stand ? -0.023 : read ? 0.17 : focus ? -0.044 : rest ? 0.13 : -0.232) +
        breath * 0.018,
      stand
        ? Math.sin(time * 0.43) * 0.09
        : focus || read
          ? -0.065 + settle * 0.054
          : 0.69 + glance * 0.075,
      rest ? -0.21 : 0.03 + 0.024 * glance,
    )
    for (const [side, i] of [
      ['left', 1],
      ['right', -1],
    ] as const) {
      pose(side + 'UpperLeg', stand ? 0 : -1.52, 0, 0.038 * i)
      pose(side + 'LowerLeg', stand ? 0 : 1.59)
      pose(
        side + 'UpperArm',
        stand ? 0 : focus ? -0.902 + tap * i * 0.34 : -0.804,
        0,
        -i * (stand ? 1.36 : 1.34),
      )
      pose(
        side + 'LowerArm',
        0,
        (stand
          ? 0.14
          : read
            ? 1.38
            : rest
              ? 0.44
              : (focus ? 1.163 : 1.122) + i * tap) * -i,
        0,
      )
      pose(
        side + 'Hand',
        stand || read ? 0 : 1.075 + i * tap,
        stand ? 0 : 0.22 * i,
        stand ? 0 : -0.12 * i,
      )
      for (const finger of ['Index', 'Middle', 'Ring', 'Little'])
        for (const joint of ['Proximal', 'Intermediate', 'Distal'])
          pose(side + finger + joint, 0, 0, -i * (0.16 + tap))
    }
    v.expressionManager?.setValue(
      'blink',
      rest
        ? 1
        : Math.max(
            0,
            ...[2.2, 5.7, 6.12, 11.4].map(
              (t) => 1 - Math.abs((time % 14.8) - t) * 8,
            ),
          ),
    )
    v.expressionManager?.setValue('happy', focus ? 0.02 : 0.16 + settle * 0.13)
    v.humanoid.update()
    v.expressionManager?.update()
  }
  return { apply, update }
}
