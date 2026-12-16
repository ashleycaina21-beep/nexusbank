
<script setup lang="ts">
import { useSidebar } from '~/composables/useSidebar'
const { isCollapsed, isHoverExpanded } = useSidebar()
</script>

<template>
  <div
    class="app-shell"
    :class="{ 'sidebar-is-collapsed': isCollapsed && !isHoverExpanded }"
  >
    <LayoutAppSidebar />

    <div class="main-area">
      <LayoutAppHeader />

      <main class="page-content">
        <slot />
      </main>
    </div>
  </div>
</template>

<style scoped>
.app-shell {
  --sidebar-current-width: 220px;
  --header-height: 76px;

  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  align-items: stretch;

  background: var(--color-background, #f5f8f5);
  color: var(--color-text, #26352f);

  font-family: var(--font-primary, 'DM Sans', sans-serif);
}

.app-shell.sidebar-is-collapsed {
  --sidebar-current-width: 76px;
}

.main-area {
  min-width: 0;
  min-height: 100vh;
  min-height: 100dvh;
  width: calc(100% - var(--sidebar-current-width));

  margin-left: var(--sidebar-current-width);
  padding-top: var(--header-height);

  display: flex;
  flex-direction: column;

  transition: width 0.28s ease, margin-left 0.28s ease;
}

.page-content {
  width: 100%;
  min-width: 0;
  max-width: 1600px;

  flex: 1 0 auto;
  margin: 0 auto;
  padding: 28px clamp(20px, 2.5vw, 40px) 36px;
}

/* TABLET */

@media (max-width: 1100px) {
  .page-content {
    padding: 24px 20px 30px;
  }

}

/* MOBILE */

@media (max-width: 760px) {
  .app-shell,
  .app-shell.sidebar-is-collapsed {
    --sidebar-current-width: 0px;
    --header-height: 62px;
  }

  .main-area {
    margin-left: 0;
  }

  .page-content {
    padding: 20px 16px 30px;
  }

}

@media (max-width: 480px) {
  .page-content {
    padding: 16px 12px 24px;
  }

}

/* ACCESSIBILITY */

@media (prefers-reduced-motion: reduce) {
  .main-area {
    transition: none;
  }
}
</style>

