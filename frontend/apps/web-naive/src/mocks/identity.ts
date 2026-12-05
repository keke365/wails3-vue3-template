import { pbkdf2 } from '@noble/hashes/pbkdf2.js'
import { sha256 } from '@noble/hashes/sha2.js'
import { bytesToHex, randomBytes } from '@noble/hashes/utils.js'
import type { IdentityApi, Profile, Session } from '#/api/identity'
import type { DeviceStore } from '#/persistence/device'
type Credential = { salt: string; verifier: string }
const id = () => bytesToHex(randomBytes(16))
const hash = (password: string, salt: string) =>
  bytesToHex(pbkdf2(sha256, password, salt, { c: 10000, dkLen: 32 }))
function credential(password: string): Credential {
  const salt = id()
  return { salt, verifier: hash(password, salt) }
}
export function createIdentityApi(storage: DeviceStore): IdentityApi {
  const accountKey = (username: string) =>
    `identity:account:${encodeURIComponent(username.trim().toLowerCase())}`
  async function restore(): Promise<Session | null> {
    const value = await storage.get<Session>('identity:session')
    if (!value) return null
    const profile =
      typeof value.accountId === 'string'
        ? await storage.get<Profile>(`identity:profile:${value.accountId}`)
        : null
    if (
      !profile ||
      profile.id !== value.accountId ||
      !['username', 'realName', 'email', 'bio', 'avatar'].every(
        (key) => typeof (profile as unknown as Record<string, unknown>)[key] === 'string',
      ) ||
      typeof value.id !== 'string' ||
      !value.id ||
      !(
        value.lock === null ||
        (typeof value.lock?.salt === 'string' && typeof value.lock?.verifier === 'string')
      )
    ) {
      await storage.set('identity:session', null)
      return null
    }
    return value
  }
  async function requireSession() {
    const session = await restore()
    if (!session) throw new Error('sessionInvalid')
    return session
  }
  async function register(input: { username: string; password: string; confirmPassword: string }) {
    const username = input.username.trim().toLowerCase()
    if (!/^[a-z0-9_.-]{3,40}$/u.test(username)) throw new Error('usernameInvalid')
    if (input.password.length < 6 || input.password !== input.confirmPassword)
      throw new Error('passwordInvalid')
    if (await storage.get(accountKey(username))) throw new Error('duplicateAccount')
    const accountId = id()
    const profile: Profile = {
      id: accountId,
      username,
      realName: username,
      email: '',
      bio: '',
      avatar: '/avatar.svg',
    }
    await storage.set(`identity:credential:${accountId}`, credential(input.password))
    await storage.set(`identity:profile:${accountId}`, profile)
    await storage.set(accountKey(username), accountId)
    return profile
  }
  return {
    async initialize() {
      for (const username of ['vben', 'admin', 'jack'])
        if (!(await storage.get(accountKey(username))))
          await register({ username, password: '123456', confirmPassword: '123456' })
    },
    register,
    async login(username, password) {
      const accountId = await storage.get<string>(accountKey(username))
      const saved = accountId
        ? await storage.get<Credential>(`identity:credential:${accountId}`)
        : null
      if (!saved || typeof saved.salt !== 'string' || saved.verifier !== hash(password, saved.salt))
        throw new Error('invalidCredentials')
      const session: Session = { id: id(), accountId: accountId!, lock: null }
      await storage.set('identity:session', session)
      return session
    },
    restore,
    async profile() {
      const session = await requireSession()
      return (await storage.get<Profile>(`identity:profile:${session.accountId}`))!
    },
    async updateProfile(input) {
      const session = await requireSession()
      if (session.lock) throw new Error('sessionLocked')
      if (
        !input.realName.trim() ||
        input.realName.length > 80 ||
        input.bio.length > 1000 ||
        (input.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(input.email))
      )
        throw new Error('profileInvalid')
      const profile = (await storage.get<Profile>(`identity:profile:${session.accountId}`))!
      const updated = {
        ...profile,
        realName: input.realName.trim(),
        email: input.email.trim(),
        bio: input.bio,
      }
      await storage.set(`identity:profile:${session.accountId}`, updated)
      return updated
    },
    async lock(password) {
      if (!password) throw new Error('passwordInvalid')
      const session = await requireSession()
      session.lock = credential(password)
      await storage.set('identity:session', session)
      return session
    },
    async unlock(password) {
      const session = await requireSession()
      if (!session.lock) return true
      if (hash(password, session.lock.salt) !== session.lock.verifier) return false
      session.lock = null
      await storage.set('identity:session', session)
      return true
    },
    async logout() {
      await storage.set('identity:session', null)
    },
  }
}
