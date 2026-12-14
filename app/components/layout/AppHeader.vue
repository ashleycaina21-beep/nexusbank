
<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'

const { currentUser } = useAuth()
const route = useRoute()

const { toggleMobileSidebar } = useSidebar()

const profileDestination = computed(() => route.path.startsWith('/admin') ? '/admin/settings' : '/profile')
const profileLabel = computed(() => route.path.startsWith('/admin') ? 'Administrator settings' : 'Open profile')

const isScrolled = ref(false)

function handleScroll() {
  isScrolled.value = window.scrollY > 20
}

onMounted(() => {
  handleScroll()
  window.addEventListener('scroll', handleScroll, { passive: true })
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
})

const userInitials = computed(() => {
  const name = currentUser.value?.name?.trim()

  if (!name) return 'GU'

  return name
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part.charAt(0).toUpperCase())
    .join('')
})

const pageTitle = computed(() => {
  const path = route.path

  const titles: Record<string, string> = {
    '/dashboard': 'Dashboard Overview',
    '/deposit': 'Personal Deposits',
    '/withdraw': 'Personal Withdrawals',
    '/transactions': 'Transaction History',
    '/groups': 'My Groups',
    '/groups/group-wallet': 'Group Wallet',
    '/groups/contributions': 'Contributions',
    '/groups/withdrawal-requests': 'Withdrawal Requests',
    '/profile': 'My Profile',
    '/admin': 'Administration',
    '/admin/users': 'User Management',
    '/admin/groups': 'Group Monitoring',
    '/admin/transactions': 'Transaction Monitoring',
    '/admin/issues': 'Issue Management',
    '/admin/audit-logs': 'Audit Logs',
    '/admin/access-requests': 'Access Requests',
    '/admin/settings': 'System Settings'
  }

  if (titles[path]) return titles[path]

  if (path.startsWith('/admin/')) {
    return 'Administration'
  }

  if (path.startsWith('/groups/')) {
    return 'Group Workspace'
  }

  return 'Your Financial Workspace'
})

const today = new Intl.DateTimeFormat('en-PH', {
  weekday: 'long',
  month: 'long',
  day: 'numeric'
}).format(new Date())
</script>

<template>
  <header
    class="app-header"
    :class="{ 'is-scrolled': isScrolled }"
  >
    <!-- LEFT SIDE -->
    <div class="header-left">

      <button
        class="mobile-menu-button"
        type="button"
        aria-label="Open navigation"
        title="Open navigation"
        @click="toggleMobileSidebar"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
        >
          <path d="M4 6h16" />
          <path d="M4 12h16" />
          <path d="M4 18h16" />
        </svg>
      </button>

      <div class="header-context">
        <span class="context-label">NEXUSBANK</span>

        <div class="context-title">
          {{ pageTitle }}
        </div>

        <div class="context-date">
          {{ today }}
        </div>
      </div>
    </div>

    <!-- RIGHT SIDE -->
    <div class="header-right">

      <!-- SEARCH -->
      <button
        class="header-icon"
        type="button"
        aria-label="Search"
        title="Search"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
        >
          <circle cx="10.8" cy="10.8" r="6.5" />
          <path d="m16 16 4 4" />
        </svg>
      </button>

      <!-- NOTIFICATIONS -->
      <button
        class="header-icon notification"
        type="button"
        aria-label="Notifications"
        title="Notifications"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
          <path d="M10 21h4" />
        </svg>

        <span class="notification-dot"></span>
      </button>

      <div class="header-divider"></div>

      <!-- PROFILE AVATAR -->
      <NuxtLink
        :to="profileDestination"
        class="header-profile"
        :aria-label="profileLabel"
        :title="profileLabel"
      >
        <div class="profile-avatar">
          {{ userInitials }}
          <span class="online-indicator"></span>
        </div>
      </NuxtLink>

    </div>
  </header>
</template>

<style scoped>
/* HEADER DEFAULT: WHITE */

.app-header {
  position: fixed;
  z-index: 90;
  top: 0;
  right: 0;
  left: var(--sidebar-current-width, 220px);
  height: 76px;

  display: flex;
  align-items: center;
  justify-content: space-between;

  padding: 0 30px;

  background: rgba(255, 255, 255, 0.97);
  border-bottom: 1px solid #e5ebe7;

  box-shadow: 0 2px 12px rgba(26, 49, 44, 0.04);

  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);

  transition:
    left 0.28s ease,
    background 0.3s ease,
    border-color 0.3s ease,
    box-shadow 0.3s ease;
}

/* GREEN WHEN PAGE IS SCROLLED */

.app-header.is-scrolled {
  background: rgba(255, 255, 255, 0.97);
  border-bottom-color: #e5ebe7;
  box-shadow: 0 2px 12px rgba(26, 49, 44, 0.04);
}

/* LEFT CONTENT */

.header-left {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}

.header-context {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.context-label {
  color: #428475;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 1.8px;
  transition: color 0.3s ease;
}

.context-title {
  color: #26332f;
  font-family: var(--font-primary);
  font-size: 15px;
  font-weight: 700;
  transition: color 0.3s ease;
}

.context-date {
  color: #87928c;
  font-family: var(--font-primary);
  font-size: 10px;
  transition: color 0.3s ease;
}

/* WHITE TEXT ON GREEN HEADER */

.is-scrolled .context-label {
  color: #428475;
  color: #89d7b7;
}

.is-scrolled .context-title {
  color: #26332f;
  color: #fff;
}

.is-scrolled .context-date {
  color: #78877f;
  color: rgba(232, 245, 237, 0.7);
}

/* MOBILE MENU */

.mobile-menu-button {
  display: none;
  width: 38px;
  height: 38px;
  place-items: center;
  border: 1px solid #e5ebe7;
  border-radius: 9px;
  background: #fff;
  color: #19352e;
  cursor: pointer;
  transition: all 0.25s ease;
}

.mobile-menu-button svg {
  width: 19px;
  height: 19px;
}

.mobile-menu-button:hover {
  background: #f0f7f3;
  border-color: #b8dccc;
}

.is-scrolled .mobile-menu-button {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.17);
  color: #fff;
}

