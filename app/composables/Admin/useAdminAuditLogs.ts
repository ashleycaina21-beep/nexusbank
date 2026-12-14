export type AuditActionType =
  | 'User Activity'
  | 'Group Activity'
  | 'Transaction Activity'
  | 'Administrative Action'
  | 'Issue Activity'

export interface AdminAuditLog {
  id: string
  timestamp: string
  administrator: string
  action: string
  actionType: AuditActionType
  module: string
  relatedUser: string
  relatedRecord: string
  description: string
}

type NewAuditLog = Omit<AdminAuditLog, 'id' | 'timestamp' | 'administrator'> & {
  administrator?: string
}

export function useAdminAuditLogs() {
  const logs = useState<AdminAuditLog[]>('nexusbank-admin-audit-logs', () => [
    {
      id: 'AUD-1004',
      timestamp: 'May 22, 2025, 10:42 AM',
      administrator: 'Admin Demo',
      action: 'Viewed transaction',
      actionType: 'Transaction Activity',
      module: 'Transactions',
      relatedUser: 'Ashley Shanne',
      relatedRecord: '#NBX-2481',
      description: 'Administrator viewed the transaction record and its details.'
    },
    {
      id: 'AUD-1003',
      timestamp: 'May 22, 2025, 9:18 AM',
      administrator: 'Admin Demo',
      action: 'Suspended user account',
      actionType: 'Administrative Action',
      module: 'User Management',
      relatedUser: 'Maria Cruz',
      relatedRecord: '#USR-381',
      description: 'A user account was suspended through User Management.'
    },
    {
      id: 'AUD-1002',
      timestamp: 'May 21, 2025, 4:05 PM',
      administrator: 'Admin Demo',
      action: 'Reviewed issue',
      actionType: 'Issue Activity',
      module: 'Issue Management',
      relatedUser: 'John Doe',
      relatedRecord: '#ISS-1041',
      description: 'Administrator reviewed a reported issue.'
    },
    {
      id: 'AUD-1001',
      timestamp: 'May 20, 2025, 2:31 PM',
      administrator: 'Admin Demo',
      action: 'Updated account status',
      actionType: 'Administrative Action',
      module: 'User Management',
      relatedUser: 'Carlo Reyes',
      relatedRecord: '#USR-288',
      description: 'An account status was updated by an administrator.'
    }
  ])

  const totalLogs = computed(() => logs.value.length)

  const userActivities = computed(
    () => logs.value.filter(log => log.actionType === 'User Activity').length
  )

  const groupActivities = computed(
    () => logs.value.filter(log => log.actionType === 'Group Activity').length
  )

  const administrativeActions = computed(
    () => logs.value.filter(log => log.actionType === 'Administrative Action').length
  )

  const transactionActivities = computed(
    () => logs.value.filter(log => log.actionType === 'Transaction Activity').length
  )

  const issueActivities = computed(
    () => logs.value.filter(log => log.actionType === 'Issue Activity').length
  )

  function addAuditLog(entry: NewAuditLog) {
    const newLog: AdminAuditLog = {
      ...entry,
      id: `AUD-${Date.now()}`,
      timestamp: new Date().toLocaleString('en-PH', {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      }),
      administrator: entry.administrator || 'Admin Demo'
    }

    logs.value.unshift(newLog)
    return newLog
  }

  function findAuditLog(logId: string) {
    return logs.value.find(log => log.id === logId) ?? null
  }

  return {
    logs,
    totalLogs,
    userActivities,
    groupActivities,
    administrativeActions,
    transactionActivities,
    issueActivities,
    addAuditLog,
    findAuditLog
  }
}