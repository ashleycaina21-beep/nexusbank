
<script setup lang="ts">
const { isCollapsed } = useSidebar()
</script>

<template>
  <div
    class="app-shell"
    :class="{ 'sidebar-is-collapsed': isCollapsed }"
  >
    <LayoutAppSidebar />

    <div class="main-area">
      <LayoutAppHeader />

      <main class="page-content">
        <slot />
      </main>

      <footer class="app-footer">
        <div class="footer-brand">
          <span class="footer-logo">N</span>
          <strong>NexusBank</strong>
        </div>

        <span class="footer-copyright">
          © 2026 NexusBank · Group Wallet Platform
        </span>
      </footer>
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

  transition: margin-left 0.28s ease;
}

.page-content {
  width: 100%;
  min-width: 0;
  max-width: 1600px;

  flex: 1 0 auto;
  margin: 0 auto;
  padding: 28px clamp(20px, 2.5vw, 40px) 36px;
}

/* FOOTER */

.app-footer {
  position: static;
  z-index: auto;
  flex-shrink: 0;
  margin-top: auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;

  padding: 12px 30px;

  border-top: 1px solid #e5ebe7;

  background: var(--color-surface, #ffffff);
  color: var(--color-muted, #66736d);

  font-family: var(--font-primary);
  font-size: 11px;
}

.footer-brand {
  display: flex;
  align-items: center;
  gap: 8px;
}

.footer-logo {
  width: 36px;
  height: 36px;

  display: grid;
  place-items: center;

  border-radius: 10px;

  background: #89d7b7;
  color: #19352e;

  font-size: 19px;
  font-weight: 800;
}

.footer-brand strong {
  color: #19352e;
  font-size: 12px;
  font-weight: 700;
}

.footer-copyright {
  font-size: 11px;
  font-weight: 400;
}

/* TABLET */

@media (max-width: 1100px) {
  .page-content {
    padding: 24px 20px 30px;
  }

  .app-footer {
    padding: 12px 20px;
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

  .app-footer {
    padding: 12px 16px;
  }

  .footer-copyright {
    font-size: 10px;
  }
}

@media (max-width: 480px) {
  .page-content {
    padding: 16px 12px 24px;
  }

  .app-footer {
    flex-direction: column;
    justify-content: center;
    gap: 8px;

    text-align: center;
  }
}

/* ACCESSIBILITY */

@media (prefers-reduced-motion: reduce) {
  .main-area {
    transition: none;
  }
}
</style>

