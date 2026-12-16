
import { watch } from 'vue'

export default defineNuxtPlugin((nuxtApp) => {
  const key = 'nexusbank-demo-state-v1'

  // Restore browser data only AFTER Vue hydration finishes.
  nuxtApp.hook('app:mounted', () => {
    try {
      const saved = localStorage.getItem(key)

      if (saved) {
        const parsed = JSON.parse(saved) as Record<string, unknown>

        for (const [stateKey, value] of Object.entries(parsed)) {
          if (stateKey !== 'nexusbank-demo-users') {
            nuxtApp.payload.state[stateKey] = value
          }
        }
      }
    } catch {
      // Continue with in-memory state if storage is unavailable.
    }

    // Start persistence after restoration.
    watch(
      () =>
        Object.fromEntries(
          Object.entries(nuxtApp.payload.state).filter(
            ([stateKey]) => stateKey !== 'nexusbank-demo-users'
          )
        ),
      (state) => {
        try {
          localStorage.setItem(key, JSON.stringify(state))
        } catch {
          // Storage may be unavailable or full.
        }
      },
      {
        deep: true,
        flush: 'post'
      }
    )
  })
})