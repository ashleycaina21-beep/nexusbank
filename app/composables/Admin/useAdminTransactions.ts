import { computed } from 'vue'
import { useWallet } from '~/composables/useWallet'
import { useGroupWorkspace } from '~/composables/useGroupWorkspace'
import { useGroups } from '~/composables/useGroups'
import { useAuth } from '~/composables/useAuth'

export type TransactionStatus = 'Completed' | 'Pending' | 'Failed'

export interface AdminTransaction {
  id: string
  date: string
  user: string
  email: string
  type: string
  amount: number
  status: TransactionStatus
  reference: string
  description: string
}

export function useAdminTransactions() {
  const { transactions: personalTransactions } = useWallet()
  const { transactions: groupTransactions, users: directoryUsers } = useGroupWorkspace()
  const { groups } = useGroups()
  const { currentUser } = useAuth()

  // The admin transaction list is a read-only projection of the same ledgers
  // displayed in the personal and group areas of this frontend demo.
  const transactions = computed<AdminTransaction[]>(() => {
    const personal = personalTransactions.value.map(transaction => ({
      id: transaction.id,
      date: transaction.date,
      user: currentUser.value?.name ?? 'Current demo user',
      email: currentUser.value?.email ?? '',
      type: transaction.type,
      amount: Math.abs(transaction.amount),
      status: transaction.status,
      reference: transaction.id,
      description: transaction.description
    }))

    const group = groupTransactions.value.map(transaction => {
      const member = directoryUsers.value.find(user => user.id === transaction.memberId)
      const groupName = groups.value.find(item => item.id === transaction.groupId)?.name ?? 'Group wallet'
      return {
        id: transaction.id,
        date: transaction.date,
        user: transaction.memberName,
        email: member?.email ?? '',
        type: transaction.type === 'Contribution' ? 'Group Contribution' : 'Group Withdrawal',
        amount: Math.abs(transaction.amount),
        status: transaction.status as TransactionStatus,
        reference: transaction.id,
        description: `${groupName} — ${transaction.description}`
      }
    })

    return [...personal, ...group]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  })

  const totalTransactions = computed(() => transactions.value.length)
  const completedTransactions = computed(() =>
    transactions.value.filter(transaction => transaction.status === 'Completed').length
  )
  const pendingTransactions = computed(() =>
    transactions.value.filter(transaction => transaction.status === 'Pending').length
  )
  const failedTransactions = computed(() =>
    transactions.value.filter(transaction => transaction.status === 'Failed').length
  )
  const totalTransactionAmount = computed(() =>
    transactions.value.reduce((total, transaction) => total + transaction.amount, 0)
  )

  function findTransaction(transactionId: string) {
    return transactions.value.find(transaction => transaction.id === transactionId) ?? null
  }

  return {
    transactions, totalTransactions, completedTransactions, pendingTransactions,
    failedTransactions, totalTransactionAmount, findTransaction
  }
}
