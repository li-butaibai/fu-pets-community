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
  redirect: '/hall',
  children: [
    {
      path: 'hall',
      name: 'Hall',
      component: () => import('@/views/hall/HallView.vue'),
      meta: {
        title: 'menu.hall',
        icon: 'mdi:home-variant',
        requiresAuth: true,
        keepAlive: true,
        permissions: ['hall:read'],
      },
    },
    {
      path: 'walk',
      name: 'Walk',
      component: () => import('@/views/walk/WalkView.vue'),
      meta: {
        title: 'menu.walk',
        icon: 'mdi:dog',
        requiresAuth: true,
        permissions: ['walk:read'],
      },
    },
    {
      path: 'walk/create',
      name: 'WalkCreate',
      component: () => import('@/views/walk/WalkCreateView.vue'),
      meta: {
        title: 'menu.walkCreate',
        requiresAuth: true,
        hidden: true,
        permissions: ['walk:read'],
      },
    },
    {
      path: 'walk/:id',
      name: 'WalkDetail',
      component: () => import('@/views/walk/WalkDetailView.vue'),
      meta: {
        title: 'menu.walkDetail',
        requiresAuth: true,
        hidden: true,
        permissions: ['walk:read'],
      },
    },
    {
      path: 'me',
      name: 'Me',
      component: () => import('@/views/me/MeView.vue'),
      meta: {
        title: 'menu.me',
        icon: 'mdi:account',
        requiresAuth: true,
        keepAlive: true,
        permissions: ['me:read'],
      },
    },
    {
      path: 'me/following',
      name: 'MyFollowing',
      component: () => import('@/views/follow/FollowListView.vue'),
      props: { mode: 'following' },
      meta: {
        title: 'menu.myFollowing',
        requiresAuth: true,
        hidden: true,
        permissions: ['me:read'],
      },
    },
    {
      path: 'me/followers',
      name: 'MyFollowers',
      component: () => import('@/views/follow/FollowListView.vue'),
      props: { mode: 'followers' },
      meta: {
        title: 'menu.myFollowers',
        requiresAuth: true,
        hidden: true,
        permissions: ['me:read'],
      },
    },
    {
      path: 'pets/new',
      name: 'PetCreate',
      component: () => import('@/views/pet/PetFormView.vue'),
      meta: { title: 'menu.addPet', requiresAuth: true, hidden: true },
    },
    {
      path: 'pets/:id/edit',
      name: 'PetEdit',
      component: () => import('@/views/pet/PetFormView.vue'),
      meta: { title: 'menu.editPet', requiresAuth: true, hidden: true },
    },
    {
      path: 'pets/:id',
      name: 'PetProfile',
      component: () => import('@/views/pet/PetProfileView.vue'),
      meta: { title: 'menu.petProfile', requiresAuth: true, hidden: true },
    },
    {
      path: 'publish',
      name: 'Publish',
      component: () => import('@/views/publish/PublishView.vue'),
      meta: { title: 'menu.publish', requiresAuth: true, hidden: true },
    },
    {
      path: 'posts/:id',
      name: 'PostDetail',
      component: () => import('@/views/post/PostDetailView.vue'),
      meta: { title: 'menu.postDetail', requiresAuth: true, hidden: true },
    },
    {
      path: 'notifications',
      name: 'Notifications',
      component: () => import('@/views/notification/NotificationsView.vue'),
      meta: { title: 'menu.notifications', requiresAuth: true, hidden: true },
    },
    {
      path: 'admin',
      name: 'Admin',
      redirect: '/admin/pets',
      meta: {
        title: 'menu.admin',
        icon: 'mdi:shield-account',
        group: 'menu.adminGroup',
        requiresAuth: true,
      },
      children: [
        {
          path: 'pets',
          name: 'AdminPets',
          component: () => import('@/views/admin/AdminPetsView.vue'),
          meta: {
            title: 'menu.adminPets',
            requiresAuth: true,
            keepAlive: true,
            permissions: ['admin:pet:read'],
          },
        },
        {
          path: 'walks',
          name: 'AdminWalks',
          component: () => import('@/views/admin/AdminWalksView.vue'),
          meta: {
            title: 'menu.adminWalks',
            requiresAuth: true,
            keepAlive: true,
            permissions: ['admin:walk:read'],
          },
        },
      ],
    },
    {
      path: 'system',
      name: 'SystemConfig',
      redirect: '/system/users',
      meta: {
        title: 'menu.system',
        icon: 'mdi:cog',
        group: 'menu.adminGroup',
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
