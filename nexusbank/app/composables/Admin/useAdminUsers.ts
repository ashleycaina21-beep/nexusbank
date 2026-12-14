import { computed } from 'vue'
import { useAuth } from '~/composables/useAuth'
import { useAdminAuditLogs } from './useAdminAuditLogs'

export type AdminUserStatus = 'Active' | 'Suspended'

export interface AdminUser {
  id: number
  initials: string
  name: string
  email: string
  role: string
  status: AdminUserStatus
  dateJoined: string
}

export function useAdminUsers() {
  const { users: registeredUsers, loadUsers } = useAuth()
  const { addAuditLog } = useAdminAuditLogs()
  const statusById = useState<Record<number, AdminUserStatus>>(
    'nexusbank-admin-user-status',
    () => ({})
  )
  if (import.meta.client) void loadUsers()

  // User Management displays live accounts returned by the users endpoint.
  const users = computed<AdminUser[]>(() => registeredUsers.value.map(user => ({
    id: user.id,
    initials: user.name.split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase() ?? '').join(''),
    name: user.name,
    email: user.email,
    role: user.role,
    status: statusById.value[user.id] ?? (user.isActive === false ? 'Suspended' : 'Active'),
    dateJoined: ''
  })))

  const totalUsers = computed(() => users.value.length)
  const activeUsers = computed(() => users.value.filter(user => user.status === 'Active').length)
  const suspendedUsers = computed(() => users.value.filter(user => user.status === 'Suspended').length)

  function findUser(userId: number) {
    return users.value.find(user => user.id === userId) ?? null
  }

  function suspendUser(userId: number) {
    const user = findUser(userId)
    if (!user || user.status === 'Suspended') return false
    statusById.value[userId] = 'Suspended'
    const { request } = useApi()
    void request(`/users/${userId}/status`, {
      method: 'PATCH',
      body: { isActive: false }
    }).catch(() => undefined)
    addAuditLog({
      action: 'Deactivated user account',
      actionType: 'Administrative Action',
      module: 'User Management',
      relatedUser: user.name,
      relatedRecord: `#USR-${user.id}`,
      description: `Administrator marked ${user.name} (${user.email}) as inactive.`
    })
    return true
  }

  function reactivateUser(userId: number) {
    const user = findUser(userId)
    if (!user || user.status === 'Active') return false
    statusById.value[userId] = 'Active'
    const { request } = useApi()
    void request(`/users/${userId}/status`, {
      method: 'PATCH',
      body: { isActive: true }
    }).catch(() => undefined)
    addAuditLog({
      action: 'Restored account access',
      actionType: 'Administrative Action',
      module: 'User Management',
      relatedUser: user.name,
      relatedRecord: `#USR-${user.id}`,
      description: `Administrator restored access for ${user.name} (${user.email}).`
    })
    return true
  }

  function updateUser(userId: number, updates: Partial<Omit<AdminUser, 'id'>>) {
    const user = findUser(userId)
    const account = registeredUsers.value.find(item => item.id === userId)
    if (!user || !account) return false

    const changed: string[] = []
    if (typeof updates.name === 'string' && updates.name.trim() && updates.name !== account.name) {
      account.name = updates.name.trim()
      changed.push('name')
    }
    if (typeof updates.email === 'string' && updates.email.trim() && updates.email !== account.email) {
      account.email = updates.email.trim().toLowerCase()
      changed.push('email')
    }
    if (changed.length) {
      const [firstName, ...rest] = account.name.trim().split(/\s+/)
      const { request } = useApi()
      void request(`/users/${userId}`, {
        method: 'PATCH',
        body: {
          firstName: firstName || '',
          lastName: rest.join(' ') || firstName || '',
          email: account.email
        }
      }).catch(() => undefined)
      addAuditLog({
        action: 'Updated user information',
        actionType: 'Administrative Action',
        module: 'User Management',
        relatedUser: account.name,
        relatedRecord: `#USR-${account.id}`,
        description: `Administrator updated ${changed.join(', ')} for ${account.name} (${account.email}).`
      })
    }
    return true
  }

  return { users, totalUsers, activeUsers, suspendedUsers, findUser, suspendUser, reactivateUser, updateUser }
}
