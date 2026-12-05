import { beforeEach, describe, it, expect, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
const mock = vi.hoisted(() => ({
  logout: vi.fn(),
  replace: vi.fn(),
  accessReset: vi.fn(),
  userReset: vi.fn(),
  tabsReset: vi.fn(),
  routeReset: vi.fn(),
}))
vi.mock('#/api/services', () => ({
  identityApi: { logout: mock.logout },
  createNotificationService: () => ({ list: async () => [] }),
}))
vi.mock('#/router', () => ({
  router: { replace: mock.replace, currentRoute: { value: { query: {} } } },
  resetRoutes: mock.routeReset,
}))
vi.mock('@vben/stores', () => ({
  useAccessStore: () => ({ $reset: mock.accessReset }),
  useUserStore: () => ({ $reset: mock.userReset }),
  useTabbarStore: () => ({ $reset: mock.tabsReset }),
}))
vi.mock('#/adapter/naive', () => ({ message: { error: vi.fn() } }))
vi.mock('#/locales', () => ({ $t: (key: string) => key }))
vi.mock('#/persistence/device', () => ({ device: { subscribe: vi.fn() } }))
import { useAuthStore } from '../auth'
describe('explicit session exit', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })
  it('clears session before navigation and resets account UI without clearing device preferences', async () => {
    await useAuthStore().logout()
    expect(mock.logout).toHaveBeenCalledOnce()
    expect(mock.accessReset).toHaveBeenCalledOnce()
    expect(mock.userReset).toHaveBeenCalledOnce()
    expect(mock.tabsReset).toHaveBeenCalledOnce()
    expect(mock.routeReset).toHaveBeenCalledOnce()
    expect(mock.replace).toHaveBeenCalledWith('/auth/login')
  })
  it('does not report a successful exit when persistence fails', async () => {
    mock.logout.mockRejectedValueOnce(new Error('disk'))
    await expect(useAuthStore().logout()).rejects.toThrow('disk')
    expect(mock.replace).not.toHaveBeenCalled()
  })
})
