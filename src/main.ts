import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import i18n from './plugins/i18n'
import { setupDirectives } from './directives'
import { setupMonitor } from './plugins/monitor'
import './assets/styles/main.css'

async function enableMocking(): Promise<void> {
  if (import.meta.env.DEV && import.meta.env.VITE_USE_MOCK === 'true') {
    const { worker } = await import('./mocks/browser')
    await worker.start({ onUnhandledFrame: 'bypass' })
  }
}

async function bootstrap(): Promise<void> {
  await enableMocking()
  const app = createApp(App)
  app.use(createPinia())
  app.use(router)
  app.use(i18n)
  setupDirectives(app)
  setupMonitor(app)
  app.mount('#app')
}

void bootstrap()
