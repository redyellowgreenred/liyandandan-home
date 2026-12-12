import { library } from './library'
export type ClothingItem =
  'top' | 'coat' | 'bottom' | 'shoes' | 'hair' | 'accessory'
export type Outfit = Record<ClothingItem, string> & { style: string }
export type Avatar = Outfit & {
  skin: string
  eyes: string
  face: number
  build: number
}
export type User = {
  name: string
  avatar: Avatar
  favorites: Outfit[]
  looks?: Record<string, Avatar>
  locked: boolean
}
export type FurnitureItem = {
  id: string
  name: string
  x: number
  z: number
  angle: number
  w: number
  d: number
  material: string
  model: string
  hidden: boolean
}
export type RoomLayout = FurnitureItem[]
export type Room = {
  layout: RoomLayout
  weather: number
  wall: string
  floor: string
  curtain: string
  lamp: string
}
export type Chapter = { id: string; title: string; done: boolean }
export type Task = Chapter & { subject: string; date: string }
export type Item = {
  id: string
  title: string
  subject: string
  cover: string
  color: string
  content: string
  url: string
  created: number
  published: boolean
}
export type Subject = Item & { chapters: Chapter[]; archived: boolean }
export type Book = Item & {
  author: string
  category: string
  progress: number
  review: string
}
export type Notebook = { title: string }
export type Note = Item & { tags: string; notebook: Notebook }
export type Work = Item & { intro: string; file: string }
export type Entry = Subject & Book & Note & Work & { kind: number }
export type StudySession = {
  id: string
  subject: string
  start: number
  ms: number
  end: number
}
export type Timer = {
  id: string
  subject: string
  start: number
  since: number
  bank: number
  limit: number
  rest: number
  pause: boolean
  breakTime: boolean
  shared?: string
}
export type Track = { id: string; title: string; src?: string }
export type Playlist = {
  cloud?: import('./cloudList').CloudList[]
  tracks: Track[]
  volume: number
  ambient: number[]
  loop: boolean
  index: number
}
export type State = {
  version: 1
  user: User
  room: Room
  tasks: Task[]
  items: Entry[]
  sessions: StudySession[]
  timer: Timer | null
  playlist: Playlist
  quality: number
  mono: boolean
  reduce: boolean
  minutes: number
  rest: number
}
export const uid = () => crypto.randomUUID()
export const styles: Outfit[] = [
  {
    style: 'Shibu',
    top: '#fff2df',
    coat: '',
    bottom: '#414261',
    shoes: '#573f39',
    hair: '#30263d',
    accessory: '领结',
  },
  {
    style: 'Shino',
    top: '#c4dfdc',
    coat: '#698886',
    bottom: '#3a485c',
    shoes: '#eee4d8',
    hair: '#683927',
    accessory: '耳机',
  },
  {
    style: 'Shibu',
    top: '#444151',
    coat: '#282637',
    bottom: '#a35354',
    shoes: '#14131e',
    hair: '#8a6c84',
    accessory: '耳机',
  },
]
function furniture(
  id: string,
  name: string,
  x: number,
  z: number,
  w: number,
  d: number,
  angle: number,
  material: string,
): FurnitureItem {
  return { id, name, x, z, w, d, angle, material, model: id, hidden: false }
}
export const layout = [
  furniture('desk', '书桌与座椅', 0, 0, 1.62, 1.68, 0, '#b67a52'),
  furniture('shelf', '四层书架', -1.98, -0.92, 1.23, 0.42, 15, '#93583a'),
  furniture('bed', '窗边沙发', 0.48, -1.37, 2.04, 0.84, 0, '#637785'),
  furniture('closet', '衣柜', 2.43, -1.35, 1.17, 0.56, -10, '#995c43'),
  furniture('music', '黑胶唱机', 1.61, 0.28, 0.74, 0.55, -20, '#9e5b3e'),
  furniture('plant', '落地绿植', -1.23, 0.28, 0.52, 0.52, 0, '#d89354'),
  furniture('rug', '编织地毯', 0, 0.2, 2.75, 2, 0, '#ab5d49'),
  furniture('prints', '照片墙', -2.04, -1.785, 1.2, 0.05, 0, '#f4e1c5'),
]
export function defaults(): State {
  return {
    version: 1,
    user: {
      name: '凛',
      locked: false,
      avatar: startingLook('Aoi'),
      favorites: [],
    },
    room: {
      weather: 1,
      wall: '#eed3b2',
      floor: '#925740',
      lamp: '#467470',
      curtain: '#3e6b75',
      layout,
    },
    tasks: [],
    items: [],
    sessions: [],
    timer: null,
    minutes: 25,
    rest: 5,
    playlist: {
      tracks: library(),
      index: 0,
      volume: 0.42,
      loop: false,
      ambient: [0, 0, 0],
    },
    quality: 1,
    mono: false,
    reduce: matchMedia('(prefers-reduced-motion: reduce)').matches,
  }
}
export const levels = ['学习科目', '个人藏书', '笔记本', '个人作品']
export const weather = ['晴日下午', '温暖黄昏', '深夜自习', '雨天']
export const dateKey = (n = Date.now()) => {
  let d = new Date(n)
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}
export const duration = (ms: number) =>
  [
    Math.floor(ms / 3600000),
    Math.floor(ms / 60000) % 60,
    Math.floor(ms / 1000) % 60,
  ]
    .map((x) => String(x).padStart(2, '0'))
    .join(':')
    .replace(/^00:/, '')
