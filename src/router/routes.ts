import type { RouteRecordRaw } from 'vue-router'

export const constantRoutes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/auth/LoginView.vue'),
    meta: { title: 'auth.login', hidden: true },
  },
  {
    path: '/register',
    name: 'Register',
    component: () => import('@/views/auth/RegisterView.vue'),
    meta: { title: 'auth.registerTitle', hidden: true },
  },
  {
    path: '/403',
    name: 'Forbidden',
    component: () => import('@/views/error/ForbiddenView.vue'),
    meta: { title: 'error.forbidden', hidden: true },
  },
  {
    path: '/404',
    name: 'NotFound',
    component: () => import('@/views/error/NotFoundView.vue'),
    meta: { title: 'error.notFound', hidden: true },
  },
]

export const rootRoute: RouteRecordRaw = {
  path: '/',
  name: 'RootLayout',
  component: () => import('@/layouts/DefaultLayout.vue'),
  redirect: '/dashboard',
  children: [
    {
      path: 'dashboard',
      name: 'Dashboard',
      component: () => import('@/views/dashboard/DashboardView.vue'),
      meta: {
        title: 'menu.dashboard',
        icon: 'mdi:view-dashboard',
        requiresAuth: true,
        keepAlive: true,
      },
    },
    {
      path: 'items',
      name: 'Items',
      component: () => import('@/views/items/ItemsView.vue'),
      meta: {
        title: 'menu.items',
        icon: 'mdi:format-list-bulleted',
        requiresAuth: true,
        keepAlive: true,
        permissions: ['item:read'],
      },
    },
    {
      path: 'system',
      name: 'SystemConfig',
      redirect: '/system/users',
      meta: {
        title: 'menu.system',
        icon: 'mdi:cog',
        requiresAuth: true,
      },
      children: [
        {
          path: 'users',
          name: 'Users',
          component: () => import('@/views/users/UsersView.vue'),
          meta: {
            title: 'menu.users',
            icon: 'mdi:account-group',
            requiresAuth: true,
            keepAlive: true,
            permissions: ['user:manage'],
          },
        },
        {
          path: 'perm',
          name: 'PermissionMgmt',
          redirect: '/system/perm/roles',
          meta: {
            title: 'menu.permissionMgmt',
            icon: 'mdi:shield-key',
            requiresAuth: true,
            tabGroup: true,
          },
          children: [
            {
              path: 'roles',
              name: 'Roles',
              component: () => import('@/views/roles/RolesView.vue'),
              meta: {
                title: 'menu.roles',
                requiresAuth: true,
                keepAlive: true,
                permissions: ['role:manage'],
              },
            },
            {
              path: 'permissions',
              name: 'Permissions',
              component: () => import('@/views/permissions/PermissionsView.vue'),
              meta: {
                title: 'menu.permissions',
                requiresAuth: true,
                keepAlive: true,
                permissions: ['permission:manage'],
              },
            },
          ],
        },
      ],
    },
  ],
}

export const catchAllRoute: RouteRecordRaw = {
  path: '/:pathMatch(.*)*',
  name: 'NotFoundCatch',
  redirect: '/404',
}

export const allRoutes: RouteRecordRaw[] = [...constantRoutes, rootRoute, catchAllRoute]
