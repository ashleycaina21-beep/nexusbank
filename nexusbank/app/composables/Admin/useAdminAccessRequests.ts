import { computed } from 'vue'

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
  const requests = useState<AdminAccessRequest[]>(
    'nexusbank-admin-access-requests',
    () => []
  )
  const backendError = 'Access requests are not configured in the backend.'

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
      .filter(request => request.requesterId === userId)
      .sort((a, b) => b.id.localeCompare(a.id, undefined, { numeric: true }))
  }

  function createAccessRequest(_reason: string) {
    return { success: false, message: backendError }
  }

  function updateRequestStatus(
    _id: string,
    _status: AccessRequestStatus,
    _note = ''
  ) {
    return false
  }

  function addAdminNote(_id: string, _note: string) {
    return false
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
    addAdminNote,
    backendError
  }
}
