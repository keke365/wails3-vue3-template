import { describe, it, expect } from 'vitest'
import { createDashboardApi } from './dashboard'
import { createNotificationApi } from './notifications'
describe('demo providers', () => {
  it('returns deterministic, independent dashboard DTOs with empty and error outcomes', async () => {
    const api = createDashboardApi()
    const first = await api.load()
    expect(first.metrics).toHaveLength(4)
    first.trend[0] = 999
    expect((await api.load()).trend[0]).toBe(120)
    expect((await createDashboardApi('empty').load()).metrics).toEqual([])
    await expect(createDashboardApi('error').load()).rejects.toThrow('dashboardFailed')
  })
  it('reads one or all notifications, removes and clears', async () => {
    const api = createNotificationApi()
    expect((await api.read(1)).find((n) => n.id === 1)?.isRead).toBe(true)
    expect((await api.read()).every((n) => n.isRead)).toBe(true)
    expect(await api.remove(2)).toHaveLength(2)
    expect(await api.clear()).toEqual([])
    expect(await api.list()).toEqual([])
  })
})
