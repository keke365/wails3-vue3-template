import { preferencesManager, updateCustomPreferences, updatePreferences } from '@vben/preferences'
import { isDesktop } from '#/platform/environment'
import { device, unwrap } from './device'
import type { DeviceStore } from './device'
type Tree = Record<string, any>
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value))
export function flatten(value: Tree, prefix = ''): Tree {
  const result: Tree = {}
  for (const [key, item] of Object.entries(value)) {
    const path = prefix ? `${prefix}.${key}` : key
    if (item && typeof item === 'object' && !Array.isArray(item))
      Object.assign(result, flatten(item, path))
    else result[path] = item
  }
  return result
}
function expand(fields: Tree): Tree {
  const result: Tree = {}
  for (const [path, value] of Object.entries(fields)) {
    if (
      value === null ||
      path.split('.').some((k) => ['__proto__', 'constructor', 'prototype'].includes(k))
    )
      continue
    const parts = path.split('.')
    let node = result
    for (const part of parts.slice(0, -1)) node = node[part] ??= {}
    node[parts.at(-1)!] = value
  }
  return result
}
const enums: Record<string, string[]> = {
  'theme.mode': ['dark', 'light', 'auto'],
  'app.locale': ['zh-CN', 'en-US'],
  'app.layout': [
    'sidebar-nav',
    'header-nav',
    'mixed-nav',
    'sidebar-mixed-nav',
    'header-mixed-nav',
    'header-sidebar-nav',
    'full-content',
  ],
  'app.authPageLayout': ['panel-left', 'panel-right', 'panel-center'],
  'header.mode': ['fixed', 'static', 'auto', 'auto-scroll'],
  'header.menuAlign': ['start', 'center', 'end'],
  'app.contentCompact': ['wide', 'compact'],
  'navigation.styleType': ['rounded', 'plain'],
  'tabbar.styleType': ['chrome', 'card', 'brisk', 'plain'],
  'theme.builtinType': [
    'custom',
    'deep-blue',
    'deep-green',
    'default',
    'gray',
    'green',
    'neutral',
    'orange',
    'pink',
    'red',
    'rose',
    'sky-blue',
    'slate',
    'stone',
    'violet',
    'yellow',
    'zinc',
  ],
  'breadcrumb.styleType': ['normal', 'background'],
  'transition.name': ['fade', 'fade-slide', 'fade-up', 'fade-down'],
  'app.preferencesButtonPosition': ['auto', 'fixed', 'header', 'none', 'user-dropdown'],
}
export function validPreferences(fields: Tree, defaults: Tree): Tree {
  const baseline = flatten(defaults)
  const result: Tree = {}
  for (const [key, value] of Object.entries(fields)) {
    const fallback = baseline[key]
    if (fallback === undefined || key === 'app.isMobile') continue
    if (typeof value !== typeof fallback || value === null) continue
    if (typeof value === 'number' && (!Number.isFinite(value) || value < 0 || value > 10000))
      continue
    if (key === 'theme.fontSize' && (value < 12 || value > 24)) continue
    if (key === 'theme.radius' && !['0', '0.25', '0.5', '0.75', '1'].includes(value)) continue
    if (key === 'app.timezone') {
      try {
        new Intl.DateTimeFormat('en-US', { timeZone: value })
      } catch {
        continue
      }
    }
    if (enums[key] && !enums[key]!.includes(value)) continue
    if (
      key.endsWith('ButtonPosition') &&
      !['header', 'user-dropdown', 'auto', 'fixed', 'hidden', 'none'].includes(value)
    )
      continue
    if (key.startsWith('theme.color') && !/^(#|hsl\(|rgb\()/u.test(value)) continue
    if (
      Array.isArray(fallback) &&
      (!Array.isArray(value) || value.some((x) => !fallback.includes(x)))
    )
      continue
    result[key] = value
  }
  return result
}
export function migrateLegacy(old: Record<string, string>): Tree {
  const result: Tree = {}
  if (['light', 'dark', 'auto'].includes(old.theme ?? '')) result['theme.mode'] = old.theme
  if (['zh-CN', 'en-US', 'en'].includes(old.language ?? ''))
    result['app.locale'] = old.language === 'en' ? 'en-US' : old.language
  if (['true', 'false'].includes(old.isSidebarCollapsed ?? ''))
    result['sidebar.collapsed'] = old.isSidebarCollapsed === 'true'
  return result
}
export async function preferenceStorage(
  store: DeviceStore = device,
  desktop = isDesktop,
  readLegacy = async () => {
    const { SettingBinding } = await import('@bindings/myapp2/internal/binding')
    return unwrap<Record<string, string>>(await SettingBinding.GetAll())
  },
) {
  const groups: Record<string, Tree> = { preferences: {}, 'preferences-custom': {} }
  for (const key of await store.keys()) {
    const match = /^appearance:(preferences(?:-custom)?):(.*)$/u.exec(key)
    if (match) groups[match[1]!]![match[2]!] = await store.get(key)
  }
  if (desktop && !(await store.get('appearance:migrated'))) {
    const old = await readLegacy()
    const migrated = migrateLegacy(old)
    for (const [key, value] of Object.entries(migrated))
      if (!(key in groups.preferences!)) {
        groups.preferences![key] = value
        await store.set(`appearance:preferences:${key}`, value)
      }
    const zoom = Number(old.zoom)
    if (!('zoom' in groups['preferences-custom']!) && zoom >= 50 && zoom <= 200) {
      groups['preferences-custom']!.zoom = zoom
      await store.set('appearance:preferences-custom:zoom', zoom)
    }
    await store.set('appearance:migrated', true)
  }
  let queue = Promise.resolve()
  const cache = {
    async getItem<T>(key: string): Promise<T | null> {
      if (!groups[key]) return null
      if (key === 'preferences')
        groups[key] = validPreferences(groups[key]!, preferencesManager.getInitialPreferences())
      return expand(groups[key]!) as T
    },
    setItem(key: string, value: unknown) {
      if (!groups[key]) return Promise.resolve()
      const fields = flatten(clone(value as Tree))
      delete fields['app.isMobile']
      const changes = Object.entries(fields).filter(
        ([path, item]) => JSON.stringify(groups[key]![path]) !== JSON.stringify(item),
      )
      for (const [path, item] of changes) groups[key]![path] = item
      queue = queue
        .catch(() => {})
        .then(async () => {
          for (const [path, item] of changes) await store.set(`appearance:${key}:${path}`, item)
        })
      return queue
    },
    async removeItem(key: string) {
      if (groups[key]) {
        for (const path of Object.keys(groups[key]!))
          await store.set(`appearance:${key}:${path}`, null)
        groups[key] = {}
      }
    },
  }
  store.subscribe((key, value) => {
    const match = /^appearance:(preferences(?:-custom)?):(.*)$/u.exec(key)
    if (!match) return
    const group = match[1]!
    const path = match[2]!
    groups[group]![path] = value
    if (group === 'preferences') {
      const clean = validPreferences({ [path]: value }, preferencesManager.getInitialPreferences())
      updatePreferences(expand(clean))
    } else updateCustomPreferences(expand({ [path]: value }))
  })
  return cache
}
