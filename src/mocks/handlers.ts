import { http, HttpResponse, delay } from 'msw'
import type { ItemPayload, ItemVO } from '@/api/types/item'
import type { LoginResult, UserProfile } from '@/api/types/auth'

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
]
