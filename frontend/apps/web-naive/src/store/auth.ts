import { ref } from 'vue'
import { defineStore } from 'pinia'
import { useAccessStore, useUserStore, useTabbarStore } from '@vben/stores'
import type { UserInfo } from '@vben/types'
import { identityApi } from '#/api/services'
import { message } from '#/adapter/naive'
import { $t } from '#/locales'
import { device } from '#/persistence/device'
import { useNotifications } from './notifications'
import { router, resetRoutes } from '#/router'
export const useAuthStore = defineStore('auth', () => {
  const loginLoading = ref(false)
  const access = useAccessStore()
  const user = useUserStore()
  async function fetchUserInfo() {
    const profile = await identityApi.profile()
    const info: UserInfo = {
      ...profile,
      userId: profile.id,
      desc: profile.bio,
      token: '',
      roles: ['user'],
      homePath: '/dashboard',
    }
    user.setUserInfo(info)
    return info
  }
  function clearContext() {
    useNotifications().$reset()
    useTabbarStore().$reset()
    access.$reset()
    user.$reset()
    resetRoutes()
  }
  async function restore() {
    const session = await identityApi.restore()
    access.setAccessToken(session?.id ?? null)
    access.isLockScreen = !!session?.lock
    access.lockScreenPassword = undefined
    if (session) await fetchUserInfo()
    else user.$reset()
    return session
  }
  async function authLogin(params: Record<string, any>, onSuccess?: () => void | Promise<void>) {
    loginLoading.value = true
    try {
      await identityApi.login(String(params.username ?? ''), String(params.password ?? ''))
      clearContext()
      await restore()
      const redirect = router.currentRoute.value.query.redirect
      const destination = typeof redirect === 'string' ? decodeURIComponent(redirect) : '/dashboard'
      if (onSuccess) await onSuccess()
      else
        await router.replace(
          destination.startsWith('/') &&
            !destination.startsWith('//') &&
            !destination.startsWith('/auth')
            ? destination
            : '/dashboard',
        )
    } catch (error) {
      message.error($t(`teletool.${(error as Error).message}`))
    } finally {
      loginLoading.value = false
    }
  }
  async function logout(_redirect = false) {
    await identityApi.logout()
    clearContext()
    await router.replace('/auth/login')
  }
  async function initialize() {
    await restore()
    device.subscribe(async (key) => {
      if (key !== 'identity:session' && !key.startsWith('identity:profile:')) return
      const previous = access.accessToken
      const session = await identityApi.restore()
      if (previous !== session?.id) {
        clearContext()
        await restore()
        await router.replace(session ? '/dashboard' : '/auth/login')
      } else await restore()
    })
  }
  return {
    loginLoading,
    authLogin,
    fetchUserInfo,
    logout,
    restore,
    initialize,
    $reset: () => {
      loginLoading.value = false
    },
  }
})
