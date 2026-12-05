<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Page } from '@vben/common-ui'
import { Preferences } from '@vben/layouts'
import { NAlert, NCard, NSwitch, NSpace } from 'naive-ui'
import { $t } from '#/locales'
import { isDesktop } from '#/platform/environment'
import { autostart } from '#/platform/window'
import { message } from '#/adapter/naive'
defineOptions({ name: 'Settings' })
const enabled = ref(false)
const busy = ref(false)
onMounted(async () => {
  if (isDesktop)
    try {
      enabled.value = await autostart()
    } catch {
      message.error($t('teletool.autostartFailed'))
    }
})
async function update(value: boolean) {
  busy.value = true
  try {
    enabled.value = await autostart(value)
  } catch {
    message.error($t('teletool.autostartFailed'))
    try {
      enabled.value = await autostart()
    } catch {
      /* last confirmed state retained */
    }
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <Page :title="$t('teletool.settings')"
    ><div class="grid gap-5">
      <NCard :title="$t('teletool.appearance')"
        ><p class="mb-5 text-muted-foreground">{{ $t('teletool.preferencesHelp') }}</p>
        <Preferences /></NCard
      ><NCard v-if="isDesktop" :title="$t('teletool.system')"
        ><NSpace align="center"
          ><span>{{ $t('teletool.autostart') }}</span
          ><NSwitch :value="enabled" :loading="busy" @update:value="update" /></NSpace></NCard
      ><NAlert type="info">{{ $t('teletool.storageHelp') }}</NAlert
      ><NCard v-if="isDesktop" :title="$t('teletool.about')"
        ><p>{{ $t('teletool.aboutHelp') }}</p>
      </NCard>
    </div></Page
  >
</template>
