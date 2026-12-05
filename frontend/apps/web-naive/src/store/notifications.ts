import { ref } from 'vue'
import { defineStore } from 'pinia'
import type { Notice } from '#/api/notifications'
import { createNotificationService } from '#/api/services'
export const useNotifications = defineStore('notifications', () => {
  let api = createNotificationService()
  const notices = ref<Notice[]>([])
  async function load() {
    notices.value = await api.list()
  }
  async function read(id?: number) {
    notices.value = await api.read(id)
  }
  async function remove(id: number) {
    notices.value = await api.remove(id)
  }
  async function clear() {
    notices.value = await api.clear()
  }
  function $reset() {
    api = createNotificationService()
    void load()
  }
  return { notices, load, read, remove, clear, $reset }
})
