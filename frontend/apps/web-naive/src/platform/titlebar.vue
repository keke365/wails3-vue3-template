<script setup lang="ts">
import { Minus, Maximize, Minimize, X } from '@vben/icons'
import { $t } from '#/locales'
import { minimize, maximize, hide, maximized, fixedWindow } from './window'
</script>
<template>
  <div
    class="native-titlebar flex items-center justify-between border-b border-border bg-background px-3 text-foreground"
    @dblclick.self="!fixedWindow && maximize()"
  >
    <span>TeleTool</span>
    <div class="native-controls flex h-full">
      <button :aria-label="$t('teletool.minimize')" class="px-3 hover:bg-accent" @click="minimize">
        <Minus class="size-4" /></button
      ><button
        v-if="!fixedWindow"
        :aria-label="$t(maximized ? 'teletool.restore' : 'teletool.maximize')"
        class="px-3 hover:bg-accent"
        @click="maximize"
      >
        <Minimize v-if="maximized" class="size-4" /><Maximize v-else class="size-4" /></button
      ><button
        :aria-label="$t('teletool.hideWindow')"
        class="px-3 hover:bg-destructive"
        @click="hide"
      >
        <X class="size-4" />
      </button>
    </div>
  </div>
</template>
<style scoped>
.native-titlebar {
  position: fixed;
  inset: 0 0 auto;
  /* Native window controls must stay above page overlays and view transitions. */
  z-index: 2147483647;
  height: 32px;
  pointer-events: auto;
  --wails-draggable: drag;
  user-select: none;
}
.native-controls {
  --wails-draggable: no-drag;
}
</style>
