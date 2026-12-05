import { beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('./environment', () => ({ isDesktop: false }))
const mocks = vi.hoisted(() => ({ error: vi.fn(), native: vi.fn() }))
vi.mock('@wailsio/runtime', () => {
  mocks.native()
  return {}
})
vi.mock('#/adapter/naive', () => ({ message: { error: mocks.error } }))
vi.mock('#/locales', () => ({ $t: (key: string) => key }))
import {
  initializeWindow,
  toggleFullscreen,
  fullscreen,
  maximize,
  minimize,
  hide,
  autostart,
  nativeLanguage,
} from './window'
describe('browser platform boundary', () => {
  beforeEach(() => vi.clearAllMocks())
  it('tracks browser fullscreen, handles refusal, and does not call native APIs', async () => {
    await initializeWindow()
    await maximize()
    await minimize()
    await hide()
    await nativeLanguage('en-US')
    await expect(autostart(true)).rejects.toThrow('desktopOnly')
    expect(mocks.native).not.toHaveBeenCalled()
    Object.defineProperty(document.documentElement, 'requestFullscreen', {
      configurable: true,
      value: vi.fn(async () => {
        throw new Error('refused')
      }),
    })
    await toggleFullscreen()
    expect(mocks.error).toHaveBeenCalledWith('teletool.fullscreenFailed')
    Object.defineProperty(document, 'fullscreenElement', {
      configurable: true,
      value: document.documentElement,
    })
    document.dispatchEvent(new Event('fullscreenchange'))
    expect(fullscreen.value).toBe(true)
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: null })
    document.dispatchEvent(new Event('fullscreenchange'))
    expect(fullscreen.value).toBe(false)
  })
})
