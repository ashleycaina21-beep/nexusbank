
import { computed, watch } from 'vue'

export type UserRole = 'System Administrator' | 'User'

export interface AuthUser {
  id: number
  name: string
  email: string
  role: UserRole
  address?: string
  mobileNumber?: string
  birthDate?: string
}

interface DemoAccount extends AuthUser {
  password: string
}

interface AuthApiResponse {
  success: boolean
  message: string
  field?: 'email'
  user?: AuthUser
}

export const useAuth = () => {
  const users = useState<DemoAccount[]>(
    'nexusbank-demo-users',
    () => [
      {
        id: 1,
        name: 'Ashley Shanne',
        email: 'ashley@nexusbank.demo',
        password: 'Nexus123!',
        role: 'User'
      },
      {
        id: 2,
        name: 'John Doe',
        email: 'john@nexusbank.demo',
        password: 'Nexus123!',
        role: 'User'
      },
      {
        id: 3,
        name: 'Maria Cruz',
        email: 'maria@nexusbank.demo',
        password: 'Nexus123!',
        role: 'User'
      },
      {
        id: 4,
        name: 'Carlo Reyes',
        email: 'carlo@nexusbank.demo',
        password: 'Nexus123!',
        role: 'User'
      },
      {
        id: 99,
        name: 'NexusBank Administrator',
        email: 'admin@nexusbank.demo',
        password: 'Admin123!',
        role: 'System Administrator'
      },
      {
        id: 100,
        name: 'NexusBank Administrator 2',
        email: 'admin2@nexusbank.demo',
        password: 'Admin123!',
        role: 'System Administrator'
      },
      {
        id: 101,
        name: 'NexusBank Administrator 3',
        email: 'admin3@nexusbank.demo',
        password: 'Admin123!',
        role: 'System Administrator'
      },
      {
        id: 102,
        name: 'NexusBank Administrator 4',
        email: 'admin4@nexusbank.demo',
        password: 'Admin123!',
        role: 'System Administrator'
      }
    ]
  )

  const sessionCookie = useCookie<AuthUser | null>(
    'nexusbank-demo-session',
    {
      default: () => null,
      sameSite: 'lax',
      maxAge: 60 * 60 * 8
    }
  )

  const currentUser = useState<AuthUser | null>(
    'nexusbank-current-user',
    () => sessionCookie.value
  )

  watch(
    currentUser,
    value => {
      sessionCookie.value = value
    },
    { deep: true }
  )

  const isLoggedIn = computed(
    () => currentUser.value !== null
  )

  function getSafeUser(account: DemoAccount): AuthUser {
    return {
      id: account.id,
      name: account.name,
      email: account.email,
      role: account.role,
      address: account.address,
      mobileNumber: account.mobileNumber,
      birthDate: account.birthDate
    }
  }

  async function registerAccount(
    name: string,
    email: string,
    password: string
  ) {
    try {
      const result = await $fetch<AuthApiResponse>(
        '/api/auth/register',
        {
          method: 'POST',
          body: {
            name: name.trim(),
            email: email.trim().toLowerCase(),
            password
          }
        }
      )

      if (!result.success || !result.user) {
        return {
          success: false as const,
          field: result.field,
          message: result.message
        }
      }

      users.value.push({
        ...result.user,
        password
      })

      currentUser.value = result.user

      return {
        success: true as const,
        message: result.message
      }
    } catch {
      return {
        success: false as const,
        message: 'Registration failed. Please try again.'
      }
    }
  }

  async function loginWithEmail(
    email: string,
    password: string
  ) {
    const normalizedEmail = email.trim().toLowerCase()

    // Classroom demo account fallback.
    const demoAccount = users.value.find(
      account =>
        account.email.toLowerCase() === normalizedEmail &&
        account.password === password
    )

    // Allow seeded demo accounts to authenticate locally.
    if (demoAccount) {
      const statusById = useState<Record<number, 'Active' | 'Suspended'>>(
        'nexusbank-admin-user-status-v2',
        () => ({
          99: 'Active',
          100: 'Active',
          101: 'Active',
          102: 'Active'
        })
      )
      if (statusById.value[demoAccount.id] === 'Suspended') return false
      currentUser.value = getSafeUser(demoAccount)
      return true
    }

    // Normal backend authentication for other accounts.
    try {
      const result = await $fetch<AuthApiResponse>(
        '/api/auth/login',
        {
          method: 'POST',
          body: {
            email: normalizedEmail,
            password
          }
        }
      )

      if (result.success && result.user) {
        currentUser.value = result.user
        return true
      }
    } catch {
      // Authentication failed.
    }

    return false
  }

  function verifyCredentials(email: string, password: string) {
    const normalizedEmail = email.trim().toLowerCase()
    const demoAccount = users.value.find(
      account =>
        account.email.toLowerCase() === normalizedEmail &&
        account.password === password
    )
    if (!demoAccount) return false

    const statusById = useState<Record<number, 'Active' | 'Suspended'>>(
      'nexusbank-admin-user-status-v2',
      () => ({
        99: 'Active',
        100: 'Active',
        101: 'Active',
        102: 'Active'
      })
    )
    return statusById.value[demoAccount.id] !== 'Suspended'
  }

  async function updateProfile(
    updatedDetails: Partial<
      Pick<AuthUser, 'name' | 'email' | 'address' | 'mobileNumber' | 'birthDate'>
    >
  ) {
    if (!currentUser.value) {
      return {
        success: false,
        message: 'Please log in first.'
      }
    }

    try {
      const result = await $fetch<AuthApiResponse>(
        '/api/auth/profile',
        {
          method: 'PATCH',
          body: {
            id: currentUser.value.id,
            name: updatedDetails.name ?? currentUser.value.name,
            email: updatedDetails.email ?? currentUser.value.email,
            address: updatedDetails.address ?? currentUser.value.address ?? '',
            mobileNumber: updatedDetails.mobileNumber ?? currentUser.value.mobileNumber ?? '',
            birthDate: updatedDetails.birthDate ?? currentUser.value.birthDate ?? ''
          }
        }
      )

      if (!result.success || !result.user) {
        return {
          success: false,
          field: result.field,
          message: result.message
        }
      }

      currentUser.value = result.user

      const index = users.value.findIndex(
        user => user.id === result.user!.id
      )

      if (index !== -1) {
        users.value[index] = {
          ...users.value[index],
          ...result.user
        }
      }

      return {
        success: true,
        message: result.message
      }
    } catch {
      return {
        success: false,
        message: 'Unable to update your profile.'
      }
    }
  }

  async function deleteDemoAccount() {
    if (!currentUser.value) {
      return {
        success: false,
        message: 'Please log in first.'
      }
    }

    try {
      const result = await $fetch<{
        success: boolean
        message: string
      }>('/api/auth/account', {
        method: 'DELETE',
        body: {
          id: currentUser.value.id
        }
      })

      if (!result.success) return result

      users.value = users.value.filter(
        user => user.id !== currentUser.value?.id
      )

      currentUser.value = null
      sessionCookie.value = null

      return result
    } catch {
      return {
        success: false,
        message: 'Unable to remove this demo account.'
      }
    }
  }

  function logout() {
    currentUser.value = null
    sessionCookie.value = null
  }

  return {
    users,
    currentUser,
    isLoggedIn,
    registerAccount,
    loginWithEmail,
    verifyCredentials,
    logout,
    deleteDemoAccount,
    updateProfile
  }
}
