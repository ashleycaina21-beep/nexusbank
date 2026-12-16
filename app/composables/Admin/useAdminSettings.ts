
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

const defaultSettings: AdminSettings = {
  applicationName: 'NexusBank',
  description: 'A group wallet platform for student organizations.',
  supportEmail: 'support@nexusbank.demo',
  minimumGroupMembers: 3,
  requiredWithdrawalApprovals: 2,
  sessionTimeout: 30,
  emailNotifications: true,
  inAppNotifications: true
}

export function useAdminSettings() {
  const settings = useState<AdminSettings>(
    'nexusbank-admin-settings',
    () => ({ ...defaultSettings })
  )

  const savedSettings = useState<AdminSettings>(
    'nexusbank-admin-settings-saved',
    () => ({ ...defaultSettings })
  )

  function saveSettings() {
    Object.assign(savedSettings.value, settings.value)
    return true
  }

  function resetSettings() {
    Object.assign(settings.value, defaultSettings)
    Object.assign(savedSettings.value, defaultSettings)
  }

  function hasUnsavedChanges() {
    return JSON.stringify(settings.value) !== JSON.stringify(savedSettings.value)
  }

  return {
    settings,
    savedSettings,
    saveSettings,
    resetSettings,
    hasUnsavedChanges
  }
}
