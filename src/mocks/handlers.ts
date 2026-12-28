import { http, HttpResponse, delay } from 'msw'
import type { ItemPayload, ItemVO } from '@/api/types/item'
import type { LoginResult, UserProfile } from '@/api/types/auth'
import type {
  BlockVO,
  BreedVO,
  NotificationType,
  NotificationVO,
  PetPayload,
  PetVO,
  Species,
} from '@/api/types/social'

const DEMO_PROFILE: UserProfile = {
  id: 1,
  username: 'admin',
  nickname: '管理员',
  roles: ['admin'],
  permissions: [
    'user:manage',
    'role:manage',
    'permission:manage',
    'hall:read',
    'walk:read',
    'me:read',
    'admin:pet:read',
    'admin:walk:read',
  ],
}

const NORMAL_PROFILE: UserProfile = {
  id: 2,
  username: 'user',
  nickname: '普通用户',
  roles: ['user'],
  permissions: ['hall:read', 'walk:read', 'me:read'],
}

const ADMIN_TOKEN = 'mock-admin-token'
const USER_TOKEN = 'mock-user-token'

const LOGIN_RESULT: LoginResult = {
  accessToken: ADMIN_TOKEN,
  refreshToken: 'mock-refresh-token',
}

/** 依据 Authorization 头的 token 决定返回哪个用户档案（token → 用户，等价真实后端）。 */
function resolveProfile(authorization: string | null): UserProfile {
  return authorization?.includes(USER_TOKEN) ? NORMAL_PROFILE : DEMO_PROFILE
}

/** token → 当前账号 id（等价真实后端从 JWT 取 userId）。 */
function resolveUserId(authorization: string | null): number {
  return resolveProfile(authorization).id
}

/** 用户 id → 用户名/手机号（后台列表主人/发起人展示与检索匹配用）。 */
const USERS: Record<number, { username: string; phone: string }> = {
  1: { username: 'admin', phone: '13800000000' },
  2: { username: 'user', phone: '13900000000' },
}

const REGIONS: Array<{ code: string; name: string; parentCode: string | null }> = [
  { code: '110000', name: '北京市', parentCode: null },
  { code: '440000', name: '广东省', parentCode: null },
  { code: '110100', name: '北京市', parentCode: '110000' },
  { code: '440300', name: '深圳市', parentCode: '440000' },
  { code: '110101', name: '东城区', parentCode: '110100' },
  { code: '440305', name: '南山区', parentCode: '440300' },
]

let items: ItemVO[] = [
  {
    id: '1',
    name: '猫粮 5kg',
    category: 'food',
    price: 129,
    status: 'active',
    createdAt: '2026-01-01T10:00:00.000Z',
  },
  {
    id: '2',
    name: '逗猫棒',
    category: 'toy',
    price: 19.9,
    status: 'active',
    createdAt: '2026-01-02T10:00:00.000Z',
  },
  {
    id: '3',
    name: '宠物维生素',
    category: 'medicine',
    price: 89,
    status: 'inactive',
    createdAt: '2026-01-03T10:00:00.000Z',
  },
]

let pets: PetVO[] = [
  {
    id: 1,
    species: 'DOG',
    nickname: '旺财',
    avatarUrl: '/default-pet.png',
    breed: '柯基',
    gender: 'MALE',
    ageValue: 2,
    ageUnit: 'YEAR',
    intro: '爱跑爱闹的柯基，求遛友～',
    album: ['/default-pet.png'],
    neuterVaccine: '已绝育 · 疫苗齐全',
    weight: 12.5,
    city: '北京市 北京市 东城区',
    followRequiresApproval: false,
    status: 'NORMAL',
  },
  {
    id: 2,
    species: 'CAT',
    nickname: '糯米',
    avatarUrl: '/default-pet.png',
    breed: '英短',
    gender: 'FEMALE',
    ageValue: 1,
    ageUnit: 'YEAR',
    intro: '睡姿展示，谁家猫有我家圆。',
    album: [],
    city: '北京市 北京市 东城区',
    followRequiresApproval: false,
    status: 'NORMAL',
  },
  {
    id: 3,
    species: 'DOG',
    nickname: '球球',
    avatarUrl: '/default-pet.png',
    breed: '泰迪',
    gender: 'MALE',
    ageValue: 3,
    ageUnit: 'YEAR',
    intro: '小泰迪，爱撒娇。',
    album: [],
    city: '广东省 深圳市 南山区',
    followRequiresApproval: false,
    status: 'NORMAL',
  },
  {
    id: 4,
    species: 'CAT',
    nickname: '审查猫',
    avatarUrl: '/default-pet.png',
    breed: '布偶',
    gender: 'FEMALE',
    ageValue: 2,
    ageUnit: 'YEAR',
    intro: '关注需审核的示范。',
    album: [],
    city: '北京市 北京市 东城区',
    followRequiresApproval: true,
    status: 'NORMAL',
  },
]

function nextPetId(): number {
  return pets.reduce((max, pet) => Math.max(max, pet.id), 0) + 1
}

/** 内部：宠物归属（petId → 主人 userId），仅用于 mine 过滤与账号级连坐判定，不回传 ownerId。 */
const petOwners: Record<number, number> = { 1: 1, 2: 1, 3: 2, 4: 1 }

interface MockBlock {
  id: number
  blockerId: number
  level: 'PET' | 'ACCOUNT'
  targetPetId?: number
  targetAccountId?: number
  status: 'ACTIVE' | 'REVOKED'
  createdAt: string
  updatedAt: string
}

const blocks: MockBlock[] = []

function nextBlockId(): number {
  return blocks.reduce((max, block) => Math.max(max, block.id), 0) + 1
}

function toBlockVO(block: MockBlock): BlockVO {
  return {
    id: block.id,
    level: block.level,
    targetPetId: block.targetPetId,
    targetAccountId: block.targetAccountId,
    status: block.status,
    createdAt: block.createdAt,
    updatedAt: block.updatedAt,
  }
}

/** 等价真实后端 BlockGuard.isBlocked：宠物级或账号级（连坐归属账号）任一生效即拦。 */
function isPetBlocked(userId: number, petId: number): boolean {
  const ownerId = petOwners[petId]
  return blocks.some(
    (block) =>
      block.blockerId === userId &&
      block.status === 'ACTIVE' &&
      (block.targetPetId === petId || (ownerId != null && block.targetAccountId === ownerId)),
  )
}

interface MockFollow {
  id: number
  followerPetId: number
  followingPetId: number
  status: 'PENDING' | 'FOLLOWING' | 'REJECTED'
  createdAt: string
  updatedAt: string
}

const follows: MockFollow[] = []

function nextFollowId(): number {
  return follows.reduce((max, f) => Math.max(max, f.id), 0) + 1
}

function toFollowResult(follow: MockFollow) {
  return {
    id: follow.id,
    followerPetId: follow.followerPetId,
    followingPetId: follow.followingPetId,
    status: follow.status,
    createdAt: follow.createdAt,
    updatedAt: follow.updatedAt,
  }
}

