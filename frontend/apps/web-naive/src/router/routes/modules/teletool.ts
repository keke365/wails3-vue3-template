import type { RouteRecordRaw } from 'vue-router'
const routes: RouteRecordRaw[] = [
  {
    name: 'Dashboard',
    path: '/dashboard',
    component: () => import('#/views/dashboard/index.vue'),
    meta: {
      title: 'teletool.dashboard',
      icon: 'lucide:layout-dashboard',
      order: 1,
      affixTab: true,
    },
  },
  {
    name: 'Profile',
    path: '/profile',
    component: () => import('#/views/profile/index.vue'),
    meta: { title: 'teletool.profile', icon: 'lucide:user-round', order: 2 },
  },
  {
    name: 'Settings',
    path: '/settings',
    component: () => import('#/views/settings/index.vue'),
    meta: { title: 'teletool.settings', icon: 'lucide:settings', order: 3 },
  },
  {
    name: 'Notifications',
    path: '/notifications',
    component: () => import('#/views/notifications/index.vue'),
    meta: { title: 'teletool.notifications', icon: 'lucide:bell', order: 4 },
  },
]
export default routes
