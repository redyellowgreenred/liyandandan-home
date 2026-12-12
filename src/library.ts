// Built-in recordings are static assets. Backups contain only their IDs and titles.
export const recordings = [
  {
    id: 'USUAN1400035',
    title: '睡莲',
    original: 'Water Lily',
    category: '琴键',
    seconds: 144,
  },
  {
    id: 'USUAN1500084',
    title: '清风',
    original: 'Fresh Air',
    category: '琴键',
    seconds: 294,
  },
  {
    id: 'USUAN1100859',
    title: '心静',
    original: 'Calmant',
    category: '琴键',
    seconds: 204,
  },
  {
    id: 'USUAN1100860',
    title: '轻轻地',
    original: 'Avec Soin',
    category: '琴键',
    seconds: 145,
  },
  {
    id: 'USUAN1200026',
    title: '莫里亚塔之舞',
    original: 'Danse Morialta',
    category: '琴键',
    seconds: 236,
  },
  {
    id: 'USUAN1100787',
    title: '裸体舞曲第一号',
    original: 'Gymnopedie No. 1',
    category: '琴键',
    seconds: 187,
  },
  {
    id: 'USUAN2300003',
    title: '晨曦',
    original: 'Morning',
    category: '原声',
    seconds: 153,
  },
  {
    id: 'USUAN2300002',
    title: '暮色',
    original: 'Evening',
    category: '原声',
    seconds: 186,
  },
  {
    id: 'USUAN1100757',
    title: '风吹过的地方',
    original: 'Windswept',
    category: '原声',
    seconds: 208,
  },
  {
    id: 'USUAN1100799',
    title: '竖琴之旅',
    original: 'Enchanted Journey',
    category: '原声',
    seconds: 270,
  },
  {
    id: 'USUAN1700069',
    title: '安提瓜的波萨诺瓦',
    original: 'Bossa Antigua',
    category: '爵士',
    seconds: 283,
  },
  {
    id: 'USUAN1900030',
    title: '放松自习',
    original: 'Study And Relax',
    category: '爵士',
    seconds: 223,
  },
  {
    id: 'USUAN1200083',
    title: '夏日',
    original: 'Summer Day',
    category: '爵士',
    seconds: 198,
  },
  {
    id: 'USUAN1100863',
    title: '微凉爵士',
    original: 'Cool Vibes',
    category: '爵士',
    seconds: 218,
  },
  {
    id: 'USUAN2100003',
    title: '深夜电台',
    original: 'Late Night Radio',
    category: '氛围',
    seconds: 264,
  },
  {
    id: 'USUAN1600046',
    title: '飞艇漫游',
    original: 'Airship Serenity',
    category: '氛围',
    seconds: 240,
  },
  {
    id: 'USUAN1300033',
    title: '澄明',
    original: 'Clean Soul',
    category: '氛围',
    seconds: 307,
  },
]
export const synthesized = ['海风来信', '夜行电车', '午后书店'].map(
  (title, i) => ({
    id: String(i),
    title,
    category: '小屋',
    seconds: [26, 23, 30][i],
  }),
)
export const library = () =>
  [...synthesized, ...recordings].map(({ title, id }) => ({ title, id }))
export const credits = (id: string) => recordings.find((t) => t.id === id)
export const origin = (id: string) =>
  'https://incompetech.com/music/royalty-free/index.html?isrc=' + id
