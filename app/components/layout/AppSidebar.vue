<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  LayoutDashboard, Wallet, ArrowDownToLine, ArrowUpFromLine,
  ArrowLeftRight, Users, UserRound, HandCoins, Settings,
  FileText, CircleHelp, ClipboardList, LogOut
} from '@lucide/vue'

const { currentUser, logout } = useAuth()
const route = useRoute()

const showLogoutConfirmation = ref(false)

const {
  isCollapsed,
  isMobileOpen,
  toggleSidebar,
  closeMobileSidebar
} = useSidebar()

const isAdminSection = computed(() =>
  route.path.startsWith('/admin')
)

// USER INITIALS
const userInitials = computed(() => {
  const name = currentUser.value?.name?.trim()

  if (!name) return 'GU'

  return name
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part.charAt(0).toUpperCase())
    .join('')
})

// USERNAME DISPLAY LIMIT: 12 CHARACTERS
const displayUserName = computed(() => {
  const name = currentUser.value?.name || 'Guest'

  return name.length > 12
    ? name.slice(0, 12) + '...'
    : name
})

// USER ROLE DISPLAY LIMIT: 14 CHARACTERS
const displayUserRole = computed(() => {
  const role = isAdminSection.value
    ? 'Administrator'
    : (currentUser.value?.role || 'User')

  return role.length > 14
    ? role.slice(0, 14) + '...'
    : role
})

// LOGOUT FUNCTIONS
function requestLogout() {
  showLogoutConfirmation.value = true
}

function cancelLogout() {
  showLogoutConfirmation.value = false
}

async function handleLogout() {
  showLogoutConfirmation.value = false
  closeMobileSidebar()
  logout()
  await navigateTo('/login', { replace: true })
}

// NAVIGATION
const mainNavigation = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard }
]

const personalNavigation = [
  { label: 'Deposit', to: '/deposit', icon: ArrowDownToLine },
  { label: 'Withdraw', to: '/withdraw', icon: ArrowUpFromLine },
  { label: 'Transactions', to: '/transactions', icon: ArrowLeftRight }
]

const groupNavigation = [
  { label: 'My Groups', to: '/groups', icon: Users },
  { label: 'Group Wallet', to: '/groups/group-wallet', icon: Wallet },
  { label: 'Contributions', to: '/groups/contributions', icon: HandCoins },
  {
    label: 'Withdrawal Requests',
    to: '/groups/withdrawal-requests',
    icon: ArrowUpFromLine
  }
]

const accountNavigation = [
  { label: 'Profile', to: '/profile', icon: UserRound }
]

const adminNavigation = [
  { label: 'Admin Dashboard', to: '/admin', icon: LayoutDashboard },
  { label: 'User Management', to: '/admin/users', icon: Users },
  { label: 'Group Monitoring', to: '/admin/groups', icon: Users },
  { label: 'Transactions', to: '/admin/transactions', icon: ArrowLeftRight },
  { label: 'Issue Management', to: '/admin/issues', icon: CircleHelp },
  { label: 'Audit Logs', to: '/admin/audit-logs', icon: ClipboardList },
  { label: 'Access Requests', to: '/admin/access-requests', icon: FileText },
  { label: 'System Settings', to: '/admin/settings', icon: Settings }
]
</script>

