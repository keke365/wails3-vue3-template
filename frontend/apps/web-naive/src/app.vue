<script lang="ts" setup>
import type { GlobalThemeOverrides } from 'naive-ui'

import { computed, watch, watchEffect, provide, onMounted } from 'vue'
import { usePreferences } from '@vben/preferences'
import { useAccessStore } from '@vben/stores'
import { LockScreen } from '@vben/layouts'
import { useAuthStore } from '#/store'
import { isDesktop } from '#/platform/environment'
import { fullscreen, toggleFullscreen, initializeWindow, nativeLanguage } from '#/platform/window'
import NativeTitlebar from '#/platform/titlebar.vue'
import { changeAppLocale } from '@vben/layouts'

import { useNaiveDesignTokens } from '@vben/hooks'
import { preferences } from '@vben/preferences'

import {
  darkTheme,
  lightTheme,
  NConfigProvider,
  NMessageProvider,
  NNotificationProvider,
} from 'naive-ui'

import { naiveLocale } from '#/locales'

defineOptions({ name: 'App' })

const { commonTokens } = useNaiveDesignTokens()

const { isDark, customPreferences } = usePreferences()
const tokenTheme = computed(() => (isDark.value ? darkTheme : lightTheme))
const access = useAccessStore()
const auth = useAuthStore()
provide('vben-fullscreen', { isFullscreen: fullscreen, toggle: toggleFullscreen })
onMounted(initializeWindow)
watchEffect(() => {
  document.documentElement.style.zoom = String(Number(customPreferences.zoom ?? 100) / 100)
})
watch(
  () => preferences.app.locale,
  async (locale) => {
    await changeAppLocale(locale)
    await nativeLanguage(locale)
  },
  { immediate: true },
)

const themeOverrides = computed((): GlobalThemeOverrides => {
  return {
    common: commonTokens,
  }
})
</script>

<template>
  <NConfigProvider
    :date-locale="naiveLocale?.date"
    :locale="naiveLocale?.ui"
    :theme="tokenTheme"
    :theme-overrides="themeOverrides"
    class="h-full"
  >
    <NNotificationProvider>
      <NMessageProvider>
        <NativeTitlebar v-if="isDesktop" />
        <div :class="isDesktop ? 'desktop-content' : 'h-full'">
          <LockScreen
            v-if="access.isLockScreen"
            :avatar="preferences.app.defaultAvatar"
            @to-login="auth.logout()"
          />
          <RouterView v-else />
        </div>
      </NMessageProvider>
    </NNotificationProvider>
  </NConfigProvider>
</template>

<style>
.desktop-content {
  position: fixed;
  z-index: 0;
  inset: 32px 0 0;
  transform: translateZ(0);
  overflow: hidden;
}
</style>
