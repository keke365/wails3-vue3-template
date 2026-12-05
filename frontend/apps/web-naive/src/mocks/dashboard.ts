import type { DashboardApi, DashboardData } from '#/api/dashboard'
const data: DashboardData = {
  metrics: [
    { key: 'accounts', value: 128, change: '+12%' },
    { key: 'tasks', value: 846, change: '+8%' },
    { key: 'messages', value: 12480, change: '+18%' },
    { key: 'successRate', value: 98.6, change: '+1.2%' },
  ],
  trend: [120, 182, 154, 238, 280, 325, 410],
  activities: [
    { key: 'activity1', time: '09:30' },
    { key: 'activity2', time: '10:15' },
    { key: 'activity3', time: '11:00' },
  ],
}
export function createDashboardApi(mode: 'normal' | 'empty' | 'error' = 'normal'): DashboardApi {
  return {
    async load() {
      if (mode === 'error') throw new Error('dashboardFailed')
      return mode === 'empty' ? { metrics: [], trend: [], activities: [] } : structuredClone(data)
    },
  }
}
export const dashboardApi: DashboardApi = createDashboardApi()