<template>
  <Transition name="sidebar-overlay">
    <div
      v-if="isMobileOpen"
      class="sidebar-overlay"
      @click="closeMobileSidebar"
    />
  </Transition>

  <aside
    class="sidebar"
    :class="{
      'is-collapsed': isCollapsed,
      'is-mobile-open': isMobileOpen
    }"
  >
    <!-- BRAND HEADER -->
    <div class="sidebar-brand-row">
      <NuxtLink
        :to="isAdminSection ? '/admin' : '/'"
        class="brand"
        @click="closeMobileSidebar"
      >
        <div class="brand-mark">N</div>

        <div class="brand-text">
          <strong>NexusBank</strong>
          <span>
            {{ isAdminSection ? 'ADMINISTRATION' : 'GROUP WALLET PLATFORM' }}
          </span>
        </div>
      </NuxtLink>

      <button
        class="sidebar-toggle"
        type="button"
        :aria-label="isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'"
        :title="isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'"
        @click="toggleSidebar"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="m15 18-6-6 6-6" />
          <path d="M20 4v16" />
        </svg>
      </button>

      <button
        class="mobile-close"
        type="button"
        aria-label="Close navigation"
        @click="closeMobileSidebar"
      >
        ✕
      </button>
    </div>

    <!-- NAVIGATION -->
    <nav class="sidebar-navigation">
      <template v-if="isAdminSection">
        <div class="nav-section">
          <p class="nav-heading">ADMINISTRATION</p>

          <NuxtLink
            v-for="item in adminNavigation"
            :key="item.label"
            :to="item.to"
            class="nav-link"
            :title="isCollapsed ? item.label : undefined"
            active-class="router-link-active"
            @click="closeMobileSidebar"
          >
            <span class="nav-icon">
              <component :is="item.icon" :size="18" :stroke-width="1.8" />
            </span>
            <span class="nav-label">{{ item.label }}</span>
          </NuxtLink>
        </div>
      </template>

      <template v-else>
        <div class="nav-section">
          <p class="nav-heading">MAIN MENU</p>

          <NuxtLink
            v-for="item in mainNavigation"
            :key="item.label"
            :to="item.to"
            class="nav-link"
            :title="isCollapsed ? item.label : undefined"
            exact-active-class="router-link-exact-active"
            @click="closeMobileSidebar"
          >
            <span class="nav-icon">
              <component :is="item.icon" :size="18" :stroke-width="1.8" />
            </span>
            <span class="nav-label">{{ item.label }}</span>
          </NuxtLink>
        </div>

        <div class="nav-section">
          <p class="nav-heading">PERSONAL FUNDS</p>

          <NuxtLink
            v-for="item in personalNavigation"
            :key="item.label"
            :to="item.to"
            class="nav-link"
            :title="isCollapsed ? item.label : undefined"
            active-class="router-link-active"
            @click="closeMobileSidebar"
          >
            <span class="nav-icon">
              <component :is="item.icon" :size="18" :stroke-width="1.8" />
            </span>
            <span class="nav-label">{{ item.label }}</span>
          </NuxtLink>
        </div>

        <div class="nav-section">
          <p class="nav-heading">GROUP FUNDS</p>

          <NuxtLink
            v-for="item in groupNavigation"
            :key="item.label"
            :to="item.to"
            class="nav-link"
            :title="isCollapsed ? item.label : undefined"
            active-class="router-link-active"
            @click="closeMobileSidebar"
          >
            <span class="nav-icon">
              <component :is="item.icon" :size="18" :stroke-width="1.8" />
            </span>
            <span class="nav-label">{{ item.label }}</span>
          </NuxtLink>
        </div>

        <div class="nav-section">
          <p class="nav-heading">ACCOUNT</p>

          <NuxtLink
            v-for="item in accountNavigation"
            :key="item.label"
            :to="item.to"
            class="nav-link"
            :title="isCollapsed ? item.label : undefined"
            active-class="router-link-active"
            @click="closeMobileSidebar"
          >
            <span class="nav-icon">
              <component :is="item.icon" :size="18" :stroke-width="1.8" />
            </span>
            <span class="nav-label">{{ item.label }}</span>
          </NuxtLink>
        </div>
      </template>
    </nav>

    <!-- USER ACCOUNT FOOTER -->
    <div class="sidebar-bottom">
      <div class="sidebar-account-row">

        <button
          class="user-avatar-button"
          type="button"
          title="Account options / Log out"
          aria-label="Open log out confirmation"
          @click="requestLogout"
        >
          <span class="user-avatar">{{ userInitials }}</span>
        </button>

        <div v-if="!isCollapsed" class="user-details">
          <strong :title="currentUser?.name || 'Guest'">
            {{ displayUserName }}
          </strong>

          <span :title="displayUserRole">
            {{ displayUserRole }}
          </span>
        </div>

        <button
          class="sidebar-logout-button"
          type="button"
          title="Log out"
          aria-label="Log out"
          @click="requestLogout"
        >
          <LogOut :size="17" :stroke-width="1.9" />
          <span v-if="!isCollapsed">Log out</span>
        </button>

      </div>
    </div>
  </aside>

  <!-- LOGOUT CONFIRMATION -->
  <Transition name="logout-dialog">
    <div
      v-if="showLogoutConfirmation"
      class="logout-dialog-overlay"
      @click.self="cancelLogout"
    >
      <section
        class="logout-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="logout-dialog-title"
        aria-describedby="logout-dialog-description"
      >
        <div class="logout-dialog-icon">
          <span>↪</span>
        </div>

        <h2 id="logout-dialog-title">Log out of NexusBank?</h2>

        <p id="logout-dialog-description">
          Are you sure you want to end your current session?
        </p>

        <div class="logout-dialog-actions">
          <button
            class="logout-cancel"
            type="button"
            @click="cancelLogout"
          >
            Cancel
          </button>

          <button
            class="logout-confirm"
            type="button"
            @click="handleLogout"
          >
            Log out
          </button>
        </div>
      </section>
    </div>
  </Transition>
