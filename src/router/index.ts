import { createRouter, createWebHistory } from 'vue-router'
import { allRoutes } from './routes'
import { setupGuards } from './guards'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: allRoutes,
  scrollBehavior: () => ({ top: 0 }),
})

setupGuards(router)

export default router