interface MockNotification {
  id: number
  recipientId: number
  type: NotificationType
  refType?: string
  refId?: number
  read: boolean
  createdAt: string
}

/** 通知种子：admin(id=1) 2 条未读 + 2 条已读，user(id=2) 1 条未读；按时间倒序存放（等价后端 created_at DESC）。 */
const notifications: MockNotification[] = [
  {
    id: 4,
    recipientId: 1,
    type: 'FOLLOW_REQUEST',
    refType: 'FOLLOW_REQUEST',
    refId: 100,
    read: false,
    createdAt: '2026-12-28T10:00:00.000Z',
  },
  {
    id: 3,
    recipientId: 1,
    type: 'LIKED',
    refType: 'POST',
    refId: 5,
    read: false,
    createdAt: '2026-12-28T09:00:00.000Z',
  },
  {
    id: 2,
    recipientId: 1,
    type: 'WALK_SIGNUP',
    refType: 'WALK',
    refId: 9,
    read: true,
    createdAt: '2026-12-28T08:00:00.000Z',
  },
  {
    id: 1,
    recipientId: 1,
    type: 'FOLLOWED',
    refType: 'PET',
    refId: 2,
    read: true,
    createdAt: '2026-12-28T07:00:00.000Z',
  },
  {
    id: 5,
    recipientId: 2,
    type: 'COMMENTED',
    refType: 'POST',
    refId: 6,
    read: false,
    createdAt: '2026-12-28T06:00:00.000Z',
  },
]

function toNotificationVO(item: MockNotification): NotificationVO {
  return {
    id: item.id,
    type: item.type,
    refType: item.refType,
    refId: item.refId,
    read: item.read,
    createdAt: item.createdAt,
  }
}

/** ---- 分享日常（S05）：动态 / 评论 mock（评论列表无后端读取接口，这里只提供写入/删除，与真实后端一致） ---- */

interface MockPost {
  id: number
  authorPetId: number
  text?: string
  photos?: string[]
  visibility: 'PUBLIC' | 'FOLLOWERS' | 'PRIVATE'
  status: string
  likeCount: number
  likedPetIds: number[]
  createdAt: string
  updatedAt: string
}

interface MockComment {
  id: number
  postId: number
  authorPetId: number
  parentId?: number
  content: string
  createdAt: string
}

let posts: MockPost[] = [
  {
    id: 5,
    authorPetId: 2,
    text: '今天天气超好，去公园跑了两圈～',
    photos: [],
    visibility: 'PUBLIC',
    status: 'NORMAL',
    likeCount: 32,
    likedPetIds: [],
    createdAt: '2026-12-28T08:00:00.000Z',
    updatedAt: '2026-12-28T08:00:00.000Z',
  },
  {
    id: 6,
    authorPetId: 1,
    text: '旺财最爱去公园散步',
    photos: [],
    visibility: 'PUBLIC',
    status: 'NORMAL',
    likeCount: 6,
    likedPetIds: [],
    createdAt: '2026-12-28T09:00:00.000Z',
    updatedAt: '2026-12-28T09:00:00.000Z',
  },
]

let comments: MockComment[] = []

function nextPostId(): number {
  return posts.reduce((max, post) => Math.max(max, post.id), 0) + 1
}

function nextCommentId(): number {
  return comments.reduce((max, comment) => Math.max(max, comment.id), 0) + 1
}

function toPostDetail(post: MockPost) {
  return {
    id: post.id,
    authorPetId: post.authorPetId,
    text: post.text,
    photos: post.photos,
    visibility: post.visibility,
    status: post.status,
    likeCount: post.likeCount,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
  }
}

function toCommentVO(comment: MockComment) {
  return {
    id: comment.id,
    postId: comment.postId,
    authorPetId: comment.authorPetId,
    parentId: comment.parentId,
    content: comment.content,
    createdAt: comment.createdAt,
  }
}

/** ---- 品种主数据：种类 → 品种级联下拉（等价真实后端 /api/breeds） ---- */

const MOCK_BREEDS: BreedVO[] = [
  {
    id: 1,
    species: 'DOG',
    groupName: '中型犬',
    name: '威尔士柯基犬',
    alias: '柯基',
    popularity: '高',
  },
  {
    id: 2,
    species: 'DOG',
    groupName: '小型伴侣犬',
    name: '贵宾犬',
    alias: '泰迪、贵妇犬',
    popularity: '高',
  },
  { id: 3, species: 'DOG', groupName: '中型犬', name: '柴犬', alias: '日本柴犬', popularity: '高' },
  {
    id: 4,
    species: 'CAT',
    groupName: '短毛猫',
    name: '英国短毛猫',
    alias: '英短',
    popularity: '高',
  },
  {
    id: 5,
    species: 'CAT',
    groupName: '短毛猫',
    name: '美国短毛猫',
    alias: '美短',
    popularity: '高',
  },
  {
    id: 6,
    species: 'BIRD',
    groupName: '小型鹦鹉',
    name: '虎皮鹦鹉',
    alias: '娇凤',
    popularity: '高',
  },
  { id: 7, species: 'FISH', groupName: '淡水鱼', name: '金鱼', alias: '锦鲫', popularity: '高' },
  {
    id: 8,
    species: 'RABBIT',
    groupName: '小型兔',
    name: '垂耳兔',
    alias: '荷兰垂耳兔',
    popularity: '高',
  },
  { id: 9, species: 'RODENT', groupName: '仓鼠', name: '仓鼠', alias: '金丝熊', popularity: '高' },
  {
    id: 10,
    species: 'TURTLE',
    groupName: '水龟',
    name: '巴西龟',
    alias: '红耳龟',
    popularity: '高',
  },
  { id: 11, species: 'REPTILE', groupName: '蜥蜴', name: '鬃狮蜥', alias: '', popularity: '中' },
  {
    id: 12,
    species: 'AMPHIBIAN',
    groupName: '蛙类',
    name: '角蛙',
    alias: '南美角蛙',
    popularity: '中',
  },
  {
    id: 13,
    species: 'EXOTIC',
    groupName: '有袋类',
    name: '蜜袋鼯',
    alias: '小飞鼠',
    popularity: '中',
  },
]

/** ---- 宠物大厅（S07）：频道 / 信息流 / 订阅 mock ---- */

interface MockChannelSubscription {
  userId: number
  species: Species
  status: 'SUBSCRIBED' | 'UNSUBSCRIBED'
}

const channelSubscriptions: MockChannelSubscription[] = []

const SPECIES_ORDER: readonly Species[] = [
  'DOG',
  'CAT',
  'BIRD',
  'FISH',
  'RABBIT',
  'RODENT',
  'TURTLE',
  'REPTILE',
  'AMPHIBIAN',
  'EXOTIC',
]

const SPECIES_CHANNEL_NAME: Record<Species, string> = {
  DOG: '狗狗频道',
  CAT: '猫猫频道',
  BIRD: '鸟类频道',
  FISH: '鱼类频道',
  RABBIT: '兔兔频道',
  RODENT: '鼠类频道',
  TURTLE: '乌龟频道',
  REPTILE: '爬宠频道',
  AMPHIBIAN: '两栖频道',
  EXOTIC: '异宠频道',
}

