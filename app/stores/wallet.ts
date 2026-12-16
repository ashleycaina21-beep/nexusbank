
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

export type TransactionType = 'Deposit' | 'Withdrawal'
export type TransactionStatus = 'Completed' | 'Pending' | 'Failed'
export type WalletAccount = 'Personal wallet' | 'Personal savings'

export interface Transaction {
  id: string
  name: string
  type: TransactionType
  date: string
  status: TransactionStatus
  amount: number
  description: string
  account?: WalletAccount
  recipient?: string
  ewalletProvider?: string
  recipientName?: string
  recipientMobile?: string
  recipientReference?: string
}

export interface WithdrawalRecipientDetails {
  ewalletProvider: string
  recipientName: string
  recipientMobile: string
  recipientReference: string
}

export interface SavingsTransaction {
  id: string
  date: string
  type: 'Add to savings' | 'Savings withdrawal'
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
  const savingsBalance = ref(2500)
  const savingsTransactions = ref<SavingsTransaction[]>([])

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
    .filter(item =>
      item.type === 'Deposit' &&
      item.status === 'Completed' &&
      (item.account ?? 'Personal wallet') === 'Personal wallet'
    )
    .reduce((sum, item) => sum + item.amount, 0))

  const totalWithdrawals = computed(() => transactions.value
    .filter(item =>
      item.type === 'Withdrawal' &&
      item.status === 'Completed' &&
      (item.account ?? 'Personal wallet') === 'Personal wallet'
    )
    .reduce((sum, item) => sum + Math.abs(item.amount), 0))

  function generateTransactionId() {
    const highestNumber = transactions.value.reduce((highest, transaction) => {
      const number = Number(transaction.id.replace(/\D/g, ''))
      return Math.max(highest, number)
    }, 2481)

    return `#NXB-${highestNumber + 1}`
  }

  function recordDeposit(
    amount: number,
    source: string,
    description = ''
  ) {
    if (
      !Number.isFinite(amount) ||
      amount < 50 ||
      amount > 50000 ||
      !source.trim()
    ) return false

    const transactionId = generateTransactionId()
    const details = [`Source: ${source.trim()}`, description.trim()]
      .filter(Boolean)
      .join(' — ')

    balance.value += amount

    transactions.value.unshift({
      id: transactionId,
      name: 'Personal deposit',
      type: 'Deposit',
      date: getLocalDateString(),
      status: 'Completed',
      amount,
      description: `Deposited to Personal wallet — ${details}`,
      account: 'Personal wallet'
    })

    return transactionId
  }

  function recordWithdrawal(
    amount: number,
    destination: string,
    reason = '',
    recipient = '',
    recipientDetails?: WithdrawalRecipientDetails
  ) {
    if (
      !Number.isFinite(amount) ||
      amount < 50 ||
      amount > 50000 ||
      amount > balance.value
    ) return false

    balance.value -= amount

    const transactionId = generateTransactionId()

    transactions.value.unshift({
      id: transactionId,
      name: 'Personal withdrawal',
      type: 'Withdrawal',
      date: getLocalDateString(),
      status: 'Completed',
      amount: -amount,
      description: reason.trim()
        ? `${destination} — ${reason.trim()}`
        : destination,
      account: 'Personal wallet',
      recipient: recipient.trim(),
      ...recipientDetails
    })

    return transactionId
  }

  function addToSavings(amount: number, description = '') {
    if (!Number.isFinite(amount) || amount < 50 || amount > 50000 || amount > balance.value) {
      return false
    }

    balance.value -= amount
    savingsBalance.value += amount
    savingsTransactions.value.unshift({
      id: `SAV-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
      date: getLocalDateString(),
      type: 'Add to savings',
      amount,
      description: description.trim() || 'Moved from personal wallet'
    })

    transactions.value.unshift({
      id: generateTransactionId(),
      name: 'Personal savings deposit',
      type: 'Withdrawal',
      date: getLocalDateString(),
      status: 'Completed',
      amount: -amount,
      description: 'Moved to personal savings'
    })
    return true
  }

  function withdrawFromSavings(amount: number, description = '') {
    if (!Number.isFinite(amount) || amount < 50 || amount > 50000 || amount > savingsBalance.value) {
      return false
    }

    savingsBalance.value -= amount
    balance.value += amount
    savingsTransactions.value.unshift({
      id: `SAV-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
      date: getLocalDateString(),
      type: 'Savings withdrawal',
      amount: -amount,
      description: description.trim() || 'Moved to personal wallet'
    })

    transactions.value.unshift({
      id: generateTransactionId(),
      name: 'Personal savings withdrawal',
      type: 'Deposit',
      date: getLocalDateString(),
      status: 'Completed',
      amount,
      description: 'Returned from personal savings'
    })
    return true
  }

  return {
    balance,
    savingsBalance,
    savingsTransactions,
    transactions,
    totalDeposits,
    totalWithdrawals,
    recordDeposit,
    recordWithdrawal,
    addToSavings,
    withdrawFromSavings
  }
})