export const elapsed = (t: Timer, n = Date.now()) =>
  Math.max(0, t.bank + (t.pause ? 0 : n - t.since))
export type Stage = {
  photo: boolean
  camera: {
    current: null | ((portrait: boolean, mono: boolean) => Promise<Blob>)
  }
  room: Room
  avatar: Avatar
  items: Entry[]
  quality: number
  reduce: boolean
  panel: string
  action: string
  playing: boolean
  selected: string
  onPick: (id: string) => void
}
export const characters = [
  { id: 'Aoi', name: '小葵', type: '猫耳 · 双马尾' },
  { id: 'Shibu', name: '小凛', type: '学院风 · 短发' },
  { id: 'Shino', name: '千夏', type: '学院风 · 长发' },
  { id: 'Fumiriya', name: '阿澈', type: '日系少年' },
  { id: 'Mikan', name: '橘饼', type: '布偶猫' },
  { id: 'Mochi', name: '糯米', type: '奶油兔' },
  { id: 'Orbit', name: '小满', type: '复古机器人' },
]
export function startingLook(style: string): Avatar {
  const base: Avatar = {
    ...styles[0],
    skin: '#fffdfb',
    eyes: '#aa6437',
    face: 1,
    build: 1,
    style,
  }
  switch (style) {
    case 'Aoi':
      return {
        ...base,
        hair: '#776687',
        eyes: '#eeaa60',
        top: '#fff6eb',
        bottom: '#39576a',
        accessory: '领结',
      }
    case 'Shino':
      return { ...base, ...styles[1] }
    case 'Fumiriya':
      return {
        ...base,
        top: '#c5daee',
        bottom: '#38465a',
        hair: '#47312e',
        accessory: '无',
        eyes: '#5f936d',
      }
    case 'Mikan':
      return {
        ...base,
        skin: '#fff1cf',
        top: '#f3b948',
        coat: '#428277',
        bottom: '#354361',
        hair: '#d87532',
      }
    case 'Mochi':
      return {
        ...base,
        skin: '#fff8f1',
        top: '#ffe3bc',
        coat: '#d5687d',
        accessory: '耳机',
        hair: '#af657b',
        shoes: '#d59076',
        bottom: '#86494a',
      }
    case 'Orbit':
      return {
        ...base,
        skin: '#efe5d8',
        top: '#ff9e43',
        coat: '#437d9e',
        hair: '#e65237',
        eyes: '#79ffe6',
        bottom: '#455264',
        shoes: '#354557',
        accessory: '无',
      }
    default:
      return base
  }
}
