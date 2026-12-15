import { storeToRefs } from 'pinia'
import { useWalletStore } from '~/stores/wallet'


// Compatibility composable: existing pages keep their current API while the
// shared personal-wallet state is managed by Pinia.
export const useWallet = () => {
  const wallet = useWalletStore()
  const {
    balance,
    savingsBalance,
    savingsTransactions,
    transactions,
    totalDeposits,
    totalWithdrawals
  } = storeToRefs(wallet)

  if (import.meta.client) void wallet.loadLiveData()

  return {
    balance,
    savingsBalance,
    savingsTransactions,
    transactions,
    totalDeposits,
    totalWithdrawals,
    recordDeposit: wallet.recordDeposit,
    recordWithdrawal: wallet.recordWithdrawal,
    addToSavings: wallet.addToSavings,
    withdrawFromSavings: wallet.withdrawFromSavings,
    loadLiveData: wallet.loadLiveData
  }
}