function channelName(species: Species): string {
  return SPECIES_CHANNEL_NAME[species]
}

function isSpecies(value: string): value is Species {
  return (SPECIES_ORDER as readonly string[]).includes(value)
}

/** 频道列表：固定推荐/关注 + 按种类派生；defaultVisible=名下宠物种类，subscribed=账号订阅态。 */
function toChannelList(userId: number) {
  const ownedSpecies = new Set(
    pets.filter((pet) => petOwners[pet.id] === userId).map((pet) => pet.species),
  )
  const subscribedSpecies = new Set(
    channelSubscriptions
      .filter((sub) => sub.userId === userId && sub.status === 'SUBSCRIBED')
      .map((sub) => sub.species),
  )
  return [
    { type: 'RECOMMEND', species: null, name: '推荐', defaultVisible: true, subscribed: false },
    { type: 'FOLLOW', species: null, name: '关注', defaultVisible: true, subscribed: false },
    ...SPECIES_ORDER.map((species) => ({
      type: 'SPECIES',
      species,
      name: channelName(species),
      defaultVisible: ownedSpecies.has(species),
      subscribed: subscribedSpecies.has(species),
    })),
  ]
}

function toFeedPosts(authorPetIds: number[], visibilities: MockPost['visibility'][]) {
  return posts
    .filter(
      (post) =>
        post.status === 'NORMAL' &&
        visibilities.includes(post.visibility) &&
        authorPetIds.includes(post.authorPetId),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(toPostDetail)
}

/** ---- 约遛（S09）：邀约 / 报名 / 留言 mock（等价真实后端 walk 子域，供 E2E 自包含） ---- */

interface MockWalkSignup {
  id: number
  petId: number
  status: 'SIGNED' | 'CONFIRMED' | 'WITHDRAWN'
  createdAt: string
}

interface MockWalkMessage {
  id: number
  petId: number
  content: string
  createdAt: string
}

interface MockWalk {
  id: number
  initiatorPetId: number
  dateTime: string
  city: string
  district: string
  location: string
  note?: string
  maxPets: number
  status: string
  signups: MockWalkSignup[]
  messages: MockWalkMessage[]
  checkedInPetIds: number[]
  createdAt: string
  updatedAt: string
}

/** 种子：walk 1 招募中（旺财 id=1/admin）；walk 2 组局成功（球球 id=3/user，window 外）；walk 3 已过期。 */
const walks: MockWalk[] = [
  {
    id: 1,
    initiatorPetId: 1,
    dateTime: '2099-01-01T15:00:00',
    city: '深圳市',
    district: '南山区',
    location: '深圳湾公园',
    note: '周末公园遛狗局',
    maxPets: 5,
    status: 'RECRUITING',
    signups: [],
    messages: [],
    checkedInPetIds: [],
    createdAt: '2026-12-28T08:00:00',
    updatedAt: '2026-12-28T08:00:00',
  },
  {
    id: 2,
    initiatorPetId: 3,
    dateTime: '2099-01-01T15:00:00',
    city: '深圳市',
    district: '南山区',
    location: '莲花山',
    note: '晨跑遛狗 · 工作日',
    maxPets: 5,
    status: 'SUCCESS',
    signups: [{ id: 20, petId: 1, status: 'CONFIRMED', createdAt: '2026-12-28T08:30:00' }],
    messages: [],
    checkedInPetIds: [],
    createdAt: '2026-12-28T07:00:00',
    updatedAt: '2026-12-28T08:30:00',
  },
  {
    id: 3,
    initiatorPetId: 1,
    dateTime: '2026-01-01T15:00:00',
    city: '深圳市',
    district: '南山区',
    location: '人才公园',
    note: '夜跑遛狗局',
    maxPets: 5,
    status: 'EXPIRED',
    signups: [],
    messages: [],
    checkedInPetIds: [],
    createdAt: '2025-12-28T08:00:00',
    updatedAt: '2026-01-01T15:00:00',
  },
]

function nextWalkId(): number {
  return walks.reduce((max, walk) => Math.max(max, walk.id), 0) + 1
}

function nextWalkSignupId(): number {
  return (
    walks.reduce(
      (max, walk) => walk.signups.reduce((m, signup) => Math.max(m, signup.id), max),
      0,
    ) + 1
  )
}

function nextWalkMessageId(): number {
  return (
    walks.reduce(
      (max, walk) => walk.messages.reduce((m, message) => Math.max(m, message.id), max),
      0,
    ) + 1
  )
}

function activeSignupCount(walk: MockWalk): number {
  return walk.signups.filter((signup) => signup.status !== 'WITHDRAWN').length
}

function toWalkSummary(walk: MockWalk) {
  return {
    id: walk.id,
    initiatorPetId: walk.initiatorPetId,
    dateTime: walk.dateTime,
    city: walk.city,
    district: walk.district,
    location: walk.location,
    note: walk.note,
    maxPets: walk.maxPets,
    status: walk.status,
    signupCount: activeSignupCount(walk),
    createdAt: walk.createdAt,
    updatedAt: walk.updatedAt,
    signups: null,
    messages: null,
    checkedInPetIds: null,
  }
}

function toWalkDetail(walk: MockWalk) {
  return {
    ...toWalkSummary(walk),
    signups: walk.signups.map((signup) => ({
      id: signup.id,
      petId: signup.petId,
      status: signup.status,
      createdAt: signup.createdAt,
    })),
    messages: walk.messages.map((message) => ({
      id: message.id,
      petId: message.petId,
      content: message.content,
      createdAt: message.createdAt,
    })),
    checkedInPetIds: walk.checkedInPetIds,
  }
}

export const handlers = [
  http.post('/api/auth/login', async ({ request }) => {
    const body = (await request.json()) as { username?: string; password?: string }
    if (body.username === 'admin' && body.password === '123456') {
      return HttpResponse.json({ code: 0, message: 'ok', data: LOGIN_RESULT })
    }
    if (body.username === 'user' && body.password === '123456') {
      return HttpResponse.json({
        code: 0,
        message: 'ok',
        data: { accessToken: USER_TOKEN, refreshToken: 'mock-refresh-token' },
      })
    }
    return HttpResponse.json(
      { code: 40002, message: '用户名或密码错误', data: null },
      { status: 400 },
    )
  }),

  http.post('/api/auth/refresh', () => {
    return HttpResponse.json({ code: 0, message: 'ok', data: LOGIN_RESULT })
  }),

  http.post('/api/auth/logout', () => {
    return HttpResponse.json({ code: 0, message: 'ok', data: null })
  }),

  http.post('/api/auth/register', async ({ request }) => {
    const body = (await request.json()) as { username?: string }
    if (body.username === 'admin') {
      return HttpResponse.json(
        { code: 40901, message: '用户名已被占用', data: null },
        { status: 409 },
      )
    }
    return HttpResponse.json({ code: 0, message: 'ok', data: null })
  }),

  http.post('/api/files', () => {
    return HttpResponse.json({ code: 0, message: 'ok', data: { url: '/default-avatar.svg' } })
  }),

  http.get('/api/regions', ({ request }) => {
    const url = new URL(request.url)
    const parentCode = url.searchParams.get('parentCode')
    const data = REGIONS.filter((region) =>
      parentCode ? region.parentCode === parentCode : region.parentCode === null,
    ).map(({ code, name }) => ({ code, name }))
    return HttpResponse.json({ code: 0, message: 'ok', data })
  }),

  http.get('/api/auth/profile', ({ request }) => {
    return HttpResponse.json({
      code: 0,
      message: 'ok',
      data: resolveProfile(request.headers.get('Authorization')),
    })
  }),

  http.get('/api/items', async ({ request }) => {
    const url = new URL(request.url)
    const page = Number(url.searchParams.get('page') ?? 1)
    const pageSize = Number(url.searchParams.get('pageSize') ?? 10)
    const keyword = url.searchParams.get('keyword') ?? ''
    const filtered = items.filter((item) => (keyword ? item.name.includes(keyword) : true))
    const start = (page - 1) * pageSize
    const list = filtered.slice(start, start + pageSize)
    await delay(300)
    return HttpResponse.json({
      code: 0,
      message: 'ok',
      data: { list, total: filtered.length, page, pageSize },
    })
  }),

  http.post('/api/items', async ({ request }) => {
    const body = (await request.json()) as ItemPayload
    const item: ItemVO = { id: String(Date.now()), ...body, createdAt: new Date().toISOString() }
    items.unshift(item)
    return HttpResponse.json({ code: 0, message: 'ok', data: item })
  }),

  http.put('/api/items/:id', async ({ request, params }) => {
    const body = (await request.json()) as ItemPayload
    const id = params.id as string
    items = items.map((item) => (item.id === id ? { ...item, ...body } : item))
    return HttpResponse.json({ code: 0, message: 'ok', data: null })
  }),

  http.delete('/api/items/:id', ({ params }) => {
    const id = params.id as string
    items = items.filter((item) => item.id !== id)
    return HttpResponse.json({ code: 0, message: 'ok', data: null })
  }),

  http.post('/api/social/files', () => {
    return HttpResponse.json({ code: 0, message: 'ok', data: { url: '/default-pet.png' } })
  }),

  http.get('/api/pets/mine', ({ request }) => {
    const userId = resolveUserId(request.headers.get('Authorization'))
    return HttpResponse.json({
      code: 0,
      message: 'ok',
      data: pets.filter((pet) => petOwners[pet.id] === userId),
    })
  }),

  http.get('/api/pets/:id', ({ params }) => {
    const pet = pets.find((p) => p.id === Number(params.id))
    if (!pet) {
      return HttpResponse.json({ code: 10003, message: '资源不存在', data: null }, { status: 404 })
    }
    return HttpResponse.json({ code: 0, message: 'ok', data: pet })
  }),

  http.post('/api/pets', async ({ request }) => {
    const body = (await request.json()) as PetPayload
    if (!body.species || !body.nickname?.trim() || !body.avatarUrl) {
      return HttpResponse.json(
        { code: 20001, message: '请补充种类/昵称/头像', data: null },
        { status: 400 },
      )
    }
    const pet: PetVO = {
      id: nextPetId(),
      species: body.species,
      nickname: body.nickname.trim(),
      avatarUrl: body.avatarUrl,
      breed: body.breed,
      gender: body.gender,
      ageValue: body.ageValue,
      ageUnit: body.ageUnit,
      intro: body.intro,
      album: body.album ?? [],
      hobbies: body.hobbies ?? [],
      neuterVaccine: body.neuterVaccine,
      weight: body.weight,
      adoption: body.adoption,
      city: body.city,
      followRequiresApproval: body.followRequiresApproval ?? false,
      status: 'NORMAL',
    }
    pets.unshift(pet)
    petOwners[pet.id] = resolveUserId(request.headers.get('Authorization'))
    return HttpResponse.json({ code: 0, message: 'ok', data: pet })
  }),

  http.put('/api/pets/:id', async ({ request, params }) => {
    const body = (await request.json()) as PetPayload
    const index = pets.findIndex((p) => p.id === Number(params.id))
    if (index < 0) {
      return HttpResponse.json({ code: 10003, message: '资源不存在', data: null }, { status: 404 })
    }
    const prev = pets[index]
    pets[index] = {
      ...prev,
      species: body.species,
      nickname: body.nickname.trim(),
      avatarUrl: body.avatarUrl,
      breed: body.breed,
      gender: body.gender,
      ageValue: body.ageValue,
      ageUnit: body.ageUnit,
      intro: body.intro,
      album: body.album ?? prev.album ?? [],
      hobbies: body.hobbies ?? prev.hobbies ?? [],
      neuterVaccine: body.neuterVaccine ?? prev.neuterVaccine,
      weight: body.weight ?? prev.weight,
      adoption: body.adoption ?? prev.adoption,
      city: body.city ?? prev.city,
      followRequiresApproval: body.followRequiresApproval ?? false,
    }
    return HttpResponse.json({ code: 0, message: 'ok', data: pets[index] })
  }),

  http.delete('/api/pets/:id', ({ request, params }) => {
    const url = new URL(request.url)
    if (url.searchParams.get('current') === 'true') {
      return HttpResponse.json(
        { code: 20007, message: '当前宠物不能删除，请先切换', data: null },
        { status: 409 },
      )
    }
    pets = pets.filter((p) => p.id !== Number(params.id))
    delete petOwners[Number(params.id)]
    return HttpResponse.json({ code: 0, message: 'ok', data: null })
  }),

  http.post('/api/pets/:id/switch', ({ params }) => {
    const pet = pets.find((p) => p.id === Number(params.id))
    if (!pet) {
      return HttpResponse.json({ code: 10003, message: '资源不存在', data: null }, { status: 404 })
    }
    return HttpResponse.json({ code: 0, message: 'ok', data: pet })
  }),

  http.post('/api/blocks', async ({ request }) => {
    const body = (await request.json()) as {
      level?: string
      targetPetId?: number
      targetAccountId?: number
    }
    const blockerId = resolveUserId(request.headers.get('Authorization'))
    const level = body.level === 'ACCOUNT' ? 'ACCOUNT' : body.level === 'PET' ? 'PET' : null
    const conflict = () =>
      HttpResponse.json({ code: 60002, message: '已拉黑或对象不存在', data: null }, { status: 409 })

    if (!level) {
      return HttpResponse.json({ code: 10004, message: '参数错误', data: null }, { status: 400 })
    }

    if (level === 'PET') {
      if (body.targetPetId == null || !pets.some((p) => p.id === body.targetPetId))
        return conflict()
      if (
        blocks.some(
          (b) =>
            b.blockerId === blockerId &&
            b.status === 'ACTIVE' &&
            b.targetPetId === body.targetPetId,
        )
      ) {
        return conflict()
      }
    } else {
      const knownAccountIds = [DEMO_PROFILE.id, NORMAL_PROFILE.id]
      if (body.targetAccountId == null || !knownAccountIds.includes(body.targetAccountId))
        return conflict()
      if (
        blocks.some(
          (b) =>
            b.blockerId === blockerId &&
            b.status === 'ACTIVE' &&
            b.targetAccountId === body.targetAccountId,
        )
      ) {
        return conflict()
      }
    }

    const now = new Date().toISOString()
    const block: MockBlock = {
      id: nextBlockId(),
      blockerId,
      level,
      targetPetId: level === 'PET' ? body.targetPetId : undefined,
      targetAccountId: level === 'ACCOUNT' ? body.targetAccountId : undefined,
      status: 'ACTIVE',
      createdAt: now,
      updatedAt: now,
    }
    blocks.push(block)
    return HttpResponse.json({ code: 0, message: 'ok', data: toBlockVO(block) })
  }),

  http.delete('/api/blocks/:id', ({ request, params }) => {
    const blockerId = resolveUserId(request.headers.get('Authorization'))
    const block = blocks.find((b) => b.id === Number(params.id))
    if (!block) {
      return HttpResponse.json({ code: 10003, message: '资源不存在', data: null }, { status: 404 })
    }
    if (block.blockerId !== blockerId) {
      return HttpResponse.json({ code: 10002, message: '无权限', data: null }, { status: 403 })
    }
    block.status = 'REVOKED'
    block.updatedAt = new Date().toISOString()
    return HttpResponse.json({ code: 0, message: 'ok', data: null })
  }),

  http.post('/api/pets/:id/follow', async ({ request, params }) => {
    const userId = resolveUserId(request.headers.get('Authorization'))
    const targetPetId = Number(params.id)
    const body = (await request.json()) as { petId?: number }
    const followerPetId = body.petId

    if (isPetBlocked(userId, targetPetId)) {
      return HttpResponse.json(
        { code: 40001, message: '无法互动该宠物', data: null },
        { status: 403 },
      )
    }
    const target = pets.find((p) => p.id === targetPetId)
    if (!target) {
      return HttpResponse.json({ code: 10003, message: '资源不存在', data: null }, { status: 404 })
    }
    if (followerPetId == null || petOwners[followerPetId] !== userId) {
      return HttpResponse.json({ code: 10002, message: '无权限', data: null }, { status: 403 })
    }
    if (followerPetId === targetPetId) {
      return HttpResponse.json({ code: 10004, message: '参数错误', data: null }, { status: 400 })
    }

    const requiresApproval = Boolean(target.followRequiresApproval)
    const existing = follows.find(
      (f) => f.followerPetId === followerPetId && f.followingPetId === targetPetId,
    )
    if (existing) {
      // 幂等：PENDING/FOLLOWING 原样返回；REJECTED 再次关注重新生效（不重复通知）。
      if (existing.status === 'REJECTED') {
        existing.status = requiresApproval ? 'PENDING' : 'FOLLOWING'
        existing.updatedAt = new Date().toISOString()
      }
      return HttpResponse.json({ code: 0, message: 'ok', data: toFollowResult(existing) })
    }

    const now = new Date().toISOString()
    const follow: MockFollow = {
      id: nextFollowId(),
      followerPetId,
      followingPetId: targetPetId,
      status: requiresApproval ? 'PENDING' : 'FOLLOWING',
      createdAt: now,
      updatedAt: now,
    }
    follows.push(follow)
    return HttpResponse.json({ code: 0, message: 'ok', data: toFollowResult(follow) })
  }),

  http.delete('/api/pets/:id/follow', ({ request, params }) => {
    const userId = resolveUserId(request.headers.get('Authorization'))
    const targetPetId = Number(params.id)
    const url = new URL(request.url)
    const followerPetId = Number(url.searchParams.get('petId'))

    if (Number.isNaN(followerPetId) || petOwners[followerPetId] !== userId) {
      return HttpResponse.json({ code: 10002, message: '无权限', data: null }, { status: 403 })
    }
    const index = follows.findIndex(
      (f) => f.followerPetId === followerPetId && f.followingPetId === targetPetId,
    )
    if (index < 0) {
      return HttpResponse.json({ code: 10003, message: '资源不存在', data: null }, { status: 404 })
    }
    follows.splice(index, 1)
    return HttpResponse.json({ code: 0, message: 'ok', data: null })
  }),

  http.get('/api/pets/:id/following', ({ params }) => {
    const petId = Number(params.id)
    const list = follows
      .filter((f) => f.followerPetId === petId && f.status === 'FOLLOWING')
      .map((f) => pets.find((p) => p.id === f.followingPetId))
      .filter((p): p is PetVO => Boolean(p))
    return HttpResponse.json({ code: 0, message: 'ok', data: list })
  }),

  http.get('/api/pets/:id/followers', ({ params }) => {
    const petId = Number(params.id)
    const list = follows
      .filter((f) => f.followingPetId === petId && f.status === 'FOLLOWING')
      .map((f) => pets.find((p) => p.id === f.followerPetId))
      .filter((p): p is PetVO => Boolean(p))
    return HttpResponse.json({ code: 0, message: 'ok', data: list })
  }),

  http.get('/api/notifications', ({ request }) => {
    const userId = resolveUserId(request.headers.get('Authorization'))
    const list = notifications
      .filter((n) => n.recipientId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(toNotificationVO)
    return HttpResponse.json({ code: 0, message: 'ok', data: list })
  }),

  http.post('/api/notifications/:id/read', ({ request, params }) => {
    const userId = resolveUserId(request.headers.get('Authorization'))
    const item = notifications.find((n) => n.id === Number(params.id))
    if (!item) {
      return HttpResponse.json({ code: 10003, message: '资源不存在', data: null }, { status: 404 })
    }
    if (item.recipientId !== userId) {
      return HttpResponse.json({ code: 10002, message: '无权限', data: null }, { status: 403 })
    }
    item.read = true
    return HttpResponse.json({ code: 0, message: 'ok', data: toNotificationVO(item) })
  }),

  http.post('/api/follow-requests/:id/approve', () =>
    HttpResponse.json({ code: 0, message: 'ok', data: null }),
  ),

  http.post('/api/follow-requests/:id/reject', () =>
    HttpResponse.json({ code: 0, message: 'ok', data: null }),
  ),

  http.post('/api/posts', async ({ request }) => {
    const body = (await request.json()) as {
      petId?: number
      text?: string
      photos?: string[]
      visibility?: MockPost['visibility']
    }
    const post: MockPost = {
      id: nextPostId(),
      authorPetId: body.petId ?? 1,
      text: body.text,
      photos: body.photos ?? [],
      visibility: body.visibility ?? 'PUBLIC',
      status: 'NORMAL',
      likeCount: 0,
      likedPetIds: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    posts.unshift(post)
    return HttpResponse.json({ code: 0, message: 'ok', data: toPostDetail(post) })
  }),

  http.get('/api/posts/:id', ({ params }) => {
    const post = posts.find((p) => p.id === Number(params.id))
    if (!post) {
      return HttpResponse.json({ code: 10003, message: '资源不存在', data: null }, { status: 404 })
    }
    return HttpResponse.json({ code: 0, message: 'ok', data: toPostDetail(post) })
  }),

  http.delete('/api/posts/:id', ({ params }) => {
    posts = posts.filter((p) => p.id !== Number(params.id))
    return HttpResponse.json({ code: 0, message: 'ok', data: null })
  }),

  http.post('/api/posts/:id/like', async ({ request, params }) => {
    const { petId } = (await request.json()) as { petId: number }
    const post = posts.find((p) => p.id === Number(params.id))
    if (!post) {
      return HttpResponse.json({ code: 10003, message: '资源不存在', data: null }, { status: 404 })
    }
    const index = post.likedPetIds.indexOf(petId)
    if (index >= 0) {
      post.likedPetIds.splice(index, 1)
      post.likeCount -= 1
    } else {
      post.likedPetIds.push(petId)
      post.likeCount += 1
    }
    return HttpResponse.json({
      code: 0,
      message: 'ok',
      data: { liked: index < 0, likeCount: post.likeCount },
    })
  }),

  http.post('/api/posts/:id/comments', async ({ request, params }) => {
    const { petId, content } = (await request.json()) as { petId: number; content: string }
    const post = posts.find((p) => p.id === Number(params.id))
    if (!post) {
      return HttpResponse.json({ code: 10003, message: '资源不存在', data: null }, { status: 404 })
    }
    const comment: MockComment = {
      id: nextCommentId(),
      postId: post.id,
      authorPetId: petId,
      content,
      createdAt: new Date().toISOString(),
    }
    comments.push(comment)
    return HttpResponse.json({ code: 0, message: 'ok', data: toCommentVO(comment) })
  }),

  http.post('/api/comments/:id/reply', async ({ request, params }) => {
    const { petId, content } = (await request.json()) as { petId: number; content: string }
    const parent = comments.find((c) => c.id === Number(params.id))
    if (!parent) {
      return HttpResponse.json({ code: 10003, message: '资源不存在', data: null }, { status: 404 })
    }
    const comment: MockComment = {
      id: nextCommentId(),
      postId: parent.postId,
      authorPetId: petId,
      parentId: parent.id,
      content,
      createdAt: new Date().toISOString(),
    }
    comments.push(comment)
    return HttpResponse.json({ code: 0, message: 'ok', data: toCommentVO(comment) })
  }),

  http.delete('/api/comments/:id', ({ params }) => {
    const id = Number(params.id)
    comments = comments.filter((c) => c.id !== id && c.parentId !== id)
    return HttpResponse.json({ code: 0, message: 'ok', data: null })
  }),

  http.get('/api/channels', ({ request }) => {
    const userId = resolveUserId(request.headers.get('Authorization'))
    return HttpResponse.json({ code: 0, message: 'ok', data: toChannelList(userId) })
  }),

  http.get('/api/feed/follow', ({ request }) => {
    const userId = resolveUserId(request.headers.get('Authorization'))
    const url = new URL(request.url)
    const petId = Number(url.searchParams.get('petId'))
    if (Number.isNaN(petId) || petOwners[petId] !== userId) {
      return HttpResponse.json({ code: 10002, message: '无权限', data: null }, { status: 403 })
    }
    const followingIds = follows
      .filter((f) => f.followerPetId === petId && f.status === 'FOLLOWING')
      .map((f) => f.followingPetId)
    return HttpResponse.json({
      code: 0,
      message: 'ok',
      data: toFeedPosts(followingIds, ['PUBLIC', 'FOLLOWERS']),
    })
  }),

  http.get('/api/feed/channel/:species', ({ params }) => {
    const species = String(params.species).toUpperCase()
    if (!isSpecies(species)) {
      return HttpResponse.json({ code: 10004, message: '参数错误', data: null }, { status: 400 })
    }
    const petIds = pets
      .filter((pet) => pet.species === species && pet.status === 'NORMAL')
      .map((pet) => pet.id)
    return HttpResponse.json({ code: 0, message: 'ok', data: toFeedPosts(petIds, ['PUBLIC']) })
  }),

  http.get('/api/feed/recommend', ({ request }) => {
    const userId = resolveUserId(request.headers.get('Authorization'))
    const data = posts
      .filter(
        (post) =>
          post.status === 'NORMAL' &&
          post.visibility === 'PUBLIC' &&
          !isPetBlocked(userId, post.authorPetId),
      )
      .sort((a, b) => b.likeCount - a.likeCount || b.createdAt.localeCompare(a.createdAt))
      .map(toPostDetail)
    return HttpResponse.json({ code: 0, message: 'ok', data })
  }),

  http.post('/api/channel-subscriptions/:species', ({ request, params }) => {
    const userId = resolveUserId(request.headers.get('Authorization'))
    const species = String(params.species).toUpperCase()
    if (!isSpecies(species)) {
      return HttpResponse.json({ code: 10004, message: '参数错误', data: null }, { status: 400 })
    }
    const existing = channelSubscriptions.find(
      (sub) => sub.userId === userId && sub.species === species,
    )
    if (existing) existing.status = 'SUBSCRIBED'
    else channelSubscriptions.push({ userId, species, status: 'SUBSCRIBED' })
    return HttpResponse.json({ code: 0, message: 'ok', data: null })
  }),

  http.delete('/api/channel-subscriptions/:species', ({ request, params }) => {
    const userId = resolveUserId(request.headers.get('Authorization'))
    const species = String(params.species).toUpperCase()
    if (!isSpecies(species)) {
      return HttpResponse.json({ code: 10004, message: '参数错误', data: null }, { status: 400 })
    }
    const existing = channelSubscriptions.find(
      (sub) => sub.userId === userId && sub.species === species,
    )
    if (existing) existing.status = 'UNSUBSCRIBED'
    return HttpResponse.json({ code: 0, message: 'ok', data: null })
  }),

  http.get('/api/breeds', ({ request }) => {
    const url = new URL(request.url)
    const species = url.searchParams.get('species')
    const list = species ? MOCK_BREEDS.filter((breed) => breed.species === species) : MOCK_BREEDS
    return HttpResponse.json({ code: 0, message: 'ok', data: list })
  }),

  http.get('/api/walks', () => {
    const list = walks.filter((walk) => walk.status !== 'OFFLINE').map(toWalkSummary)
    return HttpResponse.json({ code: 0, message: 'ok', data: list })
  }),

  http.post('/api/walks', async ({ request }) => {
    const userId = resolveUserId(request.headers.get('Authorization'))
    const body = (await request.json()) as {
      petId?: number
      dateTime?: string
      city?: string
      district?: string
      location?: string
      note?: string
      maxPets?: number
    }
    const pet = pets.find((p) => p.id === body.petId)
    if (body.petId == null || !pet || petOwners[body.petId] !== userId) {
      return HttpResponse.json({ code: 10002, message: '无权限', data: null }, { status: 403 })
    }
    if (pet.species !== 'DOG') {
      return HttpResponse.json({ code: 50001, message: '约遛仅限狗', data: null }, { status: 400 })
    }
    if (!body.dateTime || !body.city?.trim() || !body.district?.trim() || !body.location?.trim()) {
      return HttpResponse.json(
        { code: 50008, message: '请填写日期时段与地点', data: null },
        { status: 400 },
      )
    }
    if (body.maxPets != null && body.maxPets > 100) {
      return HttpResponse.json(
        { code: 50002, message: '上限最多 100', data: null },
        { status: 400 },
      )
    }
    const now = new Date().toISOString()
    const walk: MockWalk = {
      id: nextWalkId(),
      initiatorPetId: body.petId,
      dateTime: body.dateTime,
      city: body.city.trim(),
      district: body.district.trim(),
      location: body.location.trim(),
      note: body.note?.trim() || undefined,
      maxPets: body.maxPets ?? 2,
      status: 'RECRUITING',
      signups: [],
      messages: [],
      checkedInPetIds: [],
      createdAt: now,
      updatedAt: now,
    }
    walks.unshift(walk)
    return HttpResponse.json({ code: 0, message: 'ok', data: toWalkSummary(walk) })
  }),

  http.get('/api/walks/:id', ({ params }) => {
    const walk = walks.find((w) => w.id === Number(params.id))
    if (!walk) {
      return HttpResponse.json({ code: 10003, message: '资源不存在', data: null }, { status: 404 })
    }
    return HttpResponse.json({ code: 0, message: 'ok', data: toWalkDetail(walk) })
  }),

  http.post('/api/walks/:id/signups', async ({ request, params }) => {
    const userId = resolveUserId(request.headers.get('Authorization'))
    const { petId } = (await request.json()) as { petId?: number }
    const walk = walks.find((w) => w.id === Number(params.id))
    if (!walk) {
      return HttpResponse.json({ code: 10003, message: '资源不存在', data: null }, { status: 404 })
    }
    if (petId == null || petOwners[petId] !== userId) {
      return HttpResponse.json({ code: 10002, message: '无权限', data: null }, { status: 403 })
    }
    if (walk.status !== 'RECRUITING' && walk.status !== 'PENDING_CONFIRM') {
      return HttpResponse.json(
        { code: 50005, message: '当前状态不可操作', data: null },
        { status: 409 },
      )
    }
    const existing = walk.signups.find((s) => s.petId === petId && s.status !== 'WITHDRAWN')
    if (existing) {
      return HttpResponse.json({
        code: 0,
        message: 'ok',
        data: { id: existing.id, petId, status: existing.status, createdAt: existing.createdAt },
      })
    }
    if (activeSignupCount(walk) >= walk.maxPets) {
      return HttpResponse.json(
        { code: 50003, message: '该邀约已满员', data: null },
        { status: 409 },
      )
    }
    const signup: MockWalkSignup = {
      id: nextWalkSignupId(),
      petId,
      status: 'SIGNED',
      createdAt: new Date().toISOString(),
    }
    walk.signups.push(signup)
    walk.status = 'PENDING_CONFIRM'
    walk.updatedAt = new Date().toISOString()
    return HttpResponse.json({
      code: 0,
      message: 'ok',
      data: { id: signup.id, petId, status: signup.status, createdAt: signup.createdAt },
    })
  }),

  http.post('/api/walks/:id/signups/:signupId/confirm', ({ request, params }) => {
    const userId = resolveUserId(request.headers.get('Authorization'))
    const walk = walks.find((w) => w.id === Number(params.id))
    if (!walk) {
      return HttpResponse.json({ code: 10003, message: '资源不存在', data: null }, { status: 404 })
    }
    if (petOwners[walk.initiatorPetId] !== userId) {
      return HttpResponse.json(
        { code: 50006, message: '仅发起人可操作', data: null },
        { status: 403 },
      )
    }
    const signup = walk.signups.find((s) => s.id === Number(params.signupId))
    if (!signup) {
      return HttpResponse.json({ code: 10003, message: '资源不存在', data: null }, { status: 404 })
    }
    signup.status = 'CONFIRMED'
    walk.status = 'SUCCESS'
    walk.updatedAt = new Date().toISOString()
    return HttpResponse.json({ code: 0, message: 'ok', data: toWalkSummary(walk) })
  }),

  http.delete('/api/walks/:id/signups/:signupId', ({ request, params }) => {
    const userId = resolveUserId(request.headers.get('Authorization'))
    const walk = walks.find((w) => w.id === Number(params.id))
    if (!walk) {
      return HttpResponse.json({ code: 10003, message: '资源不存在', data: null }, { status: 404 })
    }
    const signup = walk.signups.find((s) => s.id === Number(params.signupId))
    if (!signup || petOwners[signup.petId] !== userId) {
      return HttpResponse.json(
        { code: 50007, message: '仅参与者可操作', data: null },
        { status: 403 },
      )
    }
    signup.status = 'WITHDRAWN'
    if (walk.status === 'SUCCESS' || activeSignupCount(walk) === 0) walk.status = 'RECRUITING'
    walk.updatedAt = new Date().toISOString()
    return HttpResponse.json({ code: 0, message: 'ok', data: toWalkSummary(walk) })
  }),

  http.post('/api/walks/:id/checkin', async ({ request, params }) => {
    const userId = resolveUserId(request.headers.get('Authorization'))
    const { petId } = (await request.json()) as { petId?: number }
    const walk = walks.find((w) => w.id === Number(params.id))
    if (!walk) {
      return HttpResponse.json({ code: 10003, message: '资源不存在', data: null }, { status: 404 })
    }
    if (petId == null || petOwners[petId] !== userId) {
      return HttpResponse.json({ code: 10002, message: '无权限', data: null }, { status: 403 })
    }
    const isInitiator = walk.initiatorPetId === petId
    const isConfirmed = walk.signups.some((s) => s.petId === petId && s.status === 'CONFIRMED')
    if (!isInitiator && !isConfirmed) {
      return HttpResponse.json(
        { code: 50007, message: '仅参与者可操作', data: null },
        { status: 403 },
      )
    }
    if (!walk.checkedInPetIds.includes(petId)) walk.checkedInPetIds.push(petId)
    const allChecked =
      walk.checkedInPetIds.includes(walk.initiatorPetId) &&
      walk.signups
        .filter((s) => s.status === 'CONFIRMED')
        .every((s) => walk.checkedInPetIds.includes(s.petId))
    if (allChecked) walk.status = 'FULFILLED'
    walk.updatedAt = new Date().toISOString()
    return HttpResponse.json({ code: 0, message: 'ok', data: toWalkSummary(walk) })
  }),

  http.post('/api/walks/:id/cancel', ({ request, params }) => {
    const userId = resolveUserId(request.headers.get('Authorization'))
    const walk = walks.find((w) => w.id === Number(params.id))
    if (!walk) {
      return HttpResponse.json({ code: 10003, message: '资源不存在', data: null }, { status: 404 })
    }
    if (petOwners[walk.initiatorPetId] !== userId) {
      return HttpResponse.json(
        { code: 50006, message: '仅发起人可操作', data: null },
        { status: 403 },
      )
    }
    walk.status = 'CANCELLED'
    walk.updatedAt = new Date().toISOString()
    return HttpResponse.json({ code: 0, message: 'ok', data: toWalkSummary(walk) })
  }),

  http.post('/api/walks/:id/messages', async ({ request, params }) => {
    const userId = resolveUserId(request.headers.get('Authorization'))
    const { petId, content } = (await request.json()) as { petId?: number; content?: string }
    const walk = walks.find((w) => w.id === Number(params.id))
    if (!walk) {
      return HttpResponse.json({ code: 10003, message: '资源不存在', data: null }, { status: 404 })
    }
    if (petId == null || petOwners[petId] !== userId || !content?.trim()) {
      return HttpResponse.json({ code: 10004, message: '参数错误', data: null }, { status: 400 })
    }
    const message: MockWalkMessage = {
      id: nextWalkMessageId(),
      petId,
      content: content.trim(),
      createdAt: new Date().toISOString(),
    }
    walk.messages.push(message)
    return HttpResponse.json({
      code: 0,
      message: 'ok',
      data: {
        id: message.id,
        petId: message.petId,
        content: message.content,
        createdAt: message.createdAt,
      },
    })
  }),

  http.post('/api/reports', async ({ request }) => {
    const userId = resolveUserId(request.headers.get('Authorization'))
    const body = (await request.json()) as {
      targetType?: string
      targetId?: number
      reason?: string
    }
    if (!['PET', 'POST', 'WALK'].includes(body.targetType ?? '')) {
      return HttpResponse.json(
        { code: 60001, message: '举报对象非法', data: null },
        { status: 400 },
      )
    }
    void userId
    return HttpResponse.json({ code: 0, message: 'ok', data: { id: 1 } })
  }),

  http.get('/api/users/:id', ({ params }) => {
    const id = Number(params.id)
    const user = USERS[id]
    if (!user) {
      return HttpResponse.json({ code: 10003, message: '用户不存在', data: null }, { status: 404 })
    }
    return HttpResponse.json({
      code: 0,
      message: 'ok',
      data: {
        id,
        username: user.username,
        nickname: id === 1 ? '管理员' : '普通用户',
        phone: user.phone,
        provinceCode: '',
        provinceName: '',
        cityCode: '',
        cityName: '',
        districtCode: '',
        districtName: '',
        roles: [],
        status: 'ENABLED',
        createdAt: '2026-01-01T00:00:00',
        updatedAt: '2026-01-01T00:00:00',
      },
    })
  }),

  http.get('/api/admin/pets', ({ request }) => {
    const profile = resolveProfile(request.headers.get('Authorization'))
    if (!profile.permissions.includes('admin:pet:read')) {
      return HttpResponse.json({ code: 70001, message: '无访问权限', data: null }, { status: 403 })
    }
    const url = new URL(request.url)
    const ownerKeyword = url.searchParams.get('ownerKeyword')?.trim()
    const region = url.searchParams.get('region')?.trim()
    const species = url.searchParams.get('species')
    const breed = url.searchParams.get('breed')?.trim()

    let ownerIds: Set<number> | null = null
    if (ownerKeyword) {
      const matched = Object.entries(USERS).filter(
        ([, u]) => u.username === ownerKeyword || u.phone === ownerKeyword,
      )
      if (matched.length === 0) return HttpResponse.json({ code: 0, message: 'ok', data: [] })
      ownerIds = new Set(matched.map(([id]) => Number(id)))
    }

    const data = pets
      .filter((pet) => pet.status !== 'DELETED')
      .filter((pet) => ownerIds == null || ownerIds.has(petOwners[pet.id]))
      .filter((pet) => !species || pet.species === species)
      .filter((pet) => !breed || (pet.breed ?? '').toLowerCase().includes(breed.toLowerCase()))
      .filter((pet) => !region || (pet.city ?? '').toLowerCase().includes(region.toLowerCase()))
      .map((pet) => {
        const ownerId = petOwners[pet.id]
        const owner = USERS[ownerId]
        return { ...pet, ownerId, ownerUsername: owner?.username, ownerPhone: owner?.phone }
      })
    return HttpResponse.json({ code: 0, message: 'ok', data })
  }),

  http.get('/api/admin/walks', ({ request }) => {
    const profile = resolveProfile(request.headers.get('Authorization'))
    if (!profile.permissions.includes('admin:walk:read')) {
      return HttpResponse.json({ code: 70001, message: '无访问权限', data: null }, { status: 403 })
    }
    const url = new URL(request.url)
    const keyword = url.searchParams.get('keyword')?.trim()
    const region = url.searchParams.get('region')?.trim()
    const initiator = url.searchParams.get('initiator')?.trim()
    const status = url.searchParams.get('status')
    const from = url.searchParams.get('from')
    const to = url.searchParams.get('to')

    const petIdsByKeyword = (raw: string | undefined): Set<number> | null => {
      if (!raw) return null
      const matchedOwnerIds = new Set(
        Object.entries(USERS)
          .filter(([, u]) => u.username === raw || u.phone === raw)
          .map(([id]) => Number(id)),
      )
      return new Set(
        Object.entries(petOwners)
          .filter(([, ownerId]) => matchedOwnerIds.has(ownerId))
          .map(([petId]) => Number(petId)),
      )
    }
    const keywordPetIds = petIdsByKeyword(keyword)
    if (keyword && keywordPetIds?.size === 0) {
      return HttpResponse.json({ code: 0, message: 'ok', data: [] })
    }
    const initiatorPetIds = petIdsByKeyword(initiator)

    const data = walks
      .filter((walk) => {
        if (keywordPetIds == null) return true
        if (keywordPetIds.has(walk.initiatorPetId)) return true
        return walk.signups.some((s) => s.status !== 'WITHDRAWN' && keywordPetIds.has(s.petId))
      })
      .filter((walk) => initiatorPetIds == null || initiatorPetIds.has(walk.initiatorPetId))
      .filter((walk) => !status || walk.status === status)
      .filter((walk) => {
        if (!region) return true
        const needle = region.toLowerCase()
        return (
          (walk.city ?? '').toLowerCase().includes(needle) ||
          (walk.district ?? '').toLowerCase().includes(needle)
        )
      })
      .filter((walk) => {
        const dt = new Date(walk.dateTime).getTime()
        if (from && dt < new Date(from).getTime()) return false
        if (to && dt > new Date(to).getTime()) return false
        return true
      })
      .map((walk) => ({
        id: walk.id,
        initiatorPetId: walk.initiatorPetId,
        initiatorOwnerId: petOwners[walk.initiatorPetId] ?? null,
        dateTime: walk.dateTime,
        city: walk.city,
        district: walk.district,
        location: walk.location,
        note: walk.note,
        maxPets: walk.maxPets,
        status: walk.status,
        createdAt: walk.createdAt,
        updatedAt: walk.updatedAt,
      }))
    return HttpResponse.json({ code: 0, message: 'ok', data })
  }),
]
