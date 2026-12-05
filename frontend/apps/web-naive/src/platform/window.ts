import { ref } from 'vue'
import { isDesktop } from './environment'
import { unwrap } from '#/persistence/device'
export const fullscreen = ref(false)
export const maximized = ref(false)
export const fixedWindow = ref(false)
let wasMaximized = false
let fullscreenTransition: Promise<void> | undefined
let stateRevision = 0

// Native window calls acknowledge the request before the window manager finishes it.
async function waitForWindowState(read: () => Promise<boolean>, expected: boolean) {
  for (let attempt = 0; attempt < 100; attempt++) {
    if ((await read()) === expected) return
    await new Promise((resolve) => window.setTimeout(resolve, 50))
  }
  throw new Error('Native window state transition timed out')
}

export async function syncWindowState() {
  if (isDesktop) {
    const { Window } = await import('@wailsio/runtime')
    const revision = ++stateRevision
    const [isFullscreen, isMaximized] = await Promise.all([
      Window.IsFullscreen(),
      Window.IsMaximised(),
    ])
    if (revision !== stateRevision) return
    fullscreen.value = isFullscreen
    maximized.value = isMaximized
  } else fullscreen.value = !!document.fullscreenElement
}
export async function initializeWindow() {
  if (isDesktop) {
    const { Events, Window } = await import('@wailsio/runtime')
    fixedWindow.value = (await Window.Name()) === 'about'
    for (const event of [
      'common:WindowFullscreen',
      'common:WindowUnFullscreen',
      'common:WindowMaximise',
      'common:WindowUnMaximise',
      'common:WindowRestore',
      'common:WindowDidResize',
    ])
      Events.On(event, () => {
        void syncWindowState()
      })
  } else
    document.addEventListener('fullscreenchange', () => {
      void syncWindowState()
    })
  window.addEventListener('focus', () => {
    void syncWindowState()
  })
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isDesktop && fullscreen.value) void toggleFullscreen()
  })
  await syncWindowState()
}
export function toggleFullscreen() {
  if (!fullscreenTransition) {
    fullscreenTransition = changeFullscreen().finally(() => {
      fullscreenTransition = undefined
    })
  }
  return fullscreenTransition
}

async function changeFullscreen() {
  try {
    if (isDesktop) {
      const { Window } = await import('@wailsio/runtime')
      if (await Window.IsFullscreen()) {
        await Window.UnFullscreen()
        await waitForWindowState(() => Window.IsFullscreen(), false)
        // Linux unfullscreen also unmaximises. Restore only after that transition finishes.
        if (wasMaximized) {
          await Window.Maximise()
          await waitForWindowState(() => Window.IsMaximised(), true)
        }
      } else {
        wasMaximized = await Window.IsMaximised()
        await Window.Fullscreen()
        await waitForWindowState(() => Window.IsFullscreen(), true)
      }
    } else if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
    await syncWindowState()
  } catch {
    await syncWindowState().catch(() => {})
    const { message } = await import('#/adapter/naive')
    const { $t } = await import('#/locales')
    message.error($t('teletool.fullscreenFailed'))
  }
}
export async function minimize() {
  if (isDesktop) {
    const { Window } = await import('@wailsio/runtime')
    await Window.Minimise()
  }
}
export async function maximize() {
  if (isDesktop) {
    const { Window } = await import('@wailsio/runtime')
    if (fullscreenTransition) await fullscreenTransition
    if (await Window.IsFullscreen()) {
      await toggleFullscreen()
      return
    }
    const wasMaximized = await Window.IsMaximised()
    await Window.ToggleMaximise()
    await waitForWindowState(() => Window.IsMaximised(), !wasMaximized)
    await syncWindowState()
  }
}
export async function hide() {
  if (isDesktop) {
    const { Window } = await import('@wailsio/runtime')
    await Window.Hide()
  }
}
export async function autostart(enabled?: boolean) {
  if (!isDesktop) throw new Error('desktopOnly')
  const { SystemBinding } = await import('@bindings/myapp2/internal/binding')
  if (enabled !== undefined) unwrap(await SystemBinding.SetAutostart(enabled))
  return unwrap<boolean>(await SystemBinding.IsAutostartEnabled())
}
export async function nativeLanguage(language: string) {
  if (!isDesktop) return
  const { NotificationBinding } = await import('@bindings/myapp2/internal/binding')
  const { Events } = await import('@wailsio/runtime')
  unwrap(await NotificationBinding.SetLanguage(language))
  await Events.Emit('app:settings-changed', { key: 'language', value: language })
}

export async function showMainWindow() {
  if (!isDesktop) return
  const { Window } = await import('@wailsio/runtime')
  const main = Window.Get('main')
  await main.UnMinimise()
  await main.Show()
  await main.Focus()
}