</template>

<style scoped>
/* MAIN SIDEBAR */

.sidebar {
  position: fixed;
  z-index: 110;
  inset: 0 auto 0 0;
  width: 220px;
  height: 100dvh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: #19352e;
  color: #fff;
  border-right: 1px solid #29483e;
  transition: width 0.28s ease, transform 0.28s ease;
}

.sidebar.is-collapsed {
  width: 76px;
}

/* BRAND HEADER */

.sidebar-brand-row {
  position: relative;
  min-height: 82px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  padding: 0 12px 0 16px;
  gap: 8px;
  border-bottom: 1px solid #315047;
}

.brand {
  min-width: 0;
  flex: 1;
  display: flex;
  align-items: center;
  gap: 11px;
  color: white;
  text-decoration: none;
}

.brand-mark {
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border-radius: 10px;
  background: #89d7b7;
  color: #19352e;
  font-size: 21px;
  font-weight: 800;
}

.brand-text,
.user-details {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
  overflow: hidden;
  white-space: nowrap;
}

.brand-text strong {
  font-size: 16px;
}

.brand-text span {
  color: #a9c2b7;
  font-size: 8px;
  letter-spacing: 0.7px;
}

.sidebar-toggle,
.mobile-close {
  width: 26px;
  height: 26px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 7px;
  margin-left: auto;
  background: transparent;
  color: #b9d0c5;
  cursor: pointer;
}

.sidebar-toggle:hover,
.mobile-close:hover {
  background: #29483e;
  color: white;
}

.sidebar-toggle svg {
  width: 17px;
  height: 17px;
  transition: transform 0.28s ease;
}

.is-collapsed .sidebar-toggle svg {
  transform: rotate(180deg);
}

.mobile-close {
  display: none;
}

/* NAVIGATION */

.sidebar-navigation {
  flex: 1;
  min-height: 0;
  padding: 10px 12px;
  overflow-x: hidden;
  overflow-y: auto;
}

.nav-section {
  margin-bottom: 12px;
}

.nav-heading {
  margin: 9px 9px 6px;
  color: #9db8aa;
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 1px;
  white-space: nowrap;
}

