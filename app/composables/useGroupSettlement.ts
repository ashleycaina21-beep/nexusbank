import { useContributions } from './useContributions'
import type { Group } from './useGroups'
import { useGroupWorkspace } from './useGroupWorkspace'

export interface GroupSettlementCheck {
  key: string
  label: string
  passed: boolean
  detail: string
}

export function useGroupSettlement() {
  const { getGroupTransactions, getGroupRequests, getGroupBalance } =
    useGroupWorkspace()
  const { getMemberPaymentStatus } = useContributions()

  function getSettlement(group: Group) {
    const transactions = getGroupTransactions(group.id)
    const requests = getGroupRequests(group.id)
    const completedTransactions = transactions.filter(
      item => item.status === 'Completed'
    )
    const contributions = completedTransactions
      .filter(item => item.type === 'Contribution')
      .reduce((sum, item) => sum + Math.abs(item.amount), 0)
    const withdrawals = completedTransactions
      .filter(item => item.type === 'Withdrawal')
      .reduce((sum, item) => sum + Math.abs(item.amount), 0)
    const balance = Number(group.openingBalance ?? 0) + contributions - withdrawals
    const remainingCollection = Math.max(
      0,
      Number(group.targetAmount) - contributions
    )
    const memberIds = [
      ...new Set(
        [group.ownerId, ...group.memberIds]
          .filter((id): id is number =>
            id !== null && Number.isInteger(id) && id > 0
          )
      )
    ]
    const memberStatuses = memberIds.map(memberId =>
      getMemberPaymentStatus(group, memberId)
    )
    const overdueCount = memberStatuses.filter(status => status === 'Overdue').length
    const unsettledCount = memberStatuses.filter(status => status !== 'Paid').length
    const pendingContributions = transactions.filter(
      item => item.type === 'Contribution' && item.status === 'Pending'
    )
    const pendingRequests = requests.filter(
      request => request.status === 'Pending'
    )
    const ids = transactions.map(item => item.id)
    const recordsReconciled =
      ids.every(Boolean) &&
      new Set(ids).size === ids.length &&
      transactions.every(item =>
        Number.isFinite(item.amount) &&
        item.amount > 0 &&
        Boolean(item.date) &&
        Boolean(item.memberId)
      ) &&
      Math.abs(Number(group.collectedAmount) - contributions) < 0.005 &&
      Math.abs(Number(group.balance) - getGroupBalance(group.id)) < 0.005 &&
      Math.abs(balance - getGroupBalance(group.id)) < 0.005

    const checks: GroupSettlementCheck[] = [
      {
        key: 'contributions',
        label: 'All required member contributions are settled',
        passed: unsettledCount === 0,
        detail: unsettledCount
          ? `${unsettledCount} member contribution(s) remain unpaid.`
          : 'All members have paid the current required contribution.'
      },
      {
        key: 'overdue',
        label: 'No overdue contributions',
        passed: overdueCount === 0,
        detail: overdueCount
          ? `${overdueCount} overdue contribution(s) remain.`
          : 'No overdue contributions.'
      },
      {
        key: 'pending-contributions',
        label: 'No pending contribution payments',
        passed: pendingContributions.length === 0,
        detail: pendingContributions.length
          ? `${pendingContributions.length} contribution payment(s) are pending.`
          : 'No pending contribution payments.'
      },
      {
        key: 'withdrawal-requests',
        label: 'No pending withdrawal requests',
        passed: pendingRequests.length === 0,
        detail: pendingRequests.length
          ? `${pendingRequests.length} withdrawal request(s) are pending.`
          : 'No pending withdrawal requests.'
      },
      {
        key: 'balance',
        label: 'No remaining group funds',
        passed: balance === 0 && getGroupBalance(group.id) === 0,
        detail: `Available group funds: ₱${Math.max(0, balance).toFixed(2)}.`
      },
      {
        key: 'collection',
        label: 'Collection target is fully settled',
        passed: remainingCollection === 0,
        detail: `Remaining collection: ₱${remainingCollection.toFixed(2)}.`
      },
      {
        key: 'reconciliation',
        label: 'Financial records are reconciled',
        passed: recordsReconciled,
        detail: recordsReconciled
          ? 'Ledger and group financial totals match with unique transaction records.'
          : 'Ledger records contain duplicates, invalid amounts, or totals that do not match the group summary.'
      }
    ]

    return {
      checks,
      canTerminate: checks.every(check => check.passed),
      totalContributions: contributions,
      totalWithdrawals: withdrawals,
      availableBalance: Math.max(0, balance),
      remainingCollection,
      overdueCount,
      pendingContributionCount: pendingContributions.length,
      pendingWithdrawalCount: pendingRequests.length
    }
  }

  return { getSettlement }
}
