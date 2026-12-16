import { computed } from 'vue'
import { useGroups } from '~/composables/useGroups'
import { useGroupWorkspace } from '~/composables/useGroupWorkspace'
import { useGroupSettlement } from '~/composables/useGroupSettlement'
import { useAdminAuditLogs } from './useAdminAuditLogs'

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

const groupDescriptions: Record<number, string> = {
  1: 'A student project group managing shared project funds.',
  2: 'A student group maintaining funds for shared activities.',
  3: 'A project team wallet for shared expenses.'
}

export function useAdminGroups() {
  const { groups: sourceGroups } = useGroups()
  const { getGroupBalance, getMembers } = useGroupWorkspace()
  const { getSettlement } = useGroupSettlement()
  const { addAuditLog } = useAdminAuditLogs()

  // Group Monitoring reads the same reactive group records as the member-facing app.
  const groups = computed<AdminGroup[]>(() => sourceGroups.value.map(group => ({
    id: group.id,
    name: group.name,
    owner: group.owner,
    members: getMembers(group.id).length,
    balance: getGroupBalance(group.id),
    status: group.status === 'Closed' ? 'Closed' : 'Active',
    description: groupDescriptions[group.id] ?? 'Registered NexusBank group wallet.',
    createdAt: 'Demo record'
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

    // The documented API supports closing a group wallet. It does not define an
    // administrative "Under Review" status, so this mock action only records closure.
    if (status !== 'Closed') return false

    const source = sourceGroups.value.find(item => item.id === groupId)
    if (!source || source.status === 'Closed') return false
    if (!getSettlement(source).canTerminate) return false
    source.status = 'Closed'

    addAuditLog({
      action: 'Closed group wallet',
      actionType: 'Group Activity',
      module: 'Group Monitoring',
      relatedUser: source.owner,
      relatedRecord: `#GRP-${source.id}`,
      description: `Administrator demo closed ${source.name}.`
    })
    return true
  }

  return { groups, totalGroups, activeGroups, closedGroups, findGroup, updateGroupStatus }
}
