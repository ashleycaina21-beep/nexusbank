import { computed, watch } from 'vue'

export type UserRole = 'System Administrator' | 'User'

export interface AuthUser {
  id: number
  name: string
  email: string
  role: UserRole
  isActive?: boolean
}

interface BackendUser {
  id: number
  email: string
  role: string
  fullName?: string
  firstName?: string | null
  lastName?: string | null
  nickname?: string | null
  isActive?: boolean
}

interface LoginResponse {
  accessToken: string
  tokenType: string
  expiresIn: number
  user: BackendUser
  requiresReactivation?: boolean
  email?: string
  message?: string
}

function mapBackendRole(role: string): UserRole {
  return role.toLowerCase() === 'admin' ? 'System Administrator' : 'User'
}

function mapBackendUser(user: BackendUser): AuthUser {
  return {
    id: user.id,
    name: user.fullName || [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email,
    email: user.email,
    role: mapBackendRole(user.role),
    isActive: user.isActive
  }
}

export const useAuth = () => {
  const { request, accessToken } = useApi()
  const users = useState<AuthUser[]>('nexusbank-live-users', () => [])
  const sessionCookie = useCookie<AuthUser | null>('nexusbank-session', {
    default: () => null,
    sameSite: 'lax',
    maxAge: 60 * 60 * 8
  })
  const currentUser = useState<AuthUser | null>('nexusbank-current-user', () => sessionCookie.value)

  watch(currentUser, value => {
    sessionCookie.value = value
  }, { deep: true })

  const isLoggedIn = computed(() => currentUser.value !== null && Boolean(accessToken.value))

  async function setLoginResponse(result: LoginResponse) {
    if (!result.accessToken || !result.user) return false
    accessToken.value = result.accessToken
    currentUser.value = mapBackendUser(result.user)
    await fetchProfile()
    return true
  }

  async function fetchProfile() {
    if (!accessToken.value) return null
    try {
      const profile = await request<BackendUser>('/auth/me')
      currentUser.value = mapBackendUser(profile)
      return currentUser.value
    } catch {
      return null
    }
  }

  async function registerAccount(name: string, email: string, password: string) {
    const parts = name.trim().split(/\s+/)
    const firstName = parts.shift() || name.trim()
    const lastName = parts.join(' ') || firstName

    try {
      await request<{ user: BackendUser }>('/auth/register', {
        method: 'POST',
        body: { firstName, lastName, email: email.trim().toLowerCase(), password }
      })
      const loggedIn = await loginWithEmail(email, password)
      return loggedIn
        ? { success: true as const, message: 'Account created successfully.' }
        : { success: false as const, message: 'Account created, but automatic login failed.' }
    } catch (error: unknown) {
      const apiError = error as { message?: string; status?: number }
      return {
        success: false as const,
        message: apiError.message || 'Registration failed. Please try again.',
        status: apiError.status
      }
    }
  }

  async function loginWithEmail(email: string, password: string) {
    try {
      const result = await request<LoginResponse>('/auth/login', {
        method: 'POST',
        body: { email: email.trim().toLowerCase(), password }
      })
      return await setLoginResponse(result)
    } catch (error: unknown) {
      const apiError = error as { message?: string }
      throw new Error(apiError.message || 'Incorrect email address or password.')
    }
  }

  async function requestLoginOtp(email: string, password: string) {
    try {
      return await request<{ sent: boolean; message: string; devOtp?: string }>('/auth/login/otp', {
        method: 'POST',
        body: { email: email.trim().toLowerCase(), password }
      })
    } catch (error: unknown) {
      const apiError = error as { message?: string }
      throw new Error(apiError.message || 'Unable to request login verification.')
    }
  }

  async function verifyLoginOtp(email: string, password: string, otp: string) {
    try {
      const result = await request<LoginResponse>('/auth/login/verify', {
        method: 'POST',
        body: { email: email.trim().toLowerCase(), password, otp }
      })
      return await setLoginResponse(result)
    } catch (error: unknown) {
      const apiError = error as { message?: string }
      throw new Error(apiError.message || 'Unable to verify login code.')
    }
  }

  async function loadUsers() {
    try {
      const value = await request<BackendUser[] | { items: BackendUser[] }>('/users')
      const list = Array.isArray(value) ? value : value.items || []
      users.value = list.map(mapBackendUser)
    } catch {
      users.value = []
    }
  }

  async function updateProfile(updatedDetails: Partial<Pick<AuthUser, 'name' | 'email'>>) {
    if (!currentUser.value) return { success: false, message: 'Please log in first.' }
    try {
      const [firstName, ...rest] = (updatedDetails.name ?? currentUser.value.name).trim().split(/\s+/)
      const profile = await request<BackendUser>(`/users/${currentUser.value.id}/profile`, {
        method: 'PUT',
        body: {
          firstName: firstName || '',
          lastName: rest.join(' ') || firstName || '',
          email: updatedDetails.email ?? currentUser.value.email
        }
      })
      currentUser.value = mapBackendUser(profile)
      return { success: true, message: 'Profile updated successfully.' }
    } catch (error: unknown) {
      const apiError = error as { message?: string }
      return { success: false, message: apiError.message || 'Unable to update your profile.' }
    }
  }

  async function logout() {
    try {
      await request('/auth/logout', { method: 'POST' })
    } catch {
      // Clear the local session even if the server rejects an expired token.
    }
    accessToken.value = null
    currentUser.value = null
    sessionCookie.value = null
  }

  async function deactivateAccount() {
    if (!currentUser.value) return { success: false, message: 'Please log in first.' }
    try {
      await request('/auth/deactivate-self', {
        method: 'POST',
        body: { currentPassword: '' }
      })
      await logout()
      return { success: true, message: 'Account deactivated successfully.' }
    } catch (error: unknown) {
      const apiError = error as { message?: string }
      return { success: false, message: apiError.message || 'Unable to deactivate this account.' }
    }
  }

  function verifyCredentials() {
    return true
  }

  return {
    users,
    currentUser,
    isLoggedIn,
    registerAccount,
    loginWithEmail,
    requestLoginOtp,
    verifyLoginOtp,
    verifyCredentials,
    fetchProfile,
    loadUsers,
    logout,
    deactivateAccount,
    updateProfile
  }
}
