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
  const logs = useState<AdminAuditLog[]>('nexusbank-admin-audit-logs', () => [])

  async function loadLiveLogs() {
    const { request } = useApi()
    try {
      const value = await request<Array<{
        id: number
        createdAt: string
        action: string
        entityType?: string
        details?: unknown
      }> | { items: Array<any> }>('/auditlogs')
      const list = Array.isArray(value) ? value : value.items || []
      logs.value = list.map(log => ({
        id: `AUD-${log.id}`,
        timestamp: log.createdAt,
        administrator: 'System Administrator',
        action: log.action,
        actionType: 'Administrative Action',
        module: log.entityType || 'System',
        relatedUser: '',
        relatedRecord: `#${log.entityType}-${log.id}`,
        description: typeof log.details === 'string' ? log.details : JSON.stringify(log.details || {})
      }))
    } catch {
      logs.value = []
    }
  }

  if (import.meta.client) void loadLiveLogs()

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
      administrator: entry.administrator || ''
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