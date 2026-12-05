import { describe, it, expect, vi } from 'vitest'
vi.mock('@vben/preferences', () => ({
  preferencesManager: {},
  updateCustomPreferences: vi.fn(),
  updatePreferences: vi.fn(),
}))
import { flatten, migrateLegacy, validPreferences } from './preferences'
import { createBrowserStore } from './device'
describe('device appearance', () => {
  it('migrates recognized old values without accepting broken data', () => {
    expect(migrateLegacy({ theme: 'dark', language: 'en', isSidebarCollapsed: 'false' })).toEqual({
      'theme.mode': 'dark',
      'app.locale': 'en-US',
      'sidebar.collapsed': false,
    })
    expect(migrateLegacy({ theme: 'neon', language: 'xx', isSidebarCollapsed: '0' })).toEqual({})
  })
  it('retains valid fields and rejects invalid enums, types and runtime state', () => {
    const defaults = {
      app: { layout: 'sidebar-nav', locale: 'zh-CN', isMobile: false },
      theme: { mode: 'dark', fontSize: 16 },
      sidebar: { collapsed: false },
      widget: { order: ['refresh'] },
    }
    expect(
      validPreferences(
        {
          'app.layout': 'bad',
          'app.locale': 'en-US',
          'app.isMobile': true,
          'theme.mode': 'auto',
          'theme.fontSize': -12,
          'sidebar.collapsed': 'false',
          'widget.order': ['unknown'],
        },
        defaults,
      ),
    ).toEqual({ 'app.locale': 'en-US', 'theme.mode': 'auto' })
  })
  it('isolates browser origins and scopes appearance changes without invoking Go', async () => {
    const a = createBrowserStore(localStorage, 'test-a'),
      b = createBrowserStore(sessionStorage, 'test-b')
    await a.set('appearance:theme', 'dark')
    await b.set('appearance:theme', 'light')
    await a.set('identity:session', { id: '1' })
    expect(await a.get('appearance:theme')).toBe('dark')
    expect(await b.get('appearance:theme')).toBe('light')
    await a.set('appearance:theme', 'auto')
    expect(await a.get('identity:session')).toEqual({ id: '1' })
  })
  it('preserves leaf boundaries for independent window updates', () => {
    expect(
      flatten({
        app: { locale: 'en-US' },
        theme: { mode: 'dark' },
        widget: { order: ['refresh'] },
      }),
    ).toEqual({ 'app.locale': 'en-US', 'theme.mode': 'dark', 'widget.order': ['refresh'] })
  })
})
