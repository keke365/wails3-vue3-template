import { isDesktop, namespace } from '#/platform/environment'
export interface DeviceStore {
  get<T>(key: string): Promise<T | null>
  set(key: string, value: unknown): Promise<void>
  keys(): Promise<string[]>
  subscribe(listener: (key: string, value: unknown) => void): () => void
}
export function createBrowserStore(storage: Storage, prefix: string): DeviceStore {
  const listeners = new Set<(key: string, value: unknown) => void>()
  window.addEventListener('storage', (event) => {
    if (event.storageArea === storage && event.key?.startsWith(`${prefix}:`)) {
      let value: unknown = null
      try {
        value = JSON.parse(event.newValue ?? 'null')
      } catch {
        /* invalid state is discarded */
      }
      listeners.forEach((fn) => fn(event.key!.slice(prefix.length + 1), value))
    }
  })
  return {
    async get<T>(key: string) {
      try {
        return JSON.parse(storage.getItem(`${prefix}:${key}`) ?? 'null') as T | null
      } catch {
        return null
      }
    },
    async set(key, value) {
      storage.setItem(`${prefix}:${key}`, JSON.stringify(value))
    },
    async keys() {
      return Object.keys(storage)
        .filter((k) => k.startsWith(`${prefix}:`))
        .map((k) => k.slice(prefix.length + 1))
    },
    subscribe(fn) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
  }
}
export function unwrap<T>(
  result: { success: boolean; data?: unknown; error?: { message?: string } | null } | null,
): T {
  if (!result || !result.success)
    throw new Error(result?.error?.message || 'Storage operation failed')
  return result.data as T
}
export async function createDesktopStore(prefix: string): Promise<DeviceStore> {
  const { SettingBinding } = await import('@bindings/myapp2/internal/binding')
  const { Events } = await import('@wailsio/runtime')
  const listeners = new Set<(key: string, value: unknown) => void>()
  const origin = `${Date.now()}-${Math.random()}`
  const state = unwrap<Record<string, string>>(await SettingBinding.GetAll())
  Events.On(
    'teletool:device-change',
    (event: { data: { origin: string; key: string; value: string } }) => {
      const data = event.data
      if (data.origin === origin || !data.key.startsWith(`${prefix}:`)) return
      state[data.key] = data.value
      let value: unknown = null
      try {
        value = JSON.parse(data.value)
      } catch {
        /* invalid state */
      }
      listeners.forEach((fn) => fn(data.key.slice(prefix.length + 1), value))
    },
  )
  return {
    async get<T>(key: string) {
      try {
        return JSON.parse(state[`${prefix}:${key}`] ?? 'null') as T | null
      } catch {
        return null
      }
    },
    async set(key, value) {
      const fullKey = `${prefix}:${key}`
      const encoded = JSON.stringify(value)
      unwrap(await SettingBinding.Save(fullKey, encoded))
      state[fullKey] = encoded
      await Events.Emit('teletool:device-change', {
        origin,
        updateId: `${origin}-${Date.now()}-${Math.random()}`,
        key: fullKey,
        value: encoded,
      })
    },
    async keys() {
      return Object.keys(state)
        .filter((k) => k.startsWith(`${prefix}:`))
        .map((k) => k.slice(prefix.length + 1))
    },
    subscribe(fn) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
  }
}
export let device: DeviceStore
export async function initDevice() {
  device = isDesktop
    ? await createDesktopStore(namespace)
    : createBrowserStore(localStorage, namespace)
  return device
}
