export interface RoleVO {
  id: number
  code: string
  name: string
  system: boolean
  permissionIds: number[]
}

export interface CreateRolePayload {
  code: string
  name: string
  permissionIds: number[]
}

export interface UpdateRolePayload {
  name: string
  permissionIds: number[]
}
