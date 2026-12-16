
import { computed } from 'vue'
import { useGroups } from './useGroups'
import { useAuth } from './useAuth'

export type GroupRequestStatus =
  | 'Pending'
  | 'Approved'
  | 'Rejected'
  | 'Cancelled'

export interface GroupWithdrawalRequest {
  id: number
  groupId: number
  amount: number
  purpose: string
  requestedById: number
  requestedBy: string
  date: string
  status: GroupRequestStatus
  approvedBy: number[]
  adminApprovedBy: number[]
  rejectedBy: number[]
  adminCount: number
  requiredAdminApprovals: number
  eligibleMemberCount: number
  memberApprovalPercent: 60 | 80
  requiredMemberApprovals: number
}

export interface GroupTransaction {
  id: string
  groupId: number
  type: 'Contribution' | 'Withdrawal'
  memberId: number
  memberName: string
  amount: number
  date: string
  description: string
  status: 'Completed' | 'Pending' | 'Failed'

  // Identifies the contribution schedule being paid.
  // Withdrawals and older demo transactions may omit this.
  periodKey?: string

  // Additional contributions count toward the group balance but not scheduled dues.
  contributionKind?: 'scheduled' | 'additional'
}

const demoUsers = [
  { id: 1, name: 'Ashley Shanne', email: 'ashley@nexusbank.demo' },
  { id: 2, name: 'John Doe', email: 'john@nexusbank.demo' },
  { id: 3, name: 'Maria Cruz', email: 'maria@nexusbank.demo' },
  { id: 4, name: 'Carlo Reyes', email: 'carlo@nexusbank.demo' },
  { id: 5, name: 'Jamie Santos', email: 'jamie@nexusbank.demo' },
  { id: 6, name: 'Alex Garcia', email: 'alex@nexusbank.demo' },
  { id: 7, name: 'Taylor Flores', email: 'taylor@nexusbank.demo' },
  { id: 8, name: 'Jordan Dela Cruz', email: 'jordan@nexusbank.demo' },
  { id: 9, name: 'Sam Rivera', email: 'sam@nexusbank.demo' },
  { id: 10, name: 'Patricia Lim', email: 'patricia@nexusbank.demo' },
  { id: 11, name: 'Miguel Ramos', email: 'miguel@nexusbank.demo' },
  { id: 12, name: 'Nina Bautista', email: 'nina@nexusbank.demo' },
  { id: 13, name: 'Paolo Mendoza', email: 'paolo@nexusbank.demo' },
  { id: 14, name: 'Angela Torres', email: 'angela@nexusbank.demo' },
  { id: 15, name: 'Rafael Garcia', email: 'rafael@nexusbank.demo' },
  { id: 16, name: 'Sofia Navarro', email: 'sofia@nexusbank.demo' },
  { id: 17, name: 'Daniel Flores', email: 'daniel@nexusbank.demo' },
  { id: 18, name: 'Isabel Ramos', email: 'isabel@nexusbank.demo' },
  { id: 19, name: 'Gabriel Lim', email: 'gabriel@nexusbank.demo' },
  { id: 20, name: 'Chloe Reyes', email: 'chloe@nexusbank.demo' },
  { id: 21, name: 'Nathan Cruz', email: 'nathan@nexusbank.demo' },
  { id: 22, name: 'Mia Santos', email: 'mia@nexusbank.demo' },
  { id: 23, name: 'Ethan Dela Cruz', email: 'ethan@nexusbank.demo' },
  { id: 24, name: 'Liam Garcia', email: 'liam@nexusbank.demo' },
  { id: 25, name: 'Zoe Villanueva', email: 'zoe@nexusbank.demo' },
  { id: 26, name: 'Enzo Mercado', email: 'enzo@nexusbank.demo' }
]

function createContributionRecords(
  groupId: number,
  prefix: string,
  payments: { memberId: number; amount: number }[]
): GroupTransaction[] {
  return payments.map((payment, index) => {
    const user = demoUsers.find(
      item => item.id === payment.memberId
    )

    const day = String(index + 1).padStart(2, '0')

    return {
      id: `${prefix}-${String(index + 1).padStart(3, '0')}`,
      groupId,
      type: 'Contribution',
      memberId: payment.memberId,
      memberName: user?.name ?? `Demo Member ${payment.memberId}`,
      amount: payment.amount,
      date: `2026-12-${day}`,
      description: 'Recorded group contribution',
      status: 'Completed'
    }
  })
}

