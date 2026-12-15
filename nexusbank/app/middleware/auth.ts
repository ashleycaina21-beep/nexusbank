export default defineNuxtRouteMiddleware(() => {
  const sessionCookie = useCookie<unknown | null>('nexusbank-session')
  const currentUser = useState<unknown | null>(
    'nexusbank-current-user',
    () => sessionCookie.value
  )
  const accessToken = useCookie<string | null>('nexusbank-access-token')

  if (!accessToken.value || !currentUser.value) {
    return navigateTo('/login')
  }
})
