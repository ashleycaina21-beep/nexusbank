import { useAuth } from '~/composables/useAuth'

export default defineNuxtRouteMiddleware(() => {
  const currentUser = useState<{ role?: string } | null>('nexusbank-current-user', () => null)
  const accessToken = useCookie<string | null>('nexusbank-access-token')

  if (!accessToken.value || !currentUser.value) {
    return navigateTo('/login')
  }

  if (currentUser.value.role !== 'System Administrator' && currentUser.value.role !== 'ADMIN') {
    return navigateTo('/login')
  }
})
