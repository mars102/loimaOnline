import { watch } from 'vue'
import type { useSession } from './session'
export function displaySettings(session: ReturnType<typeof useSession>) {
  try {
    const prefs = JSON.parse(window.localStorage.getItem('loima.display.v1') || '{}')
    if (['day', 'night', 'auto'].includes(prefs.period)) session.period = prefs.period
    if (['auto', 'clear', 'storm', 'fog'].includes(prefs.forecast))
      session.forecast = prefs.forecast
    if (['auto', 'low', 'normal', 'high', 'ultra'].includes(prefs.quality))
      session.quality = prefs.quality
  } catch {
    /* Use defaults in private mode. */
  }
  watch(
    () => [session.period, session.forecast, session.quality],
    ([period, forecast, quality]) => {
      try {
        window.localStorage.setItem(
          'loima.display.v1',
          JSON.stringify({ period, forecast, quality }),
        )
      } catch {
        /* Storage optional. */
      }
    },
  )
}
