import type { RouteRecordRaw } from 'vue-router'
import { isDesktop } from '#/platform/environment'
export const fallbackNotFoundRoute: RouteRecordRaw = {
  name: 'FallbackNotFound',
  path: '/:path(.*)*',
  component: () => import('#/views/_core/fallback/not-found.vue'),
  meta: { title: '404', hideInMenu: true, hideInTab: true },
}
export const coreRoutes: RouteRecordRaw[] = [
  ...(isDesktop
    ? [
        {
          name: 'About',
          path: '/standalone/about',
          component: () => import('#/views/about/index.vue'),
          meta: { title: 'teletool.about', hideInMenu: true, hideInTab: true },
        },
      ]
    : []),
  {
    name: 'Root',
    path: '/',
    component: () => import('#/layouts/basic.vue'),
    redirect: '/dashboard',
    meta: { title: 'Root', hideInBreadcrumb: true },
    children: [],
  },
  {
    name: 'Authentication',
    path: '/auth',
    component: () => import('#/layouts/auth.vue'),
    redirect: '/auth/login',
    meta: { title: 'Authentication', hideInTab: true },
    children: [
      {
        name: 'Login',
        path: 'login',
        component: () => import('#/views/_core/authentication/login.vue'),
        meta: { title: 'page.auth.login' },
      },
      {
        name: 'Register',
        path: 'register',
        component: () => import('#/views/_core/authentication/register.vue'),
        meta: { title: 'page.auth.register' },
      },
    ],
  },
]