export function useGroupWorkspace() {
  const { groups } = useGroups()
  const { currentUser, users: authUsers } = useAuth()

  // --------------------------------------------------
  // USER DIRECTORY
  // --------------------------------------------------

  const users = useState(
    'nexusbank-directory-users',
    () => demoUsers
  )

  const directoryUsers = computed(() => {
    const byId = new Map<
      number,
      { id: number; name: string; email: string }
    >()

    for (const user of [...users.value, ...authUsers.value]) {
      byId.set(user.id, {
        id: user.id,
        name: user.name,
        email: user.email
      })
    }

    return [...byId.values()]
  })

  // --------------------------------------------------
  // WITHDRAWAL REQUESTS
  // --------------------------------------------------

  const requests = useState<GroupWithdrawalRequest[]>(
    'nexusbank-group-withdrawal-requests-v2',
    () => [
      {
        id: 1,
        groupId: 1,
        amount: 300,
        purpose: 'Project supplies',
        requestedById: 2,
        requestedBy: 'John Doe',
        date: 'Dec 6, 2026',
        status: 'Pending',
        approvedBy: [3],
        adminApprovedBy: [],
        rejectedBy: [],
        adminCount: 1,
        requiredAdminApprovals: 1,
        eligibleMemberCount: 7,
        memberApprovalPercent: 60,
        requiredMemberApprovals: 5
      },
      {
        id: 2,
        groupId: 1,
        amount: 450,
        purpose: 'Presentation printing',
        requestedById: 3,
        requestedBy: 'Maria Cruz',
        date: 'Dec 4, 2026',
        status: 'Approved',
        approvedBy: [1, 2, 4, 5, 6],
        adminApprovedBy: [1],
        rejectedBy: [],
        adminCount: 1,
        requiredAdminApprovals: 1,
        eligibleMemberCount: 7,
        memberApprovalPercent: 60,
        requiredMemberApprovals: 5
      }
    ]
  )

  // --------------------------------------------------
  // INITIAL DEMO TRANSACTIONS
  // --------------------------------------------------

  const groupOneTransactions = createContributionRecords(
    1,
    'ITE18',
    [1, 2, 3, 4, 5, 6, 7, 8].map(memberId => ({
      memberId,
      amount: 500
    }))
  )

  const groupTwoTransactions = createContributionRecords(
    2,
    'CSF',
    [
      ...[
        1, 3, 4, 5, 6, 7, 8, 9,
        10, 11, 12, 13, 14, 15, 16
      ].map(memberId => ({
        memberId,
        amount: 250
      })),
      { memberId: 17, amount: 150 }
    ]
  )

  const groupThreeTransactions = createContributionRecords(
    3,
    'TEAM',
    [1, 3, 4].map(memberId => ({
      memberId,
      amount: 300
    }))
  )

  const transactions = useState<GroupTransaction[]>(
    'nexusbank-group-transactions',
    () => [
      ...groupOneTransactions,
      ...groupTwoTransactions,
      ...groupThreeTransactions,
      {
        id: 'GRP-WD-2',
        groupId: 1,
        type: 'Withdrawal',
        memberId: 1,
        memberName: 'Ashley Shanne',
        amount: 450,
        date: '2026-12-04',
        description: 'Presentation printing',
        status: 'Completed'
      }
    ]
  )

  // --------------------------------------------------
  // GROUP HELPERS
  // --------------------------------------------------

  const selectedGroup = (id: number) =>
    groups.value.find(group => group.id === id)

  const getMembers = (id: number) => {
    const group = selectedGroup(id)

    if (!group) return []

    return directoryUsers.value
      .filter(user =>
        user.id === group.ownerId ||
        group.memberIds.includes(user.id)
      )
      .map(user => ({
        ...user,
        role: user.id === group.ownerId
          ? 'Owner'
          : group.adminIds?.includes(user.id)
            ? 'Administrator'
            : 'Member'
      }))
  }

  function removeMember(groupId: number, memberId: number) {
    const group = selectedGroup(groupId)
    if (!group || group.status === 'Closed') return false
    if (
      group.ownerId !== currentUser.value?.id &&
      !group.adminIds?.includes(currentUser.value?.id ?? -1)
    ) return false
    if (memberId === group.ownerId || !group.memberIds.includes(memberId)) return false

    group.memberIds = group.memberIds.filter(id => id !== memberId)
    group.adminIds = (group.adminIds ?? []).filter(id => id !== memberId)
    group.members = group.memberIds.length + 1
    return true
  }

  function promoteMember(groupId: number, memberId: number) {
    const group = selectedGroup(groupId)
    if (!group || group.status === 'Closed') return false
    if (group.ownerId !== currentUser.value?.id) return false
    if (memberId === group.ownerId || !group.memberIds.includes(memberId)) return false

    group.adminIds = [...new Set([...(group.adminIds ?? []), memberId])]
    return true
  }

  const availableUsers = (id: number, query = '') => {
    const group = selectedGroup(id)

    if (!group) return []

    const term = query.trim().toLowerCase()

    return directoryUsers.value.filter(user =>
      user.id !== currentUser.value?.id &&
      user.id !== group.ownerId &&
      !group.memberIds.includes(user.id) &&
      (
        !term ||
        user.name.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term)
      )
    )
  }

  // --------------------------------------------------
  // ADD MEMBERS
  // --------------------------------------------------

  function addMembers(groupId: number, ids: number[]) {
    const group = selectedGroup(groupId)

    if (
      !group ||
      group.status === 'Closed' ||
      group.ownerId !== currentUser.value?.id &&
      !group.adminIds?.includes(currentUser.value?.id ?? -1)
    ) {
      return false
    }

    const uniqueIds = [...new Set(ids)].filter(id =>
      directoryUsers.value.some(user => user.id === id) &&
      id !== group.ownerId &&
      !group.memberIds.includes(id)
    )

    group.memberIds.push(...uniqueIds)
    group.members = group.memberIds.length + 1

    return uniqueIds.length > 0
  }

  // --------------------------------------------------
  // LEAVE GROUP
  // --------------------------------------------------

  function leaveGroup(groupId: number) {
    const group = selectedGroup(groupId)

    if (
      !group ||
      !currentUser.value ||
      group.status === 'Closed' ||
      group.ownerId === currentUser.value.id
    ) {
      return false
    }

    group.memberIds = group.memberIds.filter(
      id => id !== currentUser.value!.id
    )

    group.members = group.memberIds.length + 1

    return true
  }

  // --------------------------------------------------
  // TRANSACTION HELPERS
  // --------------------------------------------------

  const getGroupTransactions = (id: number) =>
    transactions.value.filter(
      item => item.groupId === id
    )

  const getGroupRequests = (id: number) =>
    requests.value.filter(
      item => item.groupId === id
    )

  // Actual completed contributions from the transaction ledger.
  const getGroupCollected = (id: number) =>
    getGroupTransactions(id)
      .filter(item =>
        item.type === 'Contribution' &&
        item.status === 'Completed'
      )
      .reduce(
        (total, item) =>
          total + Math.abs(Number(item.amount) || 0),
        0
      )

  // Actual completed withdrawals from the transaction ledger.
  const getGroupWithdrawn = (id: number) =>
    getGroupTransactions(id)
      .filter(item =>
        item.type === 'Withdrawal' &&
        item.status === 'Completed'
      )
      .reduce(
        (total, item) =>
          total + Math.abs(Number(item.amount) || 0),
        0
      )

  // Net balance calculated from completed transactions.

  // Net balance calculated from the authoritative transaction ledger.
  // Includes the group's opening balance.
  const getGroupBalance = (id: number) => {
    const group = selectedGroup(id)

    if (!group) return 0

    return Math.max(
      0,
      Number(group.openingBalance ?? 0) +
      getGroupCollected(id) -
      getGroupWithdrawn(id)
    )
  }

  // Pending withdrawal requests reserve funds without creating a completed
  // transaction. This keeps the transaction ledger as the source of truth
  // for the actual balance while preventing the same funds being requested twice.
  const getGroupReservedWithdrawalAmount = (
    id: number,
    excludeRequestId?: number
  ) => requests.value
    .filter(request =>
      request.groupId === id &&
      request.status === 'Pending' &&
      request.id !== excludeRequestId
    )
    .reduce(
      (total, request) => total + Math.max(0, Number(request.amount) || 0),
      0
    )

  const getGroupAvailableBalance = (
    id: number,
    excludeRequestId?: number
  ) => Math.max(
    0,
    getGroupBalance(id) - getGroupReservedWithdrawalAmount(id, excludeRequestId)
  )

  const totalContributions = (id: number) =>
    getGroupCollected(id)

  const totalWithdrawals = (id: number) =>
    getGroupWithdrawn(id)

  return {
    users: directoryUsers,
    requests,
    transactions,

    selectedGroup,
    getMembers,
    availableUsers,
    addMembers,
    removeMember,
    promoteMember,
    leaveGroup,

    getGroupTransactions,
    getGroupRequests,

    getGroupCollected,
    getGroupWithdrawn,
    getGroupBalance,
    getGroupReservedWithdrawalAmount,
    getGroupAvailableBalance,

    totalContributions,
    totalWithdrawals
  }
}
