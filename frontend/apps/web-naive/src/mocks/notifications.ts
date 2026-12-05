import type { Notice, NotificationApi } from '#/api/notifications'
export function createNotificationApi(): NotificationApi {
  let list: Notice[] = [
    { id: 1, key: 'notice1', isRead: false, link: '/dashboard' },
    { id: 2, key: 'notice2', isRead: false, link: '/profile' },
    { id: 3, key: 'notice3', isRead: true, link: '/settings' },
  ]
  const copy = () => structuredClone(list)
  return {
    async list() {
      return copy()
    },
    async read(id) {
      list.forEach((n) => {
        if (id === undefined || n.id === id) n.isRead = true
      })
      return copy()
    },
    async remove(id) {
      list = list.filter((n) => n.id !== id)
      return copy()
    },
    async clear() {
      list = []
      return []
    },
  }
}
