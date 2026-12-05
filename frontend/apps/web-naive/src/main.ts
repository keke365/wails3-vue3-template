import './platform/icons'
import { initPreferences } from '@vben/preferences'
import { unmountGlobalLoading } from '@vben/utils'
import { namespace } from './platform/environment'
import { initDevice } from './persistence/device'
import { preferenceStorage } from './persistence/preferences'
import { overridesPreferences, preferencesExtension } from './preferences'
async function initApplication() {
  await initDevice()
  await initPreferences({
    namespace,
    overrides: overridesPreferences,
    extension: preferencesExtension,
    storage: await preferenceStorage(),
  })
  const { bootstrap } = await import('./bootstrap')
  await bootstrap(namespace)
  unmountGlobalLoading()
}
void initApplication().catch((error: unknown) => {
  console.error(error)
  document.querySelector('#app')!.textContent =
    '无法读取本机数据 / Unable to load local data. 请重新打开 / Please reopen the app.'
  unmountGlobalLoading()
})