.nav-link {
  min-height: 42px;
  display: flex;
  align-items: center;
  gap: 11px;
  margin-bottom: 3px;
  padding: 8px 10px;
  border-radius: 8px;
  color: #d5e2db;
  text-decoration: none;
  font-family: var(--font-primary);
  font-size: 12px;
  transition: background 0.2s ease, color 0.2s ease;
}

.nav-link:hover,
.nav-link.router-link-active,
.nav-link.router-link-exact-active {
  background: #29483e;
  color: #fff;
  font-weight: 700;
}

.nav-icon {
  width: 20px;
  flex-shrink: 0;
  text-align: center;
  font-size: 17px;
}

.nav-label {
  overflow: hidden;
  white-space: nowrap;
}

/* BOTTOM USER ACCOUNT */

.sidebar-bottom {
  flex-shrink: 0;
  padding: 11px 13px;
  border-top: 1px solid #315047;
}

.sidebar-account-row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

/* USER AVATAR */

.user-avatar-button {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  cursor: pointer;
}

.user-avatar-button:focus-visible {
  outline: 2px solid #89d7b7;
  outline-offset: 3px;
}

.user-avatar {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  border-radius: 50%;
  background: #89d7b7;
  color: #19352e;
  font-size: 10px;
  font-weight: 800;
}

/* USER DETAILS */

.user-details {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
  overflow: hidden;
  white-space: nowrap;
}

.user-details strong,
.user-details span {
  display: block;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.user-details strong {
  color: white;
  font-size: 10px;
  font-weight: 700;
}

.user-details span {
  color: #adc2b8;
  font-size: 9px;
}

/* LOGOUT BUTTON */

.sidebar-logout-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  flex-shrink: 0;
  padding: 7px 8px;
  border: 1px solid rgba(255,255,255,.16);
  border-radius: 8px;
  background: rgba(255,255,255,.06);
  color: #e4eee8;
  font-size: 10px;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
}

.sidebar-logout-button:hover {
  border-color: #89d7b7;
  background: rgba(137,215,183,.16);
  color: #fff;
}

.is-collapsed .sidebar-logout-button {
  width: 34px;
  height: 34px;
  padding: 0;
}

/* COLLAPSED DESKTOP */

.is-collapsed .sidebar-brand-row {
  min-height: 88px;
  align-items: flex-start;
  justify-content: center;
  padding: 9px 0 0;
}

.is-collapsed .brand {
  flex: 1;
  height: 44px;
  align-items: flex-start;
  justify-content: center;
}

.is-collapsed .brand-mark {
  width: 42px;
  height: 42px;
  border-radius: 12px;
  font-size: 23px;
}

.is-collapsed .brand-text,
.is-collapsed .nav-heading,
.is-collapsed .nav-label,
.is-collapsed .user-details {
  display: none;
}

.is-collapsed .sidebar-toggle {
  position: absolute;
  z-index: 2;
  left: calc(50% - 10px);
  right: auto;
  top: 58px;
  width: 20px;
  height: 22px;
  border-radius: 6px;
  background: #29483e;
}

.is-collapsed .sidebar-toggle svg {
  width: 14px;
  height: 14px;
}

.is-collapsed .sidebar-navigation {
  padding: 12px 9px;
}

.is-collapsed .nav-link {
  justify-content: center;
  padding: 8px 0;
}

.is-collapsed .nav-icon {
  font-size: 19px;
}

.is-collapsed .sidebar-bottom {
  padding: 13px 8px;
}

.is-collapsed .sidebar-account-row {
  justify-content: center;
  gap: 0;
}

.is-collapsed .user-avatar {
  width: 40px;
  height: 40px;
  font-size: 11px;
}

/* LOGOUT CONFIRMATION */

.logout-dialog-overlay {
  position: fixed;
  z-index: 300;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 20px;
  background: rgba(12, 30, 24, 0.52);
  backdrop-filter: blur(4px);
}

