<script setup lang="ts">
defineProps<{
  title: string
  description?: string
  level?: 'h1' | 'h2'
}>()
</script>

<template>
  <section class="app-page-header">
    <div class="app-page-header-copy">
      <component :is="level || 'h1'" class="app-page-title">{{ title }}</component>
      <p v-if="description" class="app-page-description">{{ description }}</p>
    </div>
    <div v-if="$slots.actions" class="app-page-actions">
      <slot name="actions" />
    </div>
  </section>
</template>
