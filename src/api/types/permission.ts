export interface PermissionVO {
  id: number
  code: string
  name: string
}

export interface CreatePermissionPayload {
  code: string
  name: string
}

export interface UpdatePermissionPayload {
  name: string
}
