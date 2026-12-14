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
  rejectedBy: number[]
  requiredApprovals: number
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
  status: 'Completed'
  periodKey?: string
}

interface ApiUser {
  id: number
  email?: string
  fullName?: string
  firstName?: string | null
  lastName?: string | null
  nickname?: string | null
}

interface ApiListPage<T> {
  items?: T[]
  data?: T[]
}

function listFromApi<T>(value: T[] | ApiListPage<T> | null | undefined): T[] {
  if (Array.isArray(value)) return value
  if (value && Array.isArray(value.items)) return value.items
  if (value && Array.isArray(value.data)) return value.data
  return []
}

function displayName(user: ApiUser) {
  return user.nickname ||
    [user.firstName, user.lastName].filter(Boolean).join(' ') ||
    user.fullName ||
    user.email ||
    ''
}

export function useGroupWorkspace() {
  const { groups, loadLiveGroups } = useGroups()
  const { currentUser, users: authUsers } = useAuth()
  const { request, accessToken } = useApi()

  const users = useState<ApiUser[]>('nexusbank-directory-users', () => [])
  const requests = useState<GroupWithdrawalRequest[]>(
    'nexusbank-group-withdrawal-requests',
    () => []
  )
  const transactions = useState<GroupTransaction[]>(
    'nexusbank-group-transactions',
    () => []
  )
  const backendError = useState<string | null>(
    'nexusbank-group-workspace-error',
    () => null
  )

  const directoryUsers = computed(() => {
    const byId = new Map<number, ApiUser>()
    for (const user of [...users.value, ...authUsers.value]) {
      byId.set(user.id, { ...user, fullName: displayName(user) })
    }
    return [...byId.values()].map(user => ({
      id: user.id,
      name: displayName(user),
      email: user.email ?? ''
    }))
  })

  async function loadWorkspaceData() {
    if (!accessToken.value) {
      users.value = []
      requests.value = []
      transactions.value = []
      backendError.value = null
      return
    }

    const results = await Promise.allSettled([
      request<ApiUser[] | ApiListPage<ApiUser>>('/users'),
      request<unknown>('/withdrawalrequests'),
      request<unknown>('/transactions?scope=GROUP')
    ])

    const errors: string[] = []
    const [usersResult, requestsResult, transactionsResult] = results

    if (usersResult.status === 'fulfilled') {
      users.value = listFromApi(usersResult.value)
    } else {
      users.value = []
      errors.push('Unable to load the user directory.')
    }

    if (requestsResult.status === 'fulfilled') {
      const usersById = new Map(users.value.map(user => [user.id, displayName(user)]))
      requests.value = listFromApi(requestsResult.value as ApiListPage<any> | any[])
        .map((item: any) => ({
          id: Number(item.id),
          groupId: Number(item.groupId),
          amount: Number(item.amount) || 0,
          purpose: String(item.purpose ?? ''),
          requestedById: Number(item.requestedBy) || 0,
          requestedBy: usersById.get(Number(item.requestedBy)) ?? '',
          date: item.createdAt ? new Date(item.createdAt).toLocaleDateString() : '',
          status: ({
            pending: 'Pending',
            approved: 'Approved',
            rejected: 'Rejected',
            cancelled: 'Cancelled'
          } as Record<string, GroupRequestStatus>)[String(item.status).toLowerCase()] ?? 'Pending',
          approvedBy: (item.approvals ?? [])
            .filter((approval: any) => String(approval.decision).toLowerCase() === 'approved')
            .map((approval: any) => Number(approval.approverId)),
          rejectedBy: (item.approvals ?? [])
            .filter((approval: any) => String(approval.decision).toLowerCase() === 'rejected')
            .map((approval: any) => Number(approval.approverId)),
          requiredApprovals: Number(item.approvalsRequiredSnapshot) || 0
        }))
    } else {
      requests.value = []
      errors.push('Unable to load withdrawal requests.')
    }

    if (transactionsResult.status === 'fulfilled') {
      transactions.value = listFromApi(
        transactionsResult.value as ApiListPage<any> | any[]
      ).flatMap((item: any) => {
        const status = String(item.paymentStatus ?? item.status ?? '').toLowerCase()
        if (!['completed', 'success'].includes(status)) return []

        const type = String(item.type ?? '').toLowerCase()
        if (!['contribution', 'group_withdrawal', 'group_cash_out', 'withdrawal'].includes(type)) return []

        const accountUser = item.account?.user
        const person = accountUser ? displayName(accountUser) : ''
        return [{
          id: String(item.id),
          groupId: Number(item.groupId),
          type: type === 'contribution' ? 'Contribution' as const : 'Withdrawal' as const,
          memberId: Number(accountUser?.id ?? item.userId ?? 0),
          memberName: person,
          amount: Number(item.amount) || 0,
          date: item.createdAt ? new Date(item.createdAt).toISOString().slice(0, 10) : '',
          description: String(
            item.withdrawalRequest?.purpose ??
            item.contribution?.title ??
            item.referenceNo ??
            ''
          ),
          status: 'Completed' as const,
          ...(item.contribution?.dueDate
            ? { periodKey: String(item.contribution.dueDate).slice(0, 10) }
            : {})
        }]
      })
    } else {
      transactions.value = []
      errors.push('Unable to load group transactions.')
    }

    backendError.value = errors.length ? errors.join(' ') : null
  }

  if (import.meta.client) void loadWorkspaceData()

  const selectedGroup = (id: number) =>
    groups.value.find(group => group.id === id)

  const getMembers = (id: number) => {
    const group = selectedGroup(id)
    if (!group) return []

    return directoryUsers.value
      .filter(user => user.id === group.ownerId || group.memberIds.includes(user.id))
      .map(user => ({
        ...user,
        role: user.id === group.ownerId
          ? 'Owner'
          : group.adminIds?.includes(user.id)
            ? 'Administrator'
            : 'Member'
      }))
  }

  async function removeMember(groupId: number, memberId: number) {
    const group = selectedGroup(groupId)
    if (!canManageGroup(group)) return false
    if (memberId === group.ownerId || !group.memberIds.includes(memberId)) return false

    try {
      const memberships = listFromApi(await request<any[] | ApiListPage<any>>('/groupmembers'))
      const membership = memberships.find(item =>
        Number(item.groupId) === groupId && Number(item.userId) === memberId
      )
      if (!membership) return false
      await request(`/groupmembers/${membership.id}`, { method: 'DELETE' })
      await reloadGroupData()
      return true
    } catch (error) {
      setBackendError(error, 'Unable to remove the group member.')
      return false
    }
  }

  async function promoteMember(groupId: number, memberId: number) {
    const group = selectedGroup(groupId)
    if (!group || group.status === 'Closed' || group.ownerId !== currentUser.value?.id) return false
    if (memberId === group.ownerId || !group.memberIds.includes(memberId)) return false

    try {
      await request(`/groupmembers/${groupId}/members/${memberId}/role`, {
        method: 'PATCH',
        body: { role: 'ADMIN' }
      })
      await reloadGroupData()
      return true
    } catch (error) {
      setBackendError(error, 'Unable to promote the group member.')
      return false
    }
  }

  const availableUsers = (id: number, query = '') => {
    const group = selectedGroup(id)
    if (!group) return []
    const term = query.trim().toLowerCase()
    return directoryUsers.value.filter(user =>
      user.id !== currentUser.value?.id &&
      user.id !== group.ownerId &&
      !group.memberIds.includes(user.id) &&
      (!term || user.name.toLowerCase().includes(term) || user.email.toLowerCase().includes(term))
    )
  }

  async function addMembers(groupId: number, ids: number[]) {
    const group = selectedGroup(groupId)
    if (!canManageGroup(group)) return false

    const uniqueIds = [...new Set(ids)].filter(id =>
      directoryUsers.value.some(user => user.id === id) &&
      id !== group.ownerId &&
      !group.memberIds.includes(id)
    )
    if (!uniqueIds.length) return false

    try {
      await Promise.all(uniqueIds.map(userId =>
        request('/groupmembers', {
          method: 'POST',
          body: { groupId, userId, role: 'MEMBER' }
        })
      ))
      await reloadGroupData()
      return true
    } catch (error) {
      setBackendError(error, 'Unable to add group members.')
      return false
    }
  }

  async function leaveGroup(groupId: number) {
    const group = selectedGroup(groupId)
    if (!group || !currentUser.value || group.ownerId === currentUser.value.id) return false

    try {
      await request(`/groupwallets/${groupId}/leave`, { method: 'POST' })
      await reloadGroupData()
      return true
    } catch (error) {
      setBackendError(error, 'Unable to leave the group.')
      return false
    }
  }

  function canManageGroup(group: ReturnType<typeof selectedGroup>) {
    return Boolean(
      group &&
      group.status !== 'Closed' &&
      currentUser.value &&
      (
        group.ownerId === currentUser.value.id ||
        group.adminIds?.includes(currentUser.value.id)
      )
    )
  }

  function setBackendError(error: unknown, fallback: string) {
    backendError.value =
      typeof error === 'object' && error && 'message' in error
        ? String(error.message)
        : fallback
  }

  async function reloadGroupData() {
    await Promise.all([loadLiveGroups(), loadWorkspaceData()])
  }

  const getGroupTransactions = (id: number) =>
    transactions.value.filter(item => item.groupId === id)
  const getGroupRequests = (id: number) =>
    requests.value.filter(item => item.groupId === id)
  const getGroupCollected = (id: number) =>
    getGroupTransactions(id)
      .filter(item => item.type === 'Contribution' && item.status === 'Completed')
      .reduce((total, item) => total + Math.abs(Number(item.amount) || 0), 0)
  const getGroupWithdrawn = (id: number) =>
    getGroupTransactions(id)
      .filter(item => item.type === 'Withdrawal' && item.status === 'Completed')
      .reduce((total, item) => total + Math.abs(Number(item.amount) || 0), 0)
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
  const getGroupReservedWithdrawalAmount = (id: number, excludeRequestId?: number) =>
    requests.value
      .filter(request =>
        request.groupId === id &&
        request.status === 'Pending' &&
        request.id !== excludeRequestId
      )
      .reduce((total, request) => total + Math.max(0, Number(request.amount) || 0), 0)
  const getGroupAvailableBalance = (id: number, excludeRequestId?: number) =>
    Math.max(0, getGroupBalance(id) - getGroupReservedWithdrawalAmount(id, excludeRequestId))

  return {
    users: directoryUsers,
    requests,
    transactions,
    backendError,
    loadWorkspaceData,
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
    totalContributions: getGroupCollected,
    totalWithdrawals: getGroupWithdrawn
  }
}
