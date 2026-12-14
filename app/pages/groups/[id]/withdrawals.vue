<script setup lang="ts">
// Legacy route retained for old bookmarks. All withdrawal requests now use
// /groups/withdrawal-requests and the shared useGroupWorkspace ledger.
const route = useRoute()

await navigateTo(
  {
    path: '/groups/withdrawal-requests',
    query: { groupId: String(route.params.id) }
  },
  { replace: true }
)
</script>

<template>
  <main class="legacy-route-redirect" aria-live="polite">
    Redirecting to group withdrawal requests…
  </main>
</template>
