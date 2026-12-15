export interface AdminSettings {
  applicationName: string
  description: string
  supportEmail: string
  minimumGroupMembers: number
  requiredWithdrawalApprovals: number
  sessionTimeout: number
  emailNotifications: boolean
  inAppNotifications: boolean
}

const emptySettings = (): AdminSettings => ({
  applicationName: '',
  description: '',
  supportEmail: '',
  minimumGroupMembers: 0,
  requiredWithdrawalApprovals: 0,
  sessionTimeout: 0,
  emailNotifications: false,
  inAppNotifications: false
})

export function useAdminSettings() {
  const settings = useState<AdminSettings>(
    'nexusbank-admin-settings',
    emptySettings
  )
  const savedSettings = useState<AdminSettings>(
    'nexusbank-admin-settings-saved',
    emptySettings
  )
  const backendError = 'Administrator settings are not configured in the backend.'

  function saveSettings() {
    return false
  }

  function resetSettings() {
    Object.assign(settings.value, emptySettings())
    Object.assign(savedSettings.value, emptySettings())
  }

  function hasUnsavedChanges() {
    return JSON.stringify(settings.value) !== JSON.stringify(savedSettings.value)
  }

  return {
    settings,
    savedSettings,
    saveSettings,
    resetSettings,
    hasUnsavedChanges,
    backendError
  }
}
