import 'axios'

declare module 'axios' {
  export interface AxiosRequestConfig {
    /** suppress the automatic error toast for this request */
    silentError?: boolean
    /** deduplicate in-flight requests with the same method/url/params */
    dedupe?: boolean
    /** max retry count for idempotent requests (default 2) */
    retry?: number
  }
}
