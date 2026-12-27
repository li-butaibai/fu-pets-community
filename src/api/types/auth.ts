export interface LoginPayload {
  username: string
  password: string
}

export interface RegisterPayload {
  username: string
  password: string
  nickname: string
  avatar: string
  phone: string
  email?: string
  provinceCode: string
  cityCode: string
  districtCode: string
}

export interface LoginResult {
  accessToken: string
  refreshToken: string
}

export interface UserProfile {
  id: number
  username: string
  nickname: string
  avatar?: string
  roles: string[]
  permissions: string[]
}
