
<script setup lang="ts">
import {
  LayoutDashboard,
  Users,
  Wallet,
  HandCoins,
  ArrowUpRight,
  ArrowLeftRight,
  ChartNoAxesCombined,
  Settings
} from '@lucide/vue'

const props = defineProps<{
  groupId: number | string
  activeTab: string
}>()

const tabs = [
  { label: 'Overview', value: 'overview', path: '', icon: LayoutDashboard, description: 'Group summary and activity' },
  { label: 'Members', value: 'members', path: 'members', icon: Users, description: 'Manage group members' },
  { label: 'Wallet', value: 'wallet', path: 'wallet', icon: Wallet, description: 'View group wallet balance' },
  { label: 'Contributions', value: 'contributions', path: 'contributions', icon: HandCoins, description: 'Track member contributions' },
  { label: 'Withdrawals', value: 'withdrawals', path: 'withdrawals', icon: ArrowUpRight, description: 'Review withdrawal requests' },
  { label: 'Transactions', value: 'transactions', path: 'transactions', icon: ArrowLeftRight, description: 'View group transactions' },
  { label: 'Analytics', value: 'analytics', path: 'analytics', icon: ChartNoAxesCombined, description: 'Review group statistics' },
  { label: 'Settings', value: 'settings', path: 'settings', icon: Settings, description: 'Manage group preferences' }
]

function tabUrl(path: string) {
  if (!path) return `/groups/${props.groupId}`
  if (path === 'wallet') return `/groups/group-wallet?groupId=${props.groupId}`
  if (path === 'contributions') return `/groups/contributions?groupId=${props.groupId}`
  if (path === 'withdrawals') return `/groups/withdrawal-requests?groupId=${props.groupId}`
  return `/groups/${props.groupId}/${path}`
}
</script>

<template>
  <nav class="group-navigation" aria-label="Group workspace navigation">
    <div class="navigation-grid">
      <NuxtLink
        v-for="tab in tabs"
        :key="tab.value"
        :to="tabUrl(tab.path)"
        class="group-nav-link"
        :class="{ active: activeTab === tab.value }"
        :aria-current="activeTab === tab.value ? 'page' : undefined"
      >
        <span class="nav-icon">
          <component :is="tab.icon" :size="19" :stroke-width="1.8" />
        </span>

        <span class="nav-text">
          <strong>{{ tab.label }}</strong>
        </span>
      </NuxtLink>
    </div>
  </nav>
</template>

<style scoped>
.group-navigation {
  width: 100%;
  padding: 10px;
  border: 1px solid #e3eae6;
  border-radius: 12px;
  background: #fff;
  margin-bottom: 20px;
}

.navigation-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 17px;
}

.navigation-heading h2 {
  margin: 0 0 5px;
  color: #203b33;
  font-size: 15px;
  font-weight: 700;
}

.navigation-heading p {
  margin: 0;
  color: #89958e;
  font-size: 11px;
}

.navigation-count {
  padding: 6px 10px;
  border-radius: 6px;
  background: #edf5f0;
  color: #35644e;
  font-size: 10px;
  font-weight: 700;
  white-space: nowrap;
}

.navigation-grid {
  display: flex;
  align-items: stretch;
  gap: 8px;
  width: 100%;
  padding-bottom: 2px;
}

.group-nav-link {
  min-width: 0;
  min-height: 48px;
  flex: 1 1 0;
  display: flex;
  align-items: center;
  gap: 7px;
  justify-content: center;
  padding: 9px 10px;
  border: 1px solid #e5ebe7;
  border-radius: 9px;
  background: #fff;
  color: #344a40;
  text-decoration: none;
  transition: background .2s ease, border-color .2s ease,
    box-shadow .2s ease, transform .2s ease;
}

.group-nav-link:hover {
  border-color: #a9c5b4;
  background: #f5f9f6;
  transform: translateY(-1px);
}

.group-nav-link.active {
  border-color: #19352e;
  background: #edf5f0;
  box-shadow: inset 0 0 0 1px #19352e;
}

.nav-icon {
  width: 24px;
  height: 24px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border-radius: 9px;
  background: #edf5f0;
  color: #39745b;
}

.group-nav-link.active .nav-icon {
  background: #19352e;
  color: #fff;
}

.nav-text {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.nav-text strong {
  color: #263a33;
  font-size: 11px;
  font-weight: 700;
}

.nav-text small {
  color: #89958e;
  font-size: 9px;
  line-height: 1.4;
}

.nav-arrow {
  color: #89958e;
  font-size: 15px;
  transition: transform .2s ease;
}

.group-nav-link:hover .nav-arrow {
  color: #28774e;
  transform: translateX(3px);
}

.group-nav-link.active .nav-arrow {
  color: #28774e;
}

@media (max-width: 1100px) {
  .navigation-grid {
    justify-content: flex-start;
    overflow-x: auto;
    scrollbar-width: thin;
    padding-bottom: 6px;
  }

  .group-nav-link {
    flex: 0 0 auto;
    min-width: 112px;
  }
}

@media (max-width: 600px) {
  .group-navigation {
    padding: 10px;
  }

  .group-nav-link {
    min-height: 46px;
  }
}

@media (max-width: 350px) {
  .navigation-heading {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
