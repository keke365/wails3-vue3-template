<script lang="ts" setup>
import type { VbenFormSchema } from '@vben/common-ui'
import type { Recordable } from '@vben/types'

import { computed, ref } from 'vue'

import { AuthenticationRegister, z } from '@vben/common-ui'
import { $t } from '@vben/locales'
import { useRouter } from 'vue-router'
import { identityApi } from '#/api/services'
import { message } from '#/adapter/naive'
const router = useRouter()

defineOptions({ name: 'Register' })

const loading = ref(false)

const formSchema = computed((): VbenFormSchema[] => {
  return [
    {
      component: 'VbenInput',
      componentProps: {
        placeholder: $t('authentication.usernameTip'),
      },
      fieldName: 'username',
      label: $t('authentication.username'),
      rules: z.string().min(1, { message: $t('authentication.usernameTip') }),
    },
    {
      component: 'VbenInputPassword',
      componentProps: {
        passwordStrength: true,
        placeholder: $t('authentication.password'),
      },
      fieldName: 'password',
      label: $t('authentication.password'),
      renderComponentContent() {
        return {
          strengthText: () => $t('authentication.passwordStrength'),
        }
      },
      rules: z.string().min(1, { message: $t('authentication.passwordTip') }),
    },
    {
      component: 'VbenInputPassword',
      componentProps: {
        placeholder: $t('authentication.confirmPassword'),
      },
      dependencies: {
        rules(values) {
          const { password } = values
          return z
            .string({ error: $t('authentication.passwordTip') })
            .min(1, { message: $t('authentication.passwordTip') })
            .refine((value) => value === password, {
              message: $t('authentication.confirmPasswordTip'),
            })
        },
        triggerFields: ['password'],
      },
      fieldName: 'confirmPassword',
      label: $t('authentication.confirmPassword'),
    },
  ]
})

async function handleSubmit(value: Recordable<any>) {
  loading.value = true
  try {
    await identityApi.register({
      username: value.username,
      password: value.password,
      confirmPassword: value.confirmPassword,
    })
    message.success($t('teletool.registered'))
    await router.push('/auth/login')
  } catch (error) {
    message.error($t(`teletool.${(error as Error).message}`))
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AuthenticationRegister :form-schema="formSchema" :loading="loading" @submit="handleSubmit" />
</template>
