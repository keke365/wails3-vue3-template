<script lang="ts" setup>
import { inject } from 'vue';
import { Maximize, Minimize } from '@vben-core/icons';

import { useFullscreen } from '@vueuse/core';

import { VbenIconButton } from '../button';

defineOptions({ name: 'FullScreen' });

withDefaults(
  defineProps<{
    tooltip?: string;
  }>(),
  {
    tooltip: '',
  },
);

const browserFullscreen = useFullscreen();
const { isFullscreen, toggle } = inject('vben-fullscreen', { isFullscreen: browserFullscreen.isFullscreen, toggle: browserFullscreen.toggle });
</script>
<template>
  <VbenIconButton
    :tooltip="tooltip || undefined"
    class="hover:animate-[shrink_0.3s_ease-in-out]"
    @click="toggle"
  >
    <Minimize v-if="isFullscreen" class="text-foreground size-4" />
    <Maximize v-else class="text-foreground size-4" />
  </VbenIconButton>
</template>
