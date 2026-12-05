export interface Profile {
  id: string
  username: string
  realName: string
  email: string
  bio: string
  avatar: string
}
export interface Session {
  id: string
  accountId: string
  lock: null | { salt: string; verifier: string }
}
export interface IdentityApi {
  initialize(): Promise<void>
  register(input: { username: string; password: string; confirmPassword: string }): Promise<Profile>
  login(username: string, password: string): Promise<Session>
  restore(): Promise<Session | null>
  profile(): Promise<Profile>
  updateProfile(input: Pick<Profile, 'realName' | 'email' | 'bio'>): Promise<Profile>
  lock(password: string): Promise<Session>
  unlock(password: string): Promise<boolean>
  logout(): Promise<void>
}
