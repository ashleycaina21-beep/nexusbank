import { computed } from 'vue'
import { useGroups } from '~/composables/useGroups'
import { useGroupWorkspace } from '~/composables/useGroupWorkspace'

export type GroupStatus = 'Active' | 'Closed'

export interface AdminGroup {
  id: number
  name: string
  owner: string
  members: number
  balance: number
  status: GroupStatus
  description: string
  createdAt: string
}

export function useAdminGroups() {
  const { groups: sourceGroups } = useGroups()
  const { getGroupBalance, getMembers } = useGroupWorkspace()
  const backendError = 'Administrator group status changes are not configured in the backend.'

  const groups = computed<AdminGroup[]>(() => sourceGroups.value.map(group => ({
    id: group.id,
    name: group.name,
    owner: group.owner,
    members: getMembers(group.id).length,
    balance: getGroupBalance(group.id),
    status: group.status === 'Closed' ? 'Closed' : 'Active',
    description: '',
    createdAt: ''
  })))

  const totalGroups = computed(() => groups.value.length)
  const activeGroups = computed(() =>
    groups.value.filter(group => group.status === 'Active').length
  )
  const closedGroups = computed(() =>
    groups.value.filter(group => group.status === 'Closed').length
  )

  function findGroup(groupId: number) {
    return groups.value.find(group => group.id === groupId) ?? null
  }

  function updateGroupStatus(groupId: number, status: GroupStatus) {
    const group = findGroup(groupId)
    if (!group || group.status === status) return false
    return false
  }

  return {
    groups,
    totalGroups,
    activeGroups,
    closedGroups,
    findGroup,
    updateGroupStatus,
    backendError
  }
}
