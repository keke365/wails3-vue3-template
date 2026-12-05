<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Page } from '@vben/common-ui'
import { NButton, NCard, NEmpty, NList, NListItem, NTag, NSpace } from 'naive-ui'
import { $t } from '#/locales'
import { useNotifications } from '#/store/notifications'
defineOptions({ name: 'Notifications' })
const store = useNotifications()
const router = useRouter()
async function openNotice(id: number, link: string) {
  await store.read(id)
  await router.push(link)
}
onMounted(store.load)
</script>
<template>
  <Page :title="$t('teletool.notifications')"
    ><NCard
      ><NSpace class="mb-4"
        ><NButton @click="store.read()">{{ $t('teletool.readAll') }}</NButton
        ><NButton @click="store.clear">{{ $t('teletool.clearAll') }}</NButton></NSpace
      ><NEmpty v-if="!store.notices.length" :description="$t('teletool.empty')" /><NList v-else
        ><NListItem v-for="notice in store.notices" :key="notice.id"
          ><NSpace align="center"
            ><NTag :type="notice.isRead ? 'default' : 'info'">{{
              $t(notice.isRead ? 'teletool.read' : 'teletool.unread')
            }}</NTag
            ><NButton text @click="openNotice(notice.id, notice.link)">{{
              $t(`teletool.${notice.key}`)
            }}</NButton
            ><NButton size="small" @click="store.read(notice.id)">{{
              $t('teletool.markRead')
            }}</NButton
            ><NButton size="small" @click="store.remove(notice.id)">{{
              $t('teletool.remove')
            }}</NButton></NSpace
          ></NListItem
        ></NList
      ></NCard
    ></Page
  >
</template>