/* RIGHT CONTENT */

.header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

/* ICON BUTTONS */

.header-icon {
  position: relative;
  width: 39px;
  height: 39px;
  display: grid;
  place-items: center;

  border: 1px solid #e5ebe7;
  border-radius: 11px;

  background: #fff;
  color: #42685a;

  cursor: pointer;
  transition: all 0.25s ease;
}

.header-icon svg {
  width: 19px;
  height: 19px;
}

.header-icon:hover {
  background: #f0f7f3;
  border-color: #b8dccc;
  transform: translateY(-1px);
}

/* GREEN HEADER ICONS */

.is-scrolled .header-icon {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.17);
  color: #e6f4ec;
}

.is-scrolled .header-icon:hover {
  background: rgba(137, 215, 183, 0.18);
  border-color: rgba(137, 215, 183, 0.4);
}

/* NOTIFICATION DOT */

.notification-dot {
  position: absolute;
  top: 7px;
  right: 7px;
  width: 7px;
  height: 7px;
  border: 1.5px solid #fff;
  border-radius: 50%;
  background: #e68b58;
}

.is-scrolled .notification-dot {
  border-color: #23483d;
}

/* DIVIDER */

.header-divider {
  width: 1px;
  height: 35px;
  margin: 0 5px;
  background: #e5ebe7;
  transition: background 0.3s ease;
}

.is-scrolled .header-divider {
  background: rgba(255, 255, 255, 0.2);
}

/* PROFILE AVATAR */

.header-profile {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 4px;
  border-radius: 12px;
  text-decoration: none;
  transition: background 0.25s ease;
}

.header-profile:hover {
  background: #f0f7f3;
}

.is-scrolled .header-profile:hover {
  background: rgba(255, 255, 255, 0.1);
}

.profile-avatar {
  position: relative;
  width: 41px;
  height: 41px;
  display: grid;
  place-items: center;

  border: 2px solid #d7eee2;
  border-radius: 50%;

  background: #e2f2e9;
  color: #285743;

  font-family: var(--font-primary);
  font-size: 11px;
  font-weight: 800;

  transition: all 0.3s ease;
}

.is-scrolled .profile-avatar {
  background: #89d7b7;
  border-color: rgba(137, 215, 183, 0.5);
  color: #1a312c;
}

/* ONLINE INDICATOR */

.online-indicator {
  position: absolute;
  right: -1px;
  bottom: 0;
  width: 10px;
  height: 10px;
  border: 2px solid #fff;
  border-radius: 50%;
  background: #83d6a6;
}

.is-scrolled .online-indicator {
  border-color: #285747;
}

/* TABLET */

@media (max-width: 900px) {
  .app-header {
    padding: 0 20px;
  }
}

/* MOBILE */

@media (max-width: 760px) {
  .app-header {
    left: 0;
    height: 62px;
    padding: 0 15px;
  }

  .mobile-menu-button {
    display: grid;
    width: 35px;
    height: 35px;
  }

  .header-left {
    gap: 9px;
    max-width: 65%;
  }

  .context-label {
    font-size: 8px;
  }

  .context-title {
    font-size: 12px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .context-date {
    display: none;
  }

  .header-right {
    gap: 7px;
  }

  .header-icon {
    width: 34px;
    height: 34px;
    border-radius: 9px;
  }

  .header-icon svg {
    width: 17px;
    height: 17px;
  }

  .header-divider {
    display: none;
  }

  .header-profile {
    padding: 2px;
  }

  .profile-avatar {
    width: 35px;
    height: 35px;
  }
}

/* SMALL MOBILE */

@media (max-width: 360px) {
  .header-left {
    max-width: 58%;
  }

  .header-right {
    gap: 5px;
  }

  .mobile-menu-button {
    width: 32px;
    height: 32px;
  }

  .context-title {
    font-size: 11px;
  }

  .header-icon {
    width: 31px;
    height: 31px;
  }
}

/* ACCESSIBILITY */

@media (prefers-reduced-motion: reduce) {
  .app-header,
  .app-header * {
    transition: none !important;
  }
}
</style>

<style>
/* Keep the application header visually consistent while scrolling. */
.app-header.is-scrolled { background: rgba(255,255,255,.97) !important; color: #26332f !important; }
.app-header.is-scrolled .context-label { color:#428475 !important; }
.app-header.is-scrolled .context-title { color:#26332f !important; }
.app-header.is-scrolled .context-date { color:#78877f !important; }
.app-header.is-scrolled .header-icon { color:#49645a !important; background:#fff !important; border-color:#e1e9e3 !important; }
.app-header.is-scrolled .header-divider { background:#e5ebe7 !important; }
.app-header.is-scrolled .profile-avatar { background:#e2f2e9 !important; color:#24483a !important; }
</style>

<style>
.app-header.is-scrolled .mobile-menu-button { background:#fff !important; border-color:#e5ebe7 !important; color:#19352e !important; }
.app-header.is-scrolled .header-icon:hover { background:#f0f7f3 !important; }
</style>
