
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
  const balance = ref(0)
  const savingsBalance = ref(0)
  const savingsTransactions = ref<SavingsTransaction[]>([])
  const transactions = ref<Transaction[]>([])
  let accountId: number | null = null

  async function loadLiveData() {
    const { request, accessToken } = useApi()
    if (!accessToken.value) return

    try {
      const accounts = await request<Array<{ id: number; balance: unknown; status?: string }>>('/accounts')
      const account = accounts.find(item => item.status === 'active') ?? accounts[0]
      if (account) {
        accountId = account.id
        balance.value = Number(account.balance)
      }

      const liveTransactions = await request<Array<{
        id: number
        type: string
        amount: unknown
        status: string
        createdAt?: string
        statusNote?: string | null
        referenceNo?: string | null
      }>>('/transactions')

      transactions.value = liveTransactions
        .filter(item => item.type !== 'contribution')
        .map(item => {
          const amount = Number(item.amount)
          const withdrawal = /cash_out|withdraw|saving/i.test(item.type)
          return {
            id: item.referenceNo || `#NXB-${item.id}`,
            name: item.type.replaceAll('_', ' ').replace(/\b\w/g, letter => letter.toUpperCase()),
            type: withdrawal ? 'Withdrawal' : 'Deposit',
            date: item.createdAt?.slice(0, 10) || getLocalDateString(),
            status: item.status === 'success' || item.status === 'COMPLETED' ? 'Completed'
              : item.status === 'failed' ? 'Failed' : 'Pending',
            amount: withdrawal ? -amount : amount,
            description: item.statusNote || item.type
          }
        })
    } catch {
      // Keep the UI usable when the API is temporarily unavailable.
    }
  }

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

    if (accountId) {
      const { request } = useApi()
      void request(`/accounts/${accountId}/deposit`, {
        method: 'POST',
        body: { amount, paymentMethod: 'GCASH' }
      }).then(() => loadLiveData()).catch(() => undefined)
    }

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
    withdrawFromSavings,
    loadLiveData
  }
})
