<script setup lang="ts">
import { ref, onMounted, watch, nextTick } from 'vue'
import { Page } from '@vben/common-ui'
import { EchartsUI, useEcharts } from '@vben/plugins/echarts'
import type { EchartsUIType } from '@vben/plugins/echarts'
import { preferences } from '@vben/preferences'
import {
  NAlert,
  NButton,
  NCard,
  NEmpty,
  NSpin,
  NStatistic,
  NTag,
  NTimeline,
  NTimelineItem,
} from 'naive-ui'
import { $t } from '#/locales'
import { dashboardApi } from '#/api/services'
import type { DashboardData } from '#/api/dashboard'
defineOptions({ name: 'Dashboard' })
const data = ref<DashboardData>()
const loading = ref(true)
const error = ref(false)
const chart = ref<EchartsUIType>()
const { renderEcharts } = useEcharts(chart)
async function draw() {
  await nextTick()
  if (!data.value?.trend.length) return
  await renderEcharts({
    tooltip: { trigger: 'axis' },
    grid: { left: 45, right: 25, bottom: 35, top: 30 },
    xAxis: { type: 'category', data: Array.from({ length: 7 }, (_, i) => $t(`teletool.day${i}`)) },
    yAxis: { type: 'value' },
    series: [
      {
        name: $t('teletool.tasks'),
        type: 'line',
        smooth: true,
        areaStyle: { opacity: 0.15 },
        data: data.value.trend,
        itemStyle: { color: preferences.theme.colorPrimary },
      },
    ],
  })
}
async function load() {
  loading.value = true
  error.value = false
  try {
    data.value = await dashboardApi.load()
  } catch {
    error.value = true
  } finally {
    loading.value = false
    await draw()
  }
}
watch(() => [preferences.app.locale, preferences.theme.colorPrimary], draw)
onMounted(load)
</script>
<template>
  <Page :title="$t('teletool.dashboard')" :description="$t('teletool.dashboardDesc')">
    <NAlert type="info" class="mb-5">{{ $t('teletool.mockData') }}</NAlert>
    <NSpin :show="loading"
      ><NAlert v-if="error" type="error"
        >{{ $t('teletool.dashboardFailed') }}
        <NButton @click="load">{{ $t('teletool.retry') }}</NButton></NAlert
      >
      <NEmpty v-else-if="data && !data.metrics.length" :description="$t('teletool.empty')" />
      <template v-else-if="data"
        ><div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <NCard v-for="metric in data.metrics" :key="metric.key"
            ><NStatistic :label="$t(`teletool.${metric.key}`)" :value="metric.value" /><NTag
              type="success"
              class="mt-3"
              size="small"
              >{{ metric.change }} · {{ $t('teletool.demoPeriod') }}</NTag
            ></NCard
          >
        </div>
        <div class="mt-5 grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-3">
          <NCard class="min-w-0 xl:col-span-2" :title="$t('teletool.trend')"
            ><EchartsUI ref="chart" class="h-80 w-full" /></NCard
          ><NCard :title="$t('teletool.activity')"
            ><NTimeline
              ><NTimelineItem
                v-for="item in data.activities"
                :key="item.key"
                :title="$t(`teletool.${item.key}`)"
                :time="item.time"
                type="info" /></NTimeline
          ></NCard></div></template
    ></NSpin>
  </Page>
</template>
