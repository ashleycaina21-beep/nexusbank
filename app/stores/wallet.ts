
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

export type TransactionType = 'Deposit' | 'Withdrawal'
export type TransactionStatus = 'Completed' | 'Pending' | 'Failed'

export interface Transaction {
  id: string
  name: string
  type: TransactionType
  date: string
  status: TransactionStatus
  amount: number
  description: string
}

// Uses the user's local calendar date instead of UTC.
function getLocalDateString(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export const useWalletStore = defineStore('nexusbank-wallet', () => {
  const balance = ref(12850)

  const transactions = ref<Transaction[]>([
    {
      id: '#NXB-2481',
      name: 'Personal deposit',
      type: 'Deposit',
      date: '2026-12-07',
      status: 'Completed',
      amount: 1250,
      description: 'Personal wallet deposit from allowance.'
    },
    {
      id: '#NXB-2479',
      name: 'Personal withdrawal',
      type: 'Withdrawal',
      date: '2026-12-04',
      status: 'Completed',
      amount: -500,
      description: 'Personal withdrawal for expenses.'
    }
  ])

  const totalDeposits = computed(() => transactions.value
    .filter(item => item.type === 'Deposit' && item.status === 'Completed')
    .reduce((sum, item) => sum + item.amount, 0))

  const totalWithdrawals = computed(() => transactions.value
    .filter(item => item.type === 'Withdrawal' && item.status === 'Completed')
    .reduce((sum, item) => sum + Math.abs(item.amount), 0))

  function generateTransactionId() {
    const highestNumber = transactions.value.reduce((highest, transaction) => {
      const number = Number(transaction.id.replace(/\D/g, ''))
      return Math.max(highest, number)
    }, 2481)

    return `#NXB-${highestNumber + 1}`
  }

  function recordDeposit(amount: number, source: string, description = '') {
    if (!Number.isFinite(amount) || amount < 50 || amount > 50000) return false

    balance.value += amount

    transactions.value.unshift({
      id: generateTransactionId(),
      name: 'Personal deposit',
      type: 'Deposit',
      date: getLocalDateString(),
      status: 'Completed',
      amount,
      description: description.trim()
        ? `${source} — ${description.trim()}`
        : source
    })

    return true
  }

  function recordWithdrawal(amount: number, destination: string, reason = '') {
    if (
      !Number.isFinite(amount) ||
      amount < 50 ||
      amount > 50000 ||
      amount > balance.value
    ) return false

    balance.value -= amount

    transactions.value.unshift({
      id: generateTransactionId(),
      name: 'Personal withdrawal',
      type: 'Withdrawal',
      date: getLocalDateString(),
      status: 'Completed',
      amount: -amount,
      description: reason.trim()
        ? `${destination} — ${reason.trim()}`
        : destination
    })

    return true
  }

  return {
    balance,
    transactions,
    totalDeposits,
    totalWithdrawals,
    recordDeposit,
    recordWithdrawal
  }
})
