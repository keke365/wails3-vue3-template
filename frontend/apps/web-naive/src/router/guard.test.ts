import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter, type RouteRecordRaw } from 'vue-router'
const state = vi.hoisted(() => ({
  access: { accessToken: null as string | null, isAccessChecked: true },
  user: { userInfo: { roles: ['user'], homePath: '/dashboard' } },
}))
vi.mock('@vben/preferences', () => ({
  preferences: { app: { defaultHomePath: '/dashboard' }, transition: { progress: false } },
}))
vi.mock('@vben/stores', () => ({
  useAccessStore: () => state.access,
  useUserStore: () => state.user,
}))
vi.mock('@vben/utils', () => ({ startProgress: vi.fn(), stopProgress: vi.fn() }))
vi.mock('#/store', () => ({ useAuthStore: () => ({}) }))
vi.mock('#/router/routes', () => ({ accessRoutes: [] }))
vi.mock('./access', () => ({ generateAccess: vi.fn() }))
import { createRouterGuard } from './guard'
import { coreRoutes, fallbackNotFoundRoute } from './routes/core'
import pages from './routes/modules/teletool'
const component = { template: '<div />' }
function makeRouter() {
  const records = [...coreRoutes, ...pages, fallbackNotFoundRoute].map((route) => ({
    ...route,
    component,
    children: route.children?.map((child) => ({ ...child, component })),
  }))
  const router = createRouter({
    history: createMemoryHistory(),
    routes: records as RouteRecordRaw[],
  })
  createRouterGuard(router)
  return router
}
describe('Web access routes', () => {
  beforeEach(() => {
    state.access.accessToken = null
  })
  it('guards direct profile access and restores the requested page after login', async () => {
    const router = makeRouter()
    await router.push('/profile')
    expect(router.currentRoute.value.path).toBe('/auth/login')
    expect(router.currentRoute.value.query.redirect).toBe('%2Fprofile')
    state.access.accessToken = 'local-session'
    await router.push('/profile')
    expect(router.currentRoute.value.name).toBe('Profile')
    state.access.accessToken = null
    await router.push('/dashboard')
    expect(router.currentRoute.value.name).toBe('Login')
  })
  it('keeps registration public and rejects removed or desktop-only routes', async () => {
    const router = makeRouter()
    await router.push('/auth/register')
    expect(router.currentRoute.value.name).toBe('Register')
    state.access.accessToken = 'local-session'
    for (const path of ['/users', '/demo', '/demo/clipboard', '/standalone/about']) {
      await router.push(path)
      expect(router.currentRoute.value.name).toBe('FallbackNotFound')
    }
  })
})
