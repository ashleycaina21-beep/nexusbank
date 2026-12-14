import { computed } from 'vue'

export interface SecurityAuditEntry {
  id: string
  userId: number
  userName: string
  action: string
  details: string
  date: string
  status: 'Success' | 'Failed'
}

export const useTransactionSecurity = () => {
  const securityPins = useState<Record<number, string>>(
    'nexusbank-security-pins',
    () => ({})
  )
  const failedAttempts = useState<Record<number, number>>(
    'nexusbank-security-failed-attempts',
    () => ({})
  )
  const lockedUntil = useState<Record<number, number>>(
    'nexusbank-security-locked-until',
    () => ({})
  )
  const auditLogs = useState<SecurityAuditEntry[]>(
    'nexusbank-security-audit-logs',
    () => []
  )

  const unsupportedResult = () => ({
    success: false,
    message: 'Transaction PIN verification is not supported by the configured backend API.'
  })

  function isPinConfigured(_userId: number) {
    return false
  }

  function isLocked(_userId: number) {
    return false
  }

  function remainingAttempts(_userId: number) {
    return 0
  }

  function remainingLockSeconds(_userId: number) {
    return 0
  }

  function recordAudit(
    _userId: number,
    _userName: string,
    _action: string,
    _details: string,
    _status: 'Success' | 'Failed'
  ) {
    return
  }

  function setupPin() {
    return unsupportedResult()
  }

  function verifyPin() {
    return unsupportedResult()
  }

  function changePin() {
    return unsupportedResult()
  }

  function clearPin() {
    return unsupportedResult()
  }

  const totalSecurityEvents = computed(() => auditLogs.value.length)

  return {
    securityPins,
    auditLogs,
    totalSecurityEvents,
    isPinConfigured,
    isLocked,
    remainingAttempts,
    remainingLockSeconds,
    setupPin,
    verifyPin,
    changePin,
    clearPin,
    recordAudit
  }
}
