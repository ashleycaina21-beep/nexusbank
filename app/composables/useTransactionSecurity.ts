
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
    'nexusbank-demo-security-pins',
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

  const MAX_ATTEMPTS = 3
  const LOCK_DURATION = 60 * 1000

  function isPinConfigured(userId: number) {
    return Boolean(securityPins.value[userId])
  }

  function isLocked(userId: number) {
    const lockTime = lockedUntil.value[userId] ?? 0

    if (Date.now() >= lockTime) {
      lockedUntil.value[userId] = 0
      failedAttempts.value[userId] = 0
      return false
    }

    return true
  }

  function remainingAttempts(userId: number) {
    return Math.max(
      0,
      MAX_ATTEMPTS - (failedAttempts.value[userId] ?? 0)
    )
  }

  function remainingLockSeconds(userId: number) {
    if (!isLocked(userId)) return 0

    return Math.ceil(
      ((lockedUntil.value[userId] ?? 0) - Date.now()) / 1000
    )
  }

  function recordAudit(
    userId: number,
    userName: string,
    action: string,
    details: string,
    status: 'Success' | 'Failed'
  ) {
    auditLogs.value.unshift({
      id: `SEC-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      userId,
      userName,
      action,
      details,
      date: new Date().toISOString(),
      status
    })

    // Keep the latest 200 demo audit entries.
    auditLogs.value = auditLogs.value.slice(0, 200)
  }

  function setupPin(
    userId: number,
    userName: string,
    pin: string,
    confirmation: string
  ) {
    if (!Number.isInteger(userId) || userId <= 0) {
      return {
        success: false,
        message: 'Invalid user account.'
      }
    }

    if (!/^\d{6}$/.test(pin)) {
      return {
        success: false,
        message: 'Your PIN must contain exactly 6 digits.'
      }
    }

    if (pin !== confirmation) {
      return {
        success: false,
        message: 'PIN confirmation does not match.'
      }
    }

    securityPins.value[userId] = pin
    failedAttempts.value[userId] = 0
    lockedUntil.value[userId] = 0

    recordAudit(
      userId,
      userName,
      'PIN Setup',
      'Transaction PIN was configured.',
      'Success'
    )

    return {
      success: true,
      message: 'Transaction PIN successfully configured.'
    }
  }

  function verifyPin(
    userId: number,
    userName: string,
    enteredPin: string,
    action: string
  ) {
    if (isLocked(userId)) {
      return {
        success: false,
        message: `Too many incorrect attempts. Try again in ${remainingLockSeconds(userId)} seconds.`
      }
    }

    if (!isPinConfigured(userId)) {
      return {
        success: false,
        message: 'Please configure your transaction PIN first.'
      }
    }

    if (!/^\d{6}$/.test(enteredPin)) {
      return {
        success: false,
        message: 'Enter your 6-digit transaction PIN.'
      }
    }

    if (securityPins.value[userId] !== enteredPin) {
      failedAttempts.value[userId] =
        (failedAttempts.value[userId] ?? 0) + 1

      const attemptsLeft = remainingAttempts(userId)

      recordAudit(
        userId,
        userName,
        'PIN Verification',
        `Failed verification for ${action}.`,
        'Failed'
      )

      if (attemptsLeft <= 0) {
        lockedUntil.value[userId] =
          Date.now() + LOCK_DURATION

        return {
          success: false,
          message: 'Three incorrect attempts. Verification locked for 60 seconds.'
        }
      }

      return {
        success: false,
        message: `Incorrect PIN. ${attemptsLeft} attempt(s) remaining.`
      }
    }

    failedAttempts.value[userId] = 0

    recordAudit(
      userId,
      userName,
      'PIN Verification',
      `Successful verification for ${action}.`,
      'Success'
    )

    return {
      success: true,
      message: 'PIN verified successfully.'
    }
  }

  function changePin(
    userId: number,
    userName: string,
    currentPin: string,
    newPin: string,
    confirmation: string
  ) {
    const verification = verifyPin(
      userId,
      userName,
      currentPin,
      'Change Transaction PIN'
    )

    if (!verification.success) {
      return verification
    }

    if (!/^\d{6}$/.test(newPin)) {
      return {
        success: false,
        message: 'Your new PIN must contain exactly 6 digits.'
      }
    }

    if (newPin !== confirmation) {
      return {
        success: false,
        message: 'New PIN confirmation does not match.'
      }
    }

    if (newPin === currentPin) {
      return {
        success: false,
        message: 'Your new PIN must be different from your current PIN.'
      }
    }

    securityPins.value[userId] = newPin

    recordAudit(
      userId,
      userName,
      'PIN Changed',
      'Transaction PIN was changed.',
      'Success'
    )

    return {
      success: true,
      message: 'Transaction PIN successfully changed.'
    }
  }

  function clearPin(userId: number, userName: string) {
    delete securityPins.value[userId]
    failedAttempts.value[userId] = 0
    lockedUntil.value[userId] = 0

    recordAudit(
      userId,
      userName,
      'PIN Reset',
      'Transaction PIN was reset.',
      'Success'
    )

    return {
      success: true,
      message: 'Transaction PIN reset successfully.'
    }
  }

  const totalSecurityEvents = computed(
    () => auditLogs.value.length
  )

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
