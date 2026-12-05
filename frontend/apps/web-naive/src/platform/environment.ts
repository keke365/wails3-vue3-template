declare global {
  interface Window {
    teletool?: { desktop: boolean; notifications: boolean }
  }
}
export const isDesktop = window.teletool?.desktop === true
export const namespace = `teletool-${isDesktop ? 'desktop' : 'web'}-${import.meta.env.PROD ? 'prod' : 'dev'}-v1`
