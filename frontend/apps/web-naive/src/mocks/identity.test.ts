import { describe, it, expect } from 'vitest'
import { createIdentityApi } from './identity'
import type { DeviceStore } from '#/persistence/device'
function memory() {
  const data = new Map<string, unknown>()
  const storage: DeviceStore = {
    async get<T>(key: string) {
      return structuredClone(data.get(key) ?? null) as T | null
    },
    async set(k, v) {
      data.set(k, structuredClone(v))
    },
    async keys() {
      return [...data.keys()]
    },
    subscribe() {
      return () => {}
    },
  }
  return { storage, data }
}
describe('local identity boundary', () => {
  it('registers, validates credentials, persists profiles and never clears preferences or business records', async () => {
    const { storage, data } = memory()
    await storage.set('appearance:theme', 'dark')
    await storage.set('business:users', [{ id: 1 }])
    const api = createIdentityApi(storage)
    await api.initialize()
    await expect(api.login('vben', 'wrong')).rejects.toThrow('invalidCredentials')
    await expect(
      api.register({ username: 'new', password: '123456', confirmPassword: 'no' }),
    ).rejects.toThrow('passwordInvalid')
    await api.register({ username: 'new', password: 'secret123', confirmPassword: 'secret123' })
    await expect(
      api.register({ username: 'NEW', password: 'secret123', confirmPassword: 'secret123' }),
    ).rejects.toThrow('duplicateAccount')
    await api.login('NEW', 'secret123')
    await api.updateProfile({ realName: 'Edited', email: 'demo@example.test', bio: 'Local' })
    const reopened = createIdentityApi(storage)
    await reopened.initialize()
    expect((await reopened.restore())?.accountId).toBe((await api.profile()).id)
    expect((await reopened.profile()).realName).toBe('Edited')
    await reopened.logout()
    expect(await reopened.restore()).toBeNull()
    expect(await storage.get('appearance:theme')).toBe('dark')
    expect(await storage.get('business:users')).toEqual([{ id: 1 }])
    await reopened.login('admin', '123456')
    expect((await reopened.profile()).realName).toBe('admin')
    await reopened.logout()
    await reopened.login('new', 'secret123')
    expect((await reopened.profile()).realName).toBe('Edited')
    expect(JSON.stringify([...data.values()])).not.toContain('secret123')
  })
  it('keeps independent lock credentials after reopening, rejects wrong unlock, and logs out a locked session', async () => {
    const { storage } = memory()
    const api = createIdentityApi(storage)
    await api.initialize()
    await api.login('vben', '123456')
    await api.lock('separate-lock')
    const reopened = createIdentityApi(storage)
    expect((await reopened.restore())?.lock).toBeTruthy()
    expect(await reopened.unlock('123456')).toBe(false)
    await expect(reopened.updateProfile({ realName: 'No', email: '', bio: '' })).rejects.toThrow(
      'sessionLocked',
    )
    expect(await reopened.unlock('separate-lock')).toBe(true)
    expect((await reopened.restore())?.lock).toBeNull()
    await reopened.lock('again')
    await reopened.logout()
    expect(await reopened.restore()).toBeNull()
  })
  it('rejects missing accounts and malformed session state', async () => {
    const { storage } = memory()
    const api = createIdentityApi(storage)
    await storage.set('identity:session', { id: 'missing', accountId: 'unknown', lock: null })
    expect(await api.restore()).toBeNull()
    await api.initialize()
    await api.login('vben', '123456')
    const session = await api.restore()
    await storage.set('identity:session', { ...session, lock: { password: 'plaintext' } })
    expect(await api.restore()).toBeNull()
  })
  it('keeps browser account universes independent', async () => {
    const a = createIdentityApi(memory().storage),
      b = createIdentityApi(memory().storage)
    await a.register({ username: 'only-a', password: 'secret123', confirmPassword: 'secret123' })
    await expect(b.login('only-a', 'secret123')).rejects.toThrow('invalidCredentials')
  })
})
