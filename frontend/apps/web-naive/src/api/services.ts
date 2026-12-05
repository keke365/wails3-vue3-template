import type { IdentityApi } from './identity'
import { device } from '#/persistence/device'
import { createIdentityApi } from '#/mocks/identity'
export let identityApi: IdentityApi
export async function initializeServices() {
  identityApi = createIdentityApi(device)
  await identityApi.initialize()
}

import type { DashboardApi } from './dashboard'
import type { NotificationApi } from './notifications'
import { createDashboardApi } from '#/mocks/dashboard'
import { createNotificationApi } from '#/mocks/notifications'
export const dashboardApi: DashboardApi = createDashboardApi()
export const createNotificationService = (): NotificationApi => createNotificationApi()
