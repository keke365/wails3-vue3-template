import { describe, expect, it } from 'vitest'
import { exportAppearancePreferences } from '../../../../packages/@core/preferences/src/export'
describe('appearance export boundary', () => {
  it('exports supported appearance fields while excluding identity and host paths', () => {
    expect(
      exportAppearancePreferences(
        {
          app: {
            layout: 'header-nav',
            isMobile: true,
            defaultAvatar: '/private/path',
            accessMode: 'frontend',
            account: 'secret',
          },
          logo: { enable: true, source: '/device/path' },
          theme: { mode: 'light' },
          copyright: { companyName: 'Local' },
          identity: { session: 'private', password: 'secret' },
          autostart: { enabled: true },
        },
        { zoom: 125, session: 'secret' },
      ),
    ).toEqual({
      app: { layout: 'header-nav' },
      logo: { enable: true },
      theme: { mode: 'light' },
      copyright: { companyName: 'Local' },
      custom: { zoom: 125 },
    })
    expect(exportAppearancePreferences({ app: { isMobile: true } }, { zoom: -1 })).toBeUndefined()
  })
})
