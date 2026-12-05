import { defineOverridesPreferences } from '@vben/preferences'
export const overridesPreferences = defineOverridesPreferences({
  app: {
    name: 'TeleTool',
    defaultHomePath: '/dashboard',
    defaultAvatar: '/avatar.svg',
    enableCheckUpdates: false,
  },
  logo: { source: '/logo.svg' },
  copyright: { companyName: 'TeleTool', companySiteLink: '', date: '2026', icp: '', icpLink: '' },
})
export const preferencesExtension = {
  tabLabel: 'teletool.display',
  title: 'teletool.display',
  fields: [
    {
      key: 'zoom',
      component: 'number' as const,
      defaultValue: 100,
      label: 'teletool.zoom',
      componentProps: { min: 50, max: 200, step: 1 },
    },
  ],
}
