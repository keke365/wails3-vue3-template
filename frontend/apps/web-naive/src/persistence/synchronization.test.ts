import { describe, it, expect, vi } from 'vitest'
import type { DeviceStore } from './device'
const baseline = vi.hoisted(() => ({
  app: { locale: 'zh-CN', isMobile: false },
  theme: { mode: 'dark' },
  sidebar: { collapsed: false },
}))
vi.mock('@vben/preferences', () => ({
  preferencesManager: { getInitialPreferences: () => baseline },
  updatePreferences: vi.fn(),
  updateCustomPreferences: vi.fn(),
}))
import { preferenceStorage } from './preferences'
function windows() {
  const values = new Map<string, unknown>()
  const listeners: ((key: string, value: unknown) => void)[][] = []
  let writes = 0
  const create = (): DeviceStore => {
    const own: ((key: string, value: unknown) => void)[] = []
    listeners.push(own)
    return {
      get: async <T>(key: string) => (values.get(key) ?? null) as T | null,
      keys: async () => [...values.keys()],
      set: async (key, value) => {
        writes++
        values.set(key, value)
        for (const other of listeners) if (other !== own) for (const fn of other) fn(key, value)
      },
      subscribe: (fn) => {
        own.push(fn)
        return () => own.splice(own.indexOf(fn), 1)
      },
    }
  }
  return { values, create, writes: () => writes }
}
describe('preference persistence integration', () => {
  it('migrates once, preserves old keys and newer choices across restart', async () => {
    const bus = windows(),
      device = bus.create()
    bus.values.set('appearance:preferences:theme.mode', 'light')
    bus.values.set('identity:session', { id: 'retained' })
    const old = vi.fn(async () => ({
      theme: 'dark',
      language: 'en',
      zoom: '175',
      isSidebarCollapsed: 'true',
    }))
    const a = await preferenceStorage(device, true, old)
    expect(await a.getItem('preferences')).toEqual({
      theme: { mode: 'light' },
      app: { locale: 'en-US' },
      sidebar: { collapsed: true },
    })
    expect(await a.getItem('preferences-custom')).toEqual({ zoom: 175 })
    await preferenceStorage(bus.create(), true, old)
    expect(old).toHaveBeenCalledOnce()
    expect(bus.values.get('identity:session')).toEqual({ id: 'retained' })
  })
  it('merges independent window changes without rewriting remote fields or broadcasting echoes', async () => {
    const bus = windows()
    const a = await preferenceStorage(bus.create(), false),
      b = await preferenceStorage(bus.create(), false)
    await a.setItem('preferences', baseline)
    await b.setItem('preferences', baseline)
    const before = bus.writes()
    await Promise.all([
      a.setItem('preferences', { ...baseline, theme: { mode: 'light' } }),
      b.setItem('preferences', { ...baseline, app: { locale: 'en-US', isMobile: false } }),
    ])
    expect(bus.writes() - before).toBe(2)
    expect(await a.getItem('preferences')).toEqual({
      theme: { mode: 'light' },
      app: { locale: 'en-US' },
      sidebar: { collapsed: false },
    })
    expect(await b.getItem('preferences')).toEqual(await a.getItem('preferences'))
  })
  it('drops corrupted fields and limits cache removal to appearance', async () => {
    const bus = windows()
    bus.values.set('appearance:preferences:theme.mode', 'broken')
    bus.values.set('appearance:preferences:app.locale', 'en-US')
    bus.values.set('identity:session', { id: 'keep' })
    bus.values.set('system:autostart', true)
    const storage = await preferenceStorage(bus.create(), false)
    expect(await storage.getItem('preferences')).toEqual({ app: { locale: 'en-US' } })
    await storage.setItem('preferences', baseline)
    await storage.removeItem('preferences')
    expect(bus.values.get('identity:session')).toEqual({ id: 'keep' })
    expect(bus.values.get('system:autostart')).toBe(true)
  })
})
