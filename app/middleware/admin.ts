import { useAuth } from '~/composables/useAuth'

export default defineNuxtRouteMiddleware(() => {
  const { currentUser } = useAuth()
  if (!currentUser.value || currentUser.value.role !== 'System Administrator') {
    return navigateTo('/login')
  }
})
