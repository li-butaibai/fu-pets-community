// Shared utility & generic contract types (ambient globals — no import needed).

type Nullable<T> = T | null
type Optional<T> = T | undefined
type Recordable<T = unknown> = Record<string, T>
type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K] }

/** Unified API envelope returned by the backend. */
interface ApiResponse<T = unknown> {
  code: number
  message: string
  data: T
}

/** Standard pagination query params. */
interface PageParams {
  page: number
  pageSize: number
  keyword?: string
}

/** Standard paginated list result. */
interface PageResult<T> {
  list: T[]
  total: number
  page: number
  pageSize: number
}
