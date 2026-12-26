export interface ItemVO {
  id: string
  name: string
  category: string
  price: number
  status: 'active' | 'inactive'
  createdAt: string
}

export interface ItemListParams extends PageParams {
  keyword?: string
}

export interface ItemPayload {
  name: string
  category: string
  price: number
  status: 'active' | 'inactive'
}
