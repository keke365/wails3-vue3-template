import { defaultPreferences } from './config';

/** Export static appearance settings only, never identity or host-specific paths. */
export function exportAppearancePreferences(diff: Record<string, any> | null | undefined, custom?: Record<string, unknown> | null) {
  const result: Record<string, any> = {};
  const excluded = new Set(['app.isMobile', 'app.defaultAvatar', 'app.defaultHomePath', 'app.accessMode', 'app.name', 'app.enableRefreshToken', 'app.loginExpiredMode', 'app.enableCheckUpdates', 'app.checkUpdatesInterval', 'logo.source']);
  for (const [group, values] of Object.entries(diff ?? {})) {
    const fields = (defaultPreferences as unknown as Record<string, Record<string, unknown>>)[group];
    if (!fields || !values || typeof values !== 'object') continue;
    for (const [key, value] of Object.entries(values)) {
      if (Object.hasOwn(fields, key) && !excluded.has(`${group}.${key}`)) {
        (result[group] ??= {})[key] = JSON.parse(JSON.stringify(value));
      }
    }
  }
  if (custom && typeof custom.zoom === 'number' && custom.zoom >= 50 && custom.zoom <= 200) result.custom = { zoom: custom.zoom };
  return Object.keys(result).length ? result : undefined;
}
