import { mount, flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
const api = vi.hoisted(() => ({ load: vi.fn() }))
vi.mock('#/api/services', () => ({ dashboardApi: api }))
vi.mock('#/locales', () => ({ $t: (key: string) => key }))
vi.mock('@vben/preferences', () => ({
  preferences: { app: { locale: 'zh-CN' }, theme: { colorPrimary: '#1677ff' } },
}))
vi.mock('@vben/common-ui', () => ({ Page: { template: '<main><slot /></main>' } }))
vi.mock('@vben/plugins/echarts', () => ({
  EchartsUI: { template: '<div data-chart />' },
  useEcharts: () => ({ renderEcharts: vi.fn() }),
}))
import Dashboard from './index.vue'
import { createDashboardApi } from '#/mocks/dashboard'
describe('dashboard states', () => {
  beforeEach(() => api.load.mockReset())
  it('shows cards, trend and activities for the demo provider', async () => {
    api.load.mockImplementation(createDashboardApi().load)
    const wrapper = mount(Dashboard)
    await flushPromises()
    expect(wrapper.text()).toContain('128')
    expect(wrapper.text()).toContain('teletool.activity')
    expect(wrapper.find('[data-chart]').exists()).toBe(true)
    wrapper.unmount()
  })
  it('shows an empty state and retries failed data without touching identity', async () => {
    api.load
      .mockImplementationOnce(createDashboardApi('error').load)
      .mockImplementationOnce(createDashboardApi('empty').load)
    const wrapper = mount(Dashboard)
    await flushPromises()
    expect(wrapper.text()).toContain('teletool.dashboardFailed')
    await wrapper.get('button').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('teletool.empty')
    expect(wrapper.find('[data-chart]').exists()).toBe(false)
    expect(api.load).toHaveBeenCalledTimes(2)
    wrapper.unmount()
  })
})
