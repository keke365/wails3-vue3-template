<script setup lang="ts">
import { NCard, NButton } from 'naive-ui'
import { showMainWindow } from '#/platform/window'
import { $t } from '#/locales'
</script>
<template>
  <div class="p-5">
    <NCard title="TeleTool"
      ><img src="/logo.svg" alt="TeleTool" class="mb-5 size-16" />
      <p>Vben Admin · Naive UI · Wails</p>
      <p class="my-5">{{ $t('teletool.aboutHelp') }}</p>
      <NButton @click="showMainWindow">{{ $t('teletool.showMainWindow') }}</NButton></NCard
    >
  </div>
</template>
