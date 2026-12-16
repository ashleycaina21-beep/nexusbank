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
  const { users: registeredUsers } = useAuth()
  const { addAuditLog } = useAdminAuditLogs()
  const statusById = useState<Record<number, AdminUserStatus>>(
    'nexusbank-admin-user-status',
    () => ({})
  )

  // User Management displays the same registered demo accounts used by login.
  // Passwords are never copied into the administrator-facing view model.
  const users = computed<AdminUser[]>(() => registeredUsers.value.map(user => ({
    id: user.id,
    initials: user.name.split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase() ?? '').join(''),
    name: user.name,
    email: user.email,
    role: user.role,
    status: statusById.value[user.id] ?? 'Active',
    dateJoined: 'Demo account'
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
    addAuditLog({
      action: 'Deactivated user account (demo)',
      actionType: 'Administrative Action',
      module: 'User Management',
      relatedUser: user.name,
      relatedRecord: `#USR-${user.id}`,
      description: `Administrator demo marked ${user.name} (${user.email}) as inactive. The supplied API reference documents DELETE /api/users/:id for account deactivation.`
    })
    return true
  }

  function reactivateUser(userId: number) {
    const user = findUser(userId)
    if (!user || user.status === 'Active') return false
    statusById.value[userId] = 'Active'
    addAuditLog({
      action: 'Restored demo account access',
      actionType: 'Administrative Action',
      module: 'User Management',
      relatedUser: user.name,
      relatedRecord: `#USR-${user.id}`,
      description: `Administrator demo restored access for ${user.name} (${user.email}). The supplied API reference documents self-service POST /api/auth/reactivate-self with identity verification, not administrator reactivation.`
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
      addAuditLog({
        action: 'Updated user information (demo)',
        actionType: 'Administrative Action',
        module: 'User Management',
        relatedUser: account.name,
        relatedRecord: `#USR-${account.id}`,
        description: `Administrator demo updated ${changed.join(', ')} for ${account.name} (${account.email}).`
      })
    }
    return true
  }

  return { users, totalUsers, activeUsers, suspendedUsers, findUser, suspendUser, reactivateUser, updateUser }
}
