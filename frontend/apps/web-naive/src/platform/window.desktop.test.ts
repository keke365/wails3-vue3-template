import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => {
  const state = { fullscreen: false, maximized: false }
  const listeners = new Map<string, () => void>()
  return {
    state,
    listeners,
    error: vi.fn(),
    Window: {
      Name: vi.fn(async () => 'main'),
      IsFullscreen: vi.fn(async () => state.fullscreen),
      IsMaximised: vi.fn(async () => state.maximized),
      Fullscreen: vi.fn(async () => {
        setTimeout(() => {
          state.fullscreen = true
          state.maximized = false
        }, 100)
      }),
      UnFullscreen: vi.fn(async () => {
        setTimeout(() => {
          state.fullscreen = false
          state.maximized = false
        }, 100)
      }),
      Maximise: vi.fn(async () => {
        if (!state.fullscreen) state.maximized = true
      }),
      ToggleMaximise: vi.fn(async () => {
        state.maximized = !state.maximized
        listeners.get('common:WindowUnMaximise')?.()
      }),
    },
  }
})
vi.mock('./environment', () => ({ isDesktop: true }))
vi.mock('@wailsio/runtime', () => ({
  Window: mocks.Window,
  Events: {
    On: (name: string, callback: () => void) => mocks.listeners.set(name, callback),
  },
}))
vi.mock('#/persistence/device', () => ({ unwrap: (value: unknown) => value }))
vi.mock('#/adapter/naive', () => ({ message: { error: mocks.error } }))
vi.mock('#/locales', () => ({ $t: (key: string) => key }))

describe('desktop window transitions', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.clearAllMocks()
    vi.useFakeTimers()
    mocks.listeners.clear()
    mocks.state.fullscreen = false
    mocks.state.maximized = false
  })

  afterEach(() => vi.useRealTimers())

  it('waits for native fullscreen before resolving and ignores repeated clicks in flight', async () => {
    const window = await import('./window')
    const entering = window.toggleFullscreen()
    const duplicate = window.toggleFullscreen()
    await vi.runAllTimersAsync()
    await Promise.all([entering, duplicate])
    expect(mocks.Window.Fullscreen).toHaveBeenCalledTimes(1)
    expect(window.fullscreen.value).toBe(true)

    const exiting = window.toggleFullscreen()
    await vi.runAllTimersAsync()
    await exiting
    expect(window.fullscreen.value).toBe(false)
    expect(window.maximized.value).toBe(false)
  })

  it('restores maximization only after the native fullscreen exit completes', async () => {
    mocks.state.maximized = true
    const window = await import('./window')
    const entering = window.toggleFullscreen()
    await vi.runAllTimersAsync()
    await entering

    const exiting = window.toggleFullscreen()
    await vi.runAllTimersAsync()
    await exiting
    expect(mocks.state.fullscreen).toBe(false)
    expect(mocks.state.maximized).toBe(true)
    expect(window.fullscreen.value).toBe(false)
    expect(window.maximized.value).toBe(true)
    expect(mocks.error).not.toHaveBeenCalled()
  })

  it('leaves fullscreen through the titlebar restore without toggling maximization inside fullscreen', async () => {
    const window = await import('./window')
    const entering = window.toggleFullscreen()
    await vi.runAllTimersAsync()
    await entering

    const restoring = window.maximize()
    await vi.runAllTimersAsync()
    await restoring
    expect(mocks.state.fullscreen).toBe(false)
    expect(mocks.state.maximized).toBe(false)
    expect(mocks.Window.ToggleMaximise).not.toHaveBeenCalled()
  })

  it('reports a refused native transition and allows a subsequent attempt', async () => {
    mocks.Window.Fullscreen.mockRejectedValueOnce(new Error('refused'))
    const window = await import('./window')
    await window.toggleFullscreen()
    expect(mocks.error).toHaveBeenCalledWith('teletool.fullscreenFailed')
    expect(window.fullscreen.value).toBe(false)

    const entering = window.toggleFullscreen()
    await vi.runAllTimersAsync()
    await entering
    expect(window.fullscreen.value).toBe(true)
  })

  it('times out an unconfirmed transition and releases the switch', async () => {
    mocks.Window.Fullscreen.mockImplementationOnce(async () => {})
    const window = await import('./window')
    const stuck = window.toggleFullscreen()
    await vi.runAllTimersAsync()
    await stuck
    expect(mocks.error).toHaveBeenCalledWith('teletool.fullscreenFailed')
    expect(window.fullscreen.value).toBe(false)

    const entering = window.toggleFullscreen()
    await vi.runAllTimersAsync()
    await entering
    expect(window.fullscreen.value).toBe(true)
  })

  it('synchronizes native unmaximise events', async () => {
    mocks.state.maximized = true
    const window = await import('./window')
    await window.initializeWindow()
    mocks.state.maximized = false
    mocks.listeners.get('common:WindowUnMaximise')?.()
    await vi.runAllTimersAsync()
    expect(window.maximized.value).toBe(false)
  })
})
