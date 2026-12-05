<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { BasicLayout, Notification, UserDropdown } from '@vben/layouts'
import { useUserStore } from '@vben/stores'
import { preferences } from '@vben/preferences'
import { $t } from '#/locales'
import { useAuthStore } from '#/store'
import { useNotifications } from '#/store/notifications'
const router = useRouter()
const user = useUserStore()
const auth = useAuthStore()
const notices = useNotifications()
onMounted(notices.load)
const avatar = computed(() => user.userInfo?.avatar || preferences.app.defaultAvatar)
const notifications = computed(() =>
  notices.notices.map((n) => ({
    ...n,
    title: $t(`teletool.${n.key}`),
    message: $t('teletool.mockNotice'),
    date: '',
    avatar: '/avatar.svg',
  })),
)
const menus = computed(() => [
  {
    text: $t('teletool.profile'),
    icon: 'lucide:user-round',
    handler: () => router.push('/profile'),
  },
  {
    text: $t('teletool.settings'),
    icon: 'lucide:settings',
    handler: () => router.push('/settings'),
  },
])
</script>
<template>
  <BasicLayout :avatar :text="user.userInfo?.realName" @logout="auth.logout()"
    ><template #user-dropdown
      ><UserDropdown
        :avatar
        :menus
        :text="user.userInfo?.realName"
        :description="$t('teletool.mockAccount')"
        @logout="auth.logout()" /></template
    ><template #notification
      ><Notification
        :dot="notices.notices.some((n) => !n.isRead)"
        :notifications
        @clear="notices.clear"
        @read="(n) => notices.read(Number(n.id))"
        @remove="(n) => notices.remove(Number(n.id))"
        @make-all="notices.read()"
        @on-click="
          (n) => {
            notices.read(Number(n.id))
            if (n.link) router.push(n.link)
          }
        "
        @view-all="router.push('/notifications')" /></template
  ></BasicLayout>
</template>
