
<script setup lang="ts">
const { isCollapsed } = useSidebar()
</script>

<template>
  <div
    class="app-shell admin-shell"
    :class="{ 'sidebar-is-collapsed': isCollapsed }"
  >
    <LayoutAppSidebar />

    <div class="main-area">
      <LayoutAppHeader />

      <main class="page-content">
        <slot />
      </main>

      <footer class="app-footer">
        © 2026 NexusBank · Administration
      </footer>
    </div>
  </div>
</template>

<style>
.admin-shell {
  --sidebar-current-width: 220px;
  --admin-header-height: 76px;
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  align-items: stretch;
  overflow-x: clip;
  background: #f5f7f5;
}

.admin-shell.sidebar-is-collapsed {
  --sidebar-current-width: 76px;
}

.admin-shell .main-area {
  min-width: 0;
  min-height: 100vh;
  min-height: 100dvh;
  width: calc(100% - var(--sidebar-current-width));
  margin-left: var(--sidebar-current-width);
  padding-top: var(--admin-header-height);
  display: flex;
  flex-direction: column;
  transition: width 0.28s ease, margin-left 0.28s ease;
}

.admin-shell .page-content {
  width: 100%;
  min-width: 0;
  max-width: 1600px;
  flex: 1 0 auto;
  margin: 0 auto;
  padding: 24px 30px;
}

.admin-shell .app-footer {
  position: static;
  flex-shrink: 0;
  margin-top: auto;
  padding: 14px 30px;
  color: #87928c;
  font-size: 11px;
  border-top: 1px solid #e7ece8;
  background: #fff;
}

@media (max-width: 1100px) {
  .admin-shell .page-content {
    padding: 22px 20px;
  }
}

@media (max-width: 760px) {
  .admin-shell,
  .admin-shell.sidebar-is-collapsed {
    --sidebar-current-width: 0px;
    --admin-header-height: 62px;
  }

  .admin-shell .main-area {
    width: 100%;
    margin-left: 0;
    padding-top: 62px;
  }

  .admin-shell .page-content {
    padding: 20px 16px;
  }

  .admin-shell .app-footer {
    padding: 14px 16px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .admin-shell .main-area {
    transition: none;
  }
}
</style>