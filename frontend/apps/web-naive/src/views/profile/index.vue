<script setup lang="ts">
import { reactive, ref, onMounted } from 'vue'
import { Page } from '@vben/common-ui'
import { NAlert, NButton, NCard, NForm, NFormItem, NInput, NSpin } from 'naive-ui'
import { $t } from '#/locales'
import { identityApi } from '#/api/services'
import { useAuthStore } from '#/store'
import { message } from '#/adapter/naive'
defineOptions({ name: 'Profile' })
const form = reactive({ realName: '', email: '', bio: '' })
const username = ref('')
const loading = ref(true)
const saving = ref(false)
const auth = useAuthStore()
onMounted(async () => {
  try {
    const profile = await identityApi.profile()
    Object.assign(form, { realName: profile.realName, email: profile.email, bio: profile.bio })
    username.value = profile.username
  } finally {
    loading.value = false
  }
})
async function save() {
  saving.value = true
  try {
    await identityApi.updateProfile(form)
    await auth.fetchUserInfo()
    message.success($t('teletool.saved'))
  } catch (error) {
    message.error($t(`teletool.${(error as Error).message}`))
  } finally {
    saving.value = false
  }
}
</script>
<template>
  <Page :title="$t('teletool.profile')"
    ><NCard class="max-w-3xl"
      ><NAlert class="mb-5" type="info">{{ $t('teletool.localProfile') }}</NAlert
      ><NSpin :show="loading"
        ><NForm @submit.prevent="save"
          ><NFormItem :label="$t('authentication.username')"
            ><NInput :value="username" disabled /></NFormItem
          ><NFormItem :label="$t('teletool.realName')"
            ><NInput v-model:value="form.realName" :maxlength="80" /></NFormItem
          ><NFormItem :label="$t('teletool.email')"><NInput v-model:value="form.email" /></NFormItem
          ><NFormItem :label="$t('teletool.bio')"
            ><NInput v-model:value="form.bio" type="textarea" :maxlength="1000" /></NFormItem
          ><NButton attr-type="submit" type="primary" :loading="saving">{{
            $t('teletool.save')
          }}</NButton></NForm
        ></NSpin
      ></NCard
    ></Page
  >
</template>
