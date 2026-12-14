
import type { Pinia } from 'pinia'

export default defineNuxtPlugin((nuxtApp) => {
  const pinia = nuxtApp.$pinia as Pinia
  const storageKey = 'nexusbank-personal-wallet-v1'

  pinia.use(({ store }) => {
    // Persist only the personal wallet.
    if (store.$id !== 'nexusbank-wallet') return

    // Restore saved wallet data when the store is created.
    try {
      const saved = localStorage.getItem(storageKey)

      if (saved) {
        const parsed = JSON.parse(saved)

        if (
          typeof parsed.balance === 'number' &&
          Number.isFinite(parsed.balance) &&
          Array.isArray(parsed.transactions)
        ) {
          store.$patch({
            balance: parsed.balance,
            transactions: parsed.transactions
          })
        }
      }
    } catch (error) {
      console.error('Unable to restore wallet data:', error)
    }

    // Save wallet changes automatically.
    store.$subscribe(
      (_mutation, state) => {
        try {
          localStorage.setItem(
            storageKey,
            JSON.stringify({
              balance: state.balance,
              transactions: state.transactions
            })
          )
        } catch (error) {
          console.error('Unable to save wallet data:', error)
        }
      },
      {
        detached: true
      }
    )
  })
})
