import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
const mocks = vi.hoisted(() => ({ autostart: vi.fn(), error: vi.fn() }))
vi.mock('#/platform/environment', () => ({ isDesktop: true }))
vi.mock('#/platform/window', () => ({ autostart: mocks.autostart }))
vi.mock('#/adapter/naive', () => ({ message: { error: mocks.error } }))
vi.mock('#/locales', () => ({ $t: (key: string) => key }))
vi.mock('@vben/common-ui', () => ({ Page: { template: '<main><slot /></main>' } }))
vi.mock('@vben/layouts', () => ({ Preferences: { template: '<div />' } }))
import Settings from './index.vue'
describe('OS autostart state', () => {
  it('re-queries the actual state after a failed change', async () => {
    mocks.autostart
      .mockResolvedValueOnce(true)
      .mockRejectedValueOnce(new Error('denied'))
      .mockResolvedValueOnce(true)
    const wrapper = mount(Settings)
    await flushPromises()
    expect(wrapper.get('[role=switch]').attributes('aria-checked')).toBe('true')
    await wrapper.get('[role=switch]').trigger('click')
    await flushPromises()
    expect(mocks.autostart).toHaveBeenNthCalledWith(2, false)
    expect(mocks.error).toHaveBeenCalledWith('teletool.autostartFailed')
    expect(wrapper.get('[role=switch]').attributes('aria-checked')).toBe('true')
    wrapper.unmount()
  })
})
