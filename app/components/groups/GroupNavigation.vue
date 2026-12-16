
<script setup lang="ts">
import {
  LayoutDashboard,
  Users,
  HandCoins,
  ArrowUpRight,
  ArrowLeftRight,
  Settings
} from '@lucide/vue'

const props = defineProps<{
  groupId: number | string
  activeTab: string
}>()

const tabs = [
  { label: 'Dashboard', value: 'overview', path: '', icon: LayoutDashboard, description: 'Summary, balances, and activity' },
  { label: 'Members', value: 'members', path: 'members', icon: Users, description: 'People, roles, and contributions' },
  { label: 'Contributions', value: 'contributions', path: 'contributions', icon: HandCoins, description: 'Record and review contributions' },
  { label: 'Withdrawals', value: 'withdrawals', path: 'withdrawals', icon: ArrowUpRight, description: 'Review withdrawal requests' },
  { label: 'Transactions', value: 'transactions', path: 'transactions', icon: ArrowLeftRight, description: 'View group financial history' },
  { label: 'Settings', value: 'settings', path: 'settings', icon: Settings, description: 'Manage group preferences' }
]

function tabUrl(path: string) {
  if (!path) return `/groups/${props.groupId}`
  if (path === 'contributions') return `/groups/contributions?groupId=${props.groupId}`
  if (path === 'withdrawals') return `/groups/withdrawal-requests?groupId=${props.groupId}`
  return `/groups/${props.groupId}/${path}`
}
</script>

<template>
  <nav class="group-navigation" aria-label="Group workspace navigation">
    <div class="desktop-navigation">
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
    </div>

    <section
      v-if="activeTab === 'overview'"
      class="mobile-overview-shortcuts"
      aria-labelledby="mobile-workspace-title"
    >
      <div class="mobile-shortcuts-heading">
        <div>
          <h2 id="mobile-workspace-title">Group Workspace</h2>
          <p>Choose a section to open.</p>
        </div>
      </div>

      <div class="mobile-shortcuts-grid">
        <NuxtLink
          v-for="tab in tabs"
          :key="`mobile-${tab.value}`"
          :to="tabUrl(tab.path)"
          class="mobile-shortcut-link"
          :class="{ active: activeTab === tab.value }"
          :aria-current="activeTab === tab.value ? 'page' : undefined"
        >
          <span class="mobile-shortcut-icon">
            <component :is="tab.icon" :size="19" :stroke-width="1.8" />
          </span>
          <span class="mobile-shortcut-copy">
            <strong>{{ tab.label }}</strong>
            <small>{{ tab.description }}</small>
          </span>
          <span class="mobile-shortcut-arrow" aria-hidden="true">→</span>
        </NuxtLink>
      </div>
    </section>

    <NuxtLink
      v-else
      class="mobile-overview-link"
      :to="`/groups/${groupId}`"
    >
      <LayoutDashboard :size="18" :stroke-width="1.8" />
      <span>Back to Group Dashboard</span>
    </NuxtLink>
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

.desktop-navigation {
  display: block;
}

.mobile-overview-shortcuts,
.mobile-overview-link {
  display: none;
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
    padding: 0;
    border: 0;
    background: transparent;
    margin-bottom: 18px;
  }

  .desktop-navigation {
    display: none;
  }

  .mobile-overview-shortcuts {
    display: block;
    padding: 16px;
    border: 1px solid #e3eae6;
    border-radius: 12px;
    background: #fff;
  }

  .mobile-shortcuts-heading {
    margin-bottom: 12px;
  }

  .mobile-shortcuts-heading h2 {
    margin: 0 0 4px;
    color: #203b33;
    font-size: 16px;
    font-weight: 750;
  }

  .mobile-shortcuts-heading p {
    margin: 0;
    color: #78877f;
    font-size: 13px;
  }

  .mobile-shortcuts-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 9px;
  }

  .mobile-shortcut-link {
    min-width: 0;
    min-height: 80px;
    display: grid;
    grid-template-columns: 30px minmax(0, 1fr) 12px;
    align-items: start;
    gap: 8px;
    padding: 11px 9px;
    border: 1px solid #e3eae6;
    border-radius: 9px;
    background: #fff;
    color: #344a40;
    text-decoration: none;
  }

  .mobile-shortcut-link.active {
    border-color: #19352e;
    background: #edf5f0;
    box-shadow: inset 0 0 0 1px #19352e;
  }

  .mobile-shortcut-icon {
    width: 30px;
    height: 30px;
    display: grid;
    place-items: center;
    border-radius: 8px;
    background: #edf5f0;
    color: #39745b;
  }

  .mobile-shortcut-copy {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .mobile-shortcut-copy strong {
    color: #263a33;
    font-size: 13px;
    font-weight: 700;
  }

  .mobile-shortcut-copy small {
    color: #78877f;
    font-size: 11px;
    line-height: 1.35;
  }

  .mobile-shortcut-arrow {
    align-self: center;
    color: #647a6e;
    font-size: 14px;
  }

  .mobile-overview-link {
    min-height: 44px;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 0 12px;
    border: 1px solid #d8e2dc;
    border-radius: 8px;
    background: #fff;
    color: #344a40;
    font-size: 14px;
    font-weight: 650;
    text-decoration: none;
  }

  .mobile-overview-link:hover,
  .mobile-shortcut-link:hover {
    border-color: #a9c5b4;
    background: #f5f9f6;
  }
}

@media (max-width: 350px) {
  .navigation-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .mobile-shortcuts-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px;
  }

  .mobile-shortcut-link {
    min-height: 70px;
    grid-template-columns: 22px minmax(0, 1fr);
    gap: 6px;
    padding: 8px;
  }

  .mobile-shortcut-icon {
    width: 22px;
    height: 22px;
  }

  .mobile-shortcut-copy strong {
    font-size: 11px;
  }

  .mobile-shortcut-copy small {
    font-size: 10px;
  }

  .mobile-shortcut-arrow {
    display: none;
  }
}
</style>
