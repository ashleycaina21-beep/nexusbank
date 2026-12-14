import { storeToRefs } from 'pinia'
import { useWalletStore } from '~/stores/wallet'


// Compatibility composable: existing pages keep their current API while the
// shared personal-wallet state is managed by Pinia.
export const useWallet = () => {
  const wallet = useWalletStore()
  const { balance, transactions, totalDeposits, totalWithdrawals } = storeToRefs(wallet)

  return {
    balance,
    transactions,
    totalDeposits,
    totalWithdrawals,
    recordDeposit: wallet.recordDeposit,
    recordWithdrawal: wallet.recordWithdrawal
  }
}
