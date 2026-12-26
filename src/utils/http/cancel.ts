import type { AxiosRequestConfig } from 'axios'

const pending = new Map<string, AbortController>()

function buildKey(config: AxiosRequestConfig): string {
  return [config.method ?? 'get', config.url ?? '', JSON.stringify(config.params ?? {})].join('&')
}

/** Register (or replace) a dedupe controller for this request when `dedupe` is enabled. */
export function addPending(config: AxiosRequestConfig): void {
  if (!config.dedupe) return
  removePending(config)
  const controller = new AbortController()
  config.signal = controller.signal
  pending.set(buildKey(config), controller)
}

export function removePending(config: AxiosRequestConfig): void {
  const key = buildKey(config)
  const controller = pending.get(key)
  if (controller) {
    controller.abort()
    pending.delete(key)
  }
}

export function clearPending(): void {
  pending.forEach((controller) => controller.abort())
  pending.clear()
}
