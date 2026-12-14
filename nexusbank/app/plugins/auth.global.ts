export default defineNuxtPlugin(() => {
  const publicPaths = new Set(['/', '/landing', '/login', '/register', '/forgot-password'])

  addRouteMiddleware('session', to => {
    if (publicPaths.has(to.path) || to.path.startsWith('/receipts/')) return

    const sessionCookie = useCookie<unknown | null>('nexusbank-session')
    const accessToken = useCookie<string | null>('nexusbank-access-token')
    const currentUser = useState<unknown | null>(
      'nexusbank-current-user',
      () => sessionCookie.value
    )

    if (!accessToken.value || !currentUser.value) {
      return navigateTo('/login')
    }
  }, { global: true })
})
