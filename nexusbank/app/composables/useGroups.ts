
import { computed } from 'vue'

export type PaymentStatus = 'PAID' | 'PENDING'
export type ContributionFrequency = 'Weekly' | 'Monthly' | 'One-time'
export type GroupStatus = 'Active' | 'Closed'
export type JoinRequestStatus = 'Pending' | 'Approved' | 'Rejected' | 'Cancelled'

export interface GroupContributionSettings {
  contributionAmount: number
  frequency: ContributionFrequency
  targetAmount: number
  dueDate: string
}

export interface Group {
  id: number
  initial: string
  name: string
  owner: string
  ownerId: number | null
  memberIds: number[]
  adminIds?: number[]
  invitationCode: string
  balance: number
  openingBalance?: number
  members: number
  contributionAmount: number
  frequency: ContributionFrequency
  dueDate: string
  paymentStatus: PaymentStatus
  progress: number
  collectedAmount: number
  targetAmount: number
  status?: GroupStatus
  closedAt?: string
  terminationReason?: string
}

export interface GroupJoinRequest {
  id: number
  groupId: number
  userId: number
  userName: string
  userEmail: string
  invitationCode: string
  requestedAt: string
  status: JoinRequestStatus
  reviewedAt?: string
  reviewedBy?: number
  cancelledAt?: string
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

// DATE VALIDATION FIX
function isValidDateOnly(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false

  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, month - 1, day)

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  )
}

