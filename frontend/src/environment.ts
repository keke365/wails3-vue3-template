// Served by the selected backend before the shared frontend starts.
declare global {
  interface Window {
    teletool?: { desktop: boolean; notifications: boolean }
  }
}

export const isDesktop = window.teletool?.desktop === true
export const hasNotifications = window.teletool?.notifications === true
