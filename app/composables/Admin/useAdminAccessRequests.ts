
import { computed } from 'vue'
import { useAdminUsers } from './useAdminUsers'
import { useAuth } from '~/composables/useAuth'

export type AccessRequestStatus = 'Pending' | 'Approved' | 'Rejected'

export type AccessRequestType =
  | 'Account Reactivation'
  | 'Account Access Assistance'

export interface AdminAccessRequest {
  id: string
  requesterId?: number
  name: string
  email: string
  requestType: AccessRequestType
  dateSubmitted: string
  reason: string
  previousStatus: string
  status: AccessRequestStatus
  adminNote: string
}

export function useAdminAccessRequests() {
  const { users: registeredUsers, currentUser } = useAuth()
  const { users, reactivateUser } = useAdminUsers()

  const requests = useState<AdminAccessRequest[]>(
    'nexusbank-admin-access-requests',
    () => [
      {
        id: 'REQ-1001',
        requesterId: 3,
        name: 'Maria Cruz',
        email: 'maria@nexusbank.demo',
        requestType: 'Account Reactivation',
        dateSubmitted: 'May 22, 2025',
        reason: 'I would like to request the reactivation of my account so I can access my NexusBank profile again.',
        previousStatus: 'Suspended',
        status: 'Pending',
        adminNote: ''
      },
      {
        id: 'REQ-1002',
        requesterId: 2,
        name: 'John Doe',
        email: 'john@nexusbank.demo',
        requestType: 'Account Access Assistance',
        dateSubmitted: 'May 21, 2025',
        reason: 'I am having difficulty accessing my account and would like assistance reviewing my access.',
        previousStatus: 'Active',
        status: 'Pending',
        adminNote: ''
      },
      {
        id: 'REQ-1003',
        requesterId: 4,
        name: 'Carlo Reyes',
        email: 'carlo@nexusbank.demo',
        requestType: 'Account Reactivation',
        dateSubmitted: 'May 18, 2025',
        reason: 'I would like to have my account reviewed for reactivation.',
        previousStatus: 'Suspended',
        status: 'Approved',
        adminNote: 'Request reviewed and approved.'
      },
      {
        id: 'REQ-1004',
        requesterId: 1,
        name: 'Ashley Shanne',
        email: 'ashley@nexusbank.demo',
        requestType: 'Account Access Assistance',
        dateSubmitted: 'May 15, 2025',
        reason: 'I need help resolving an account access concern.',
        previousStatus: 'Active',
        status: 'Rejected',
        adminNote: 'Please submit additional information.'
      }
    ]
  )

  function getLocalDate() {
    const now = new Date()

    return now.toLocaleDateString('en-PH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  function getRequesterId(request: AdminAccessRequest) {
    if (request.requesterId) return request.requesterId

    return registeredUsers.value.find(
      user => user.email.toLowerCase() === request.email.toLowerCase()
    )?.id
  }

  function getNextRequestId() {
    const highest = requests.value.reduce((max, request) => {
      const number = Number(request.id.replace(/\D/g, ''))
      return Math.max(max, number)
    }, 1000)

    return `REQ-${highest + 1}`
  }

  const totalRequests = computed(() => requests.value.length)

  const pendingRequests = computed(() =>
    requests.value.filter(request => request.status === 'Pending').length
  )

  const approvedRequests = computed(() =>
    requests.value.filter(request => request.status === 'Approved').length
  )

  const rejectedRequests = computed(() =>
    requests.value.filter(request => request.status === 'Rejected').length
  )

  function findRequest(id: string) {
    return requests.value.find(request => request.id === id) ?? null
  }

  function getRequestsForUser(userId: number) {
    return requests.value
      .filter(request => getRequesterId(request) === userId)
      .sort((a, b) => b.id.localeCompare(a.id, undefined, { numeric: true }))
  }

  function createAccessRequest(reason: string) {
    const user = currentUser.value
    const cleanReason = reason.trim()

    if (!user) {
      return {
        success: false,
        message: 'Please log in before submitting a request.'
      }
    }

    if (user.role !== 'User') {
      return {
        success: false,
        message: 'Only member accounts can submit this request.'
      }
    }

    if (cleanReason.length < 10) {
      return {
        success: false,
        message: 'Please provide a more detailed explanation (at least 10 characters).'
      }
    }

    const existingPending = requests.value.some(
      request =>
        getRequesterId(request) === user.id &&
        request.requestType === 'Account Access Assistance' &&
        request.status === 'Pending'
    )

    if (existingPending) {
      return {
        success: false,
        message: 'You already have a pending access assistance request.'
      }
    }

    const account = users.value.find(item => item.id === user.id)

    requests.value.unshift({
      id: getNextRequestId(),
      requesterId: user.id,
      name: user.name,
      email: user.email,
      requestType: 'Account Access Assistance',
      dateSubmitted: getLocalDate(),
      reason: cleanReason,
      previousStatus: account?.status ?? 'Active',
      status: 'Pending',
      adminNote: ''
    })

    return {
      success: true,
      message: 'Your access assistance request has been submitted.'
    }
  }

  function updateRequestStatus(
    id: string,
    status: AccessRequestStatus,
    note = ''
  ) {
    const request = findRequest(id)

    if (!request || request.status !== 'Pending') return false

    if (
      status === 'Approved' &&
      request.requestType === 'Account Reactivation'
    ) {
      const account = users.value.find(
        user =>
          user.email.trim().toLowerCase() ===
          request.email.trim().toLowerCase()
      )

      if (!account) return false

      if (
        account.status === 'Suspended' &&
        !reactivateUser(account.id)
      ) {
        return false
      }
    }

    request.status = status
    request.adminNote = note.trim()

    return true
  }

  function addAdminNote(id: string, note: string) {
    const request = findRequest(id)
    const cleanNote = note.trim()

    if (!request || !cleanNote) return false

    request.adminNote = cleanNote
    return true
  }

  return {
    requests,
    totalRequests,
    pendingRequests,
    approvedRequests,
    rejectedRequests,
    findRequest,
    getRequestsForUser,
    createAccessRequest,
    updateRequestStatus,
    addAdminNote
  }
}