.logout-dialog {
  width: min(100%, 390px);
  padding: 28px;
  border: 1px solid #e5ece7;
  border-radius: 18px;
  background: #fff;
  color: #26352f;
  text-align: center;
  box-shadow: 0 24px 70px rgba(12, 30, 24, 0.22);
}

.logout-dialog-icon {
  width: 48px;
  height: 48px;
  display: grid;
  place-items: center;
  margin: 0 auto 15px;
  border-radius: 50%;
  background: #e8f5ee;
  color: #285747;
  font-size: 23px;
}

.logout-dialog h2 {
  margin: 0;
  color: #19352e;
  font-family: var(--font-primary);
  font-size: 19px;
  font-weight: 700;
}

.logout-dialog p {
  margin: 9px 0 22px;
  color: #748179;
  font-size: 13px;
  line-height: 1.6;
}

.logout-dialog-actions {
  display: flex;
  gap: 10px;
}

.logout-dialog-actions button {
  min-height: 42px;
  flex: 1;
  border-radius: 9px;
  font-family: var(--font-primary);
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.2s ease, transform 0.2s ease;
}

.logout-cancel {
  border: 1px solid #dce6df;
  background: #fff;
  color: #40534a;
}

.logout-cancel:hover {
  background: #f4f8f5;
}

.logout-confirm {
  border: 1px solid #19352e;
  background: #19352e;
  color: #fff;
}

.logout-confirm:hover {
  background: #285747;
  transform: translateY(-1px);
}

.logout-dialog-enter-active,
.logout-dialog-leave-active {
  transition: opacity 0.2s ease;
}

.logout-dialog-enter-active .logout-dialog,
.logout-dialog-leave-active .logout-dialog {
  transition: transform 0.2s ease;
}

.logout-dialog-enter-from,
.logout-dialog-leave-to {
  opacity: 0;
}

.logout-dialog-enter-from .logout-dialog,
.logout-dialog-leave-to .logout-dialog {
  transform: translateY(8px) scale(0.98);
}

/* MOBILE */

.sidebar-overlay {
  display: none;
}

.sidebar-overlay-enter-active,
.sidebar-overlay-leave-active {
  transition: opacity 0.25s ease;
}

.sidebar-overlay-enter-from,
.sidebar-overlay-leave-to {
  opacity: 0;
}

@media (max-width: 760px) {
  .sidebar {
    width: 280px;
    max-width: 85vw;
    transform: translateX(-100%);
    box-shadow: none;
  }

  .sidebar.is-collapsed {
    width: 280px;
  }

  .sidebar.is-mobile-open {
    transform: translateX(0);
    box-shadow: 10px 0 35px rgba(0,0,0,0.2);
  }

  .sidebar.is-collapsed .brand-text,
  .sidebar.is-collapsed .nav-heading,
  .sidebar.is-collapsed .nav-label,
  .sidebar.is-collapsed .user-details {
    display: flex;
  }

  .sidebar.is-collapsed .sidebar-brand-row {
    min-height: 82px;
    align-items: center;
    justify-content: space-between;
    padding: 0 12px 0 16px;
    gap: 8px;
  }

  .sidebar.is-collapsed .brand {
    flex: 1;
  }

  .sidebar.is-collapsed .sidebar-toggle {
    display: none;
  }

  .sidebar.is-collapsed .nav-link {
    justify-content: flex-start;
    padding: 8px 10px;
  }

  .sidebar.is-collapsed .sidebar-account-row {
    flex-wrap: nowrap;
    justify-content: flex-start;
  }

  .mobile-close {
    display: grid;
  }

  .sidebar-overlay {
    position: fixed;
    z-index: 105;
    inset: 0;
    display: block;
    background: rgba(12, 30, 24, 0.48);
    backdrop-filter: blur(2px);
  }
}

/* REDUCED MOTION */

@media (prefers-reduced-motion: reduce) {
  .sidebar,
  .sidebar * {
    transition: none !important;
  }
}
</style>