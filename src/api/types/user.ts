import type { RoleVO } from './role'

export type UserStatus = 'ENABLED' | 'DISABLED' | 'SOFT_DELETED'

export interface UserVO {
  id: number
  username: string
  nickname: string
  avatar?: string
  phone?: string
  email?: string
  provinceCode: string
  provinceName: string
  cityCode: string
  cityName: string
  districtCode: string
  districtName: string
  roles: RoleVO[]
  status: UserStatus
  createdAt: string
  updatedAt: string
}

export interface UserListParams extends PageParams {
  keyword?: string
}

export interface CreateUserPayload {
  username: string
  password: string
  nickname: string
  avatar?: string
  phone?: string
  email?: string
  provinceCode: string
  cityCode: string
  districtCode: string
  roleIds: number[]
}

export interface UpdateUserPayload {
  nickname: string
  avatar?: string
  phone?: string
  email?: string
  provinceCode: string
  cityCode: string
  districtCode: string
  roleIds: number[]
}

export interface ResetPasswordPayload {
  newPassword: string
}
