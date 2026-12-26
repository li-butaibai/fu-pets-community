import type { App } from 'vue'

export interface ErrorContext {
  source?: string
  info?: string
  component?: string
  [key: string]: unknown
}

export function reportError(error: unknown, context: ErrorContext = {}): void {
  const dsn = import.meta.env.VITE_SENTRY_DSN
  if (dsn) {
    // Drop-in Sentry hook: teams can replace this block with @sentry/vue / @sentry/browser
    // and reuse the same reportError(error, context) call sites unchanged.
  }
  if (import.meta.env.DEV) {
    console.error('[monitor]', error, context)
  }
}

export function trackEvent(eventName: string, payload?: Record<string, unknown>): void {
  if (import.meta.env.DEV) {
    console.info('[track]', eventName, payload ?? {})
  }
}

export function setupMonitor(app: App): void {
  app.config.errorHandler = (err, instance, info) => {
    reportError(err, { source: 'vue', info, component: instance?.$options?.name })
  }
  window.addEventListener('error', (event) => {
    reportError(event.error ?? event.message, { source: 'window' })
  })
  window.addEventListener('unhandledrejection', (event) => {
    reportError(event.reason, { source: 'unhandledrejection' })
  })
}