export const useGroups = () => {
  const groups = useState<Group[]>('nexusbank-groups', () => [])

  const selectedGroupId = useState<number>(
    'nexusbank-selected-group-id',
    () => groups.value[0]?.id ?? 1
  )

  const selectedGroup = computed(() =>
    groups.value.find(group => group.id === selectedGroupId.value) ??
    groups.value[0] ??
    null
  )

  const joinRequests = useState<GroupJoinRequest[]>(
    'nexusbank-group-join-requests',
    () => []
  )

  const nextRequestId = useState<number>(
    'nexusbank-next-join-request-id',
    () => 1
  )

  async function loadLiveGroups() {
    const { request, accessToken } = useApi()
    if (!accessToken.value) return

    try {
      const value = await request<Array<{
        id: number
        name: string
        ownerId: number
        ownerName?: string
        balance: unknown
        inviteCode: string
        status?: string
        members?: Array<{ userId: number; role?: string }>
        totalMembers?: number
      }> | { items: Array<any> }>('/groupwallets')
      const list = Array.isArray(value) ? value : value.items || []
      groups.value = list.map(wallet => {
        const memberIds = (wallet.members || []).map(member => member.userId)
        const adminIds = (wallet.members || [])
          .filter(member => member.role?.toLowerCase() === 'admin')
          .map(member => member.userId)
        const status: GroupStatus = (wallet.status || 'active').toLowerCase() === 'archived'
          || (wallet.status || '').toLowerCase() === 'closed'
          ? 'Closed'
          : 'Active'
        return {
          id: wallet.id,
          initial: wallet.name?.charAt(0).toUpperCase() || 'G',
          name: wallet.name,
          owner: wallet.ownerName || `User ${wallet.ownerId}`,
          ownerId: wallet.ownerId,
          memberIds,
          adminIds,
          invitationCode: wallet.inviteCode,
          balance: Number(wallet.balance || 0),
          openingBalance: 0,
          members: wallet.totalMembers ?? memberIds.length,
          contributionAmount: 0,
          frequency: 'Monthly',
          dueDate: '',
          paymentStatus: 'PENDING',
          progress: 0,
          collectedAmount: 0,
          targetAmount: 0,
          status
        }
      })
      if (!groups.value.some(group => group.id === selectedGroupId.value)) {
        selectedGroupId.value = groups.value[0]?.id ?? 1
      }
    } catch {
      groups.value = []
    }
  }

  if (import.meta.client) void loadLiveGroups()

  function normalizeInvitationCode(code: string) {
    return String(code ?? '').trim().toUpperCase()
  }

  function generateInvitationCode() {
    let code = ''

    do {
      const values = new Uint8Array(8)

      if (
        typeof globalThis.crypto !== 'undefined' &&
        typeof globalThis.crypto.getRandomValues === 'function'
      ) {
        globalThis.crypto.getRandomValues(values)
      } else {
        for (let index = 0; index < values.length; index++) {
          values[index] = Math.floor(Math.random() * 256)
        }
      }

      code = Array.from(
        values,
        value => CODE_ALPHABET[value % CODE_ALPHABET.length]
      ).join('')
    } while (
      groups.value.some(
        group => normalizeInvitationCode(group.invitationCode) === code
      )
    )

    return code
  }

  function repairInvitationCodes() {
    const usedCodes = new Set<string>()

    for (const group of groups.value) {
      let code = normalizeInvitationCode(group.invitationCode)

      if (!code || usedCodes.has(code)) {
        do {
          code = generateInvitationCode()
        } while (usedCodes.has(code))

        group.invitationCode = code
      }

      usedCodes.add(code)
    }
  }

  repairInvitationCodes()

  function isGroupOwner(group: Group, userId: number) {
    return group.ownerId === userId
  }

  function isGroupMember(group: Group, userId: number) {
    return group.ownerId === userId || group.memberIds.includes(userId)
  }

  function isGroupAdmin(group: Group, userId: number) {
    return group.ownerId === userId || Boolean(group.adminIds?.includes(userId))
  }

  function getUserGroups(userId: number) {
    return groups.value.filter(
      group => group.status !== 'Closed' && isGroupMember(group, userId)
    )
  }

  // Includes archived groups so former members can review historical records.
  function getUserGroupsIncludingClosed(userId: number) {
    return groups.value.filter(group => isGroupMember(group, userId))
  }

  function getGroupById(groupId: number) {
    return groups.value.find(group => group.id === groupId) ?? null
  }

  function getInvitationCode(groupId: number, userId: number) {
    const group = getGroupById(groupId)

    if (!group || !isGroupMember(group, userId)) return null

    return group.invitationCode
  }

  // CREATE GROUP WITH FINANCIAL CONFIGURATION
  function createGroup(
    name: string,
    userId: number,
    ownerName: string,
    settings?: GroupContributionSettings
  ) {
    const trimmedName = name.trim()

    if (!trimmedName) {
      return {
        success: false as const,
        message: 'Please enter a group name.'
      }
    }

    if (!Number.isInteger(userId) || userId <= 0) {
      return {
        success: false as const,
        message: 'Invalid user account.'
      }
    }

    if (!settings) {
      return {
        success: false as const,
        message: 'Please configure the group contributions.'
      }
    }

    const contributionAmount = Number(settings.contributionAmount)
    const targetAmount = Number(settings.targetAmount)
    const frequency = settings.frequency
    const dueDate = String(settings.dueDate ?? '').trim()

    if (!Number.isFinite(contributionAmount) || contributionAmount <= 0) {
      return {
        success: false as const,
        message: 'Contribution amount must be greater than zero.'
      }
    }

    if (!Number.isFinite(targetAmount) || targetAmount <= 0) {
      return {
        success: false as const,
        message: 'Collection target must be greater than zero.'
      }
    }

    if (!['Weekly', 'Monthly', 'One-time'].includes(frequency)) {
      return {
        success: false as const,
        message: 'Please select a valid contribution frequency.'
      }
    }

    if (!isValidDateOnly(dueDate)) {
      return {
        success: false as const,
        message: 'Please enter a valid payment due date.'
      }
    }

    const newId = groups.value.reduce(
      (highest, group) => Math.max(highest, group.id),
      0
    ) + 1

    const newGroup: Group = {
      id: newId,
      initial: trimmedName.charAt(0).toUpperCase(),
      name: trimmedName,
      owner: ownerName.trim(),
      ownerId: userId,
      memberIds: [],
      invitationCode: generateInvitationCode(),
      balance: 0,
      openingBalance: 0,
      members: 1,
      contributionAmount,
      frequency,
      dueDate,
      paymentStatus: 'PENDING',
      progress: 0,
      collectedAmount: 0,
      targetAmount,
      status: 'Active'
    }

    selectedGroupId.value = newGroup.id
    const { request } = useApi()
    void request('/groupwallets', {
      method: 'POST',
      body: {
        name: trimmedName,
        ownerId: userId,
        inviteCode: newGroup.invitationCode,
        approvalsRequired: 2
      }
    }).then(() => loadLiveGroups()).catch(() => undefined)

    return {
      success: true as const,
      group: newGroup,
      message: 'Group created successfully with contribution settings.'
    }
  }

  // UPDATE GROUP CONTRIBUTION SETTINGS
  function updateContributionSettings(
    groupId: number,
    userId: number,
    settings: GroupContributionSettings
  ) {
    const group = getGroupById(groupId)

    if (!group) {
      return {
        success: false as const,
        message: 'Group not found.'
      }
    }

    if (!isGroupOwner(group, userId)) {
      return {
        success: false as const,
        message: 'Only the Group Owner can update contribution settings.'
      }
    }

    if (group.status === 'Closed') {
      return {
        success: false as const,
        message: 'Closed groups cannot be edited.'
      }
    }

    const amount = Number(settings.contributionAmount)
    const target = Number(settings.targetAmount)
    const dueDate = String(settings.dueDate ?? '').trim()

    if (!Number.isFinite(amount) || amount <= 0) {
      return {
        success: false as const,
        message: 'Enter a valid contribution amount.'
      }
    }

    if (!Number.isFinite(target) || target <= 0) {
      return {
        success: false as const,
        message: 'Enter a valid collection target.'
      }
    }

    if (!['Weekly', 'Monthly', 'One-time'].includes(settings.frequency)) {
      return {
        success: false as const,
        message: 'Select a valid contribution frequency.'
      }
    }

    if (!isValidDateOnly(dueDate)) {
      return {
        success: false as const,
        message: 'Select a valid payment due date.'
      }
    }

    group.contributionAmount = amount
    group.targetAmount = target
    group.frequency = settings.frequency
    group.dueDate = dueDate

    return {
      success: true as const,
      group,
      message: 'Contribution settings updated successfully.'
    }
  }

  // SUBMIT MEMBERSHIP REQUEST
  function joinGroup(
    invitationCode: string,
    userId: number,
    userName = '',
    userEmail = ''
  ) {
    const normalizedCode = normalizeInvitationCode(invitationCode)

    if (!normalizedCode) {
      return {
        success: false as const,
        message: 'Please enter an invitation code.'
      }
    }

    if (!Number.isInteger(userId) || userId <= 0) {
      return {
        success: false as const,
        message: 'Please log in before joining a group.'
      }
    }

    const group = groups.value.find(
      item => normalizeInvitationCode(item.invitationCode) === normalizedCode
    )

    if (!group) {
      return {
        success: false as const,
        message: 'Invalid invitation code.'
      }
    }

    if (group.status === 'Closed') {
      return {
        success: false as const,
        message: 'This group is closed.'
      }
    }

    if (isGroupMember(group, userId)) {
      return {
        success: false as const,
        message: 'You already belong to this group.'
      }
    }

    const existingRequest = joinRequests.value.find(
      request =>
        request.groupId === group.id &&
        request.userId === userId &&
        request.status === 'Pending'
    )

    if (existingRequest) {
      return {
        success: false as const,
        message: 'You already have a pending request for this group.'
      }
    }

    const request: GroupJoinRequest = {
      id: nextRequestId.value++,
      groupId: group.id,
      userId,
      userName: userName.trim() || `User ${userId}`,
      userEmail: userEmail.trim().toLowerCase(),
      invitationCode: normalizedCode,
      requestedAt: new Date().toISOString(),
      status: 'Pending'
    }

    joinRequests.value.push(request)
    const { request: apiRequest } = useApi()
    void apiRequest('/groupmembers/join', {
      method: 'POST',
      body: { inviteCode: normalizedCode }
    }).then(() => loadLiveGroups()).catch(() => undefined)

    return {
      success: true as const,
      request,
      group,
      message: 'Your request has been sent to the Group Owner for approval.'
    }
  }

  // CANCEL OWN PENDING REQUEST
  function cancelJoinRequest(requestId: number, userId: number) {
    const request = joinRequests.value.find(item => item.id === requestId)

    if (!request) {
      return {
        success: false as const,
        message: 'Join request not found.'
      }
    }

    if (request.userId !== userId) {
      return {
        success: false as const,
        message: 'You can only cancel your own request.'
      }
    }

    if (request.status !== 'Pending') {
      return {
        success: false as const,
        message: 'Only pending requests can be cancelled.'
      }
    }

    request.status = 'Cancelled'
    request.cancelledAt = new Date().toISOString()

    return {
      success: true as const,
      request,
      message: 'Your join request has been cancelled.'
    }
  }

  // OWNER APPROVAL OR REJECTION
  function reviewJoinRequest(
    requestId: number,
    ownerId: number,
    decision: 'Approved' | 'Rejected'
  ) {
    const request = joinRequests.value.find(item => item.id === requestId)

    if (!request) {
      return {
        success: false as const,
        message: 'Join request not found.'
      }
    }

    const group = getGroupById(request.groupId)

    if (!group) {
      return {
        success: false as const,
        message: 'Group not found.'
      }
    }

    if (!isGroupOwner(group, ownerId)) {
      return {
        success: false as const,
        message: 'Only the Group Owner can approve or reject requests.'
      }
    }

    if (request.status !== 'Pending') {
      return {
        success: false as const,
        message: 'This request has already been reviewed.'
      }
    }

    if (group.status === 'Closed') {
      return {
        success: false as const,
        message: 'This group is closed.'
      }
    }

    request.status = decision
    request.reviewedAt = new Date().toISOString()
    request.reviewedBy = ownerId

    if (decision === 'Approved') {
      if (!isGroupMember(group, request.userId)) {
        group.memberIds.push(request.userId)
      }

      group.members = group.memberIds.length + 1

      return {
        success: true as const,
        request,
        group,
        message: `${request.userName} has been approved and added to the group.`
      }
    }

    return {
      success: true as const,
      request,
      group,
      message: `${request.userName}'s request has been rejected.`
    }
  }

  function approveJoinRequest(requestId: number, ownerId: number) {
    return reviewJoinRequest(requestId, ownerId, 'Approved')
  }

  function rejectJoinRequest(requestId: number, ownerId: number) {
    return reviewJoinRequest(requestId, ownerId, 'Rejected')
  }

  function getPendingJoinRequests(groupId: number, userId: number) {
    const group = getGroupById(groupId)

    if (!group || !isGroupOwner(group, userId)) return []

    return joinRequests.value.filter(
      request => request.groupId === groupId && request.status === 'Pending'
    )
  }

  function getMyJoinRequests(userId: number) {
    return joinRequests.value.filter(request => request.userId === userId)
  }

  function getGroupJoinRequests(groupId: number, userId: number) {
    const group = getGroupById(groupId)

    if (!group || !isGroupOwner(group, userId)) return []

    return joinRequests.value.filter(request => request.groupId === groupId)
  }

  function regenerateInvitationCode(groupId: number, userId: number) {
    const group = getGroupById(groupId)

    if (!group) {
      return {
        success: false as const,
        message: 'Group not found.'
      }
    }

    if (!isGroupOwner(group, userId)) {
      return {
        success: false as const,
        message: 'Only the Group Owner can regenerate the invitation code.'
      }
    }

    if (group.status === 'Closed') {
      return {
        success: false as const,
        message: 'Cannot regenerate a code for a closed group.'
      }
    }

    group.invitationCode = generateInvitationCode()

    return {
      success: true as const,
      invitationCode: group.invitationCode,
      message: 'Invitation code successfully regenerated.'
    }
  }

  return {
    groups,
    selectedGroupId,
    selectedGroup,
    joinRequests,
    isGroupOwner,
    isGroupMember,
    isGroupAdmin,
    getUserGroups,
    getUserGroupsIncludingClosed,
    getGroupById,
    loadLiveGroups,
    generateInvitationCode,
    getInvitationCode,
    createGroup,
    updateContributionSettings,
    joinGroup,
    cancelJoinRequest,
    reviewJoinRequest,
    approveJoinRequest,
    rejectJoinRequest,
    getPendingJoinRequests,
    getMyJoinRequests,
    getGroupJoinRequests,
    regenerateInvitationCode
  }
}
