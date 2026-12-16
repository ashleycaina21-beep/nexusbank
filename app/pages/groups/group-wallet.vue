<script setup lang="ts">
definePageMeta({
  middleware: (to) => {
    const groupId = Number(to.query.groupId)
    const destination =
      Number.isSafeInteger(groupId) && groupId > 0
        ? `/groups/${groupId}`
        : '/groups'

    return navigateTo(destination, { replace: true })
  }
})
</script>
