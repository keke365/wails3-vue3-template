import { computed } from 'vue'

import { usePreferences } from '@vben/preferences'
import { naiveLocale } from '#/locales'
const { isDark } = usePreferences()
import '@vben/styles'

import { createDiscreteApi, darkTheme, lightTheme } from 'naive-ui'

const themeOverridesProviderProps = computed(() => ({
  themeOverrides: isDark.value ? darkTheme : lightTheme,
}))

const themeProviderProps = computed(() => ({
  theme: isDark.value ? darkTheme : lightTheme,
  locale: naiveLocale.value?.ui,
  dateLocale: naiveLocale.value?.date,
}))

export const { dialog, loadingBar, message, modal, notification } = createDiscreteApi(
  ['message', 'dialog', 'notification', 'loadingBar', 'modal'],
  {
    configProviderProps: themeProviderProps,
    loadingBarProviderProps: themeOverridesProviderProps,
    messageProviderProps: themeOverridesProviderProps,
    notificationProviderProps: themeOverridesProviderProps,
  },
)
