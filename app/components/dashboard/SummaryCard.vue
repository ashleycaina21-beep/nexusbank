<script setup lang="ts">
import { computed } from 'vue'
import {
  Users,
  WalletCards,
  ArrowLeftRight,
  CircleAlert,
  CheckCircle2,
  type LucideIcon
} from '@lucide/vue'

const props = withDefaults(defineProps<{
  label: string
  value: string | number
  description?: string
  icon?: string
  color?: 'blue' | 'green' | 'purple' | 'orange' | 'red'
}>(), {
  description: '',
  icon: 'U',
  color: 'green'
})

const iconMap: Record<string, LucideIcon> = {
  U: Users,
  G: WalletCards,
  T: ArrowLeftRight,
  '!': CircleAlert,
  '✓': CheckCircle2,
  users: Users,
  groups: WalletCards,
  transactions: ArrowLeftRight,
  issues: CircleAlert,
  success: CheckCircle2
}

const iconComponent = computed(() => {
  return iconMap[props.icon] ?? CircleAlert
})
</script>

<template>
  <article class="summary-card">
    <div class="card-top">
      <div class="card-icon" :class="`icon-${color}`">
        <component
          :is="iconComponent"
          :size="19"
          :stroke-width="2"
          aria-hidden="true"
        />
      </div>

      <span class="card-label">{{ label }}</span>
    </div>

    <h2>{{ value }}</h2>
    <p>{{ description }}</p>
  </article>
</template>

<style scoped>
.summary-card {
  min-width: 0;
  padding: 18px;
  border: 1px solid #e5ebe7;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 3px 12px rgba(25, 53, 46, .025);
  font-family: inherit;
}

.card-top {
  display: flex;
  align-items: center;
  gap: 10px;
}

.card-icon {
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  border-radius: 10px;
}

.icon-blue {
  background: #eaf2fb;
  color: #4777ad;
}

.icon-green {
  background: #e8f5ed;
  color: #42805e;
}

.icon-purple {
  background: #f0ebfa;
  color: #7c66aa;
}

.icon-orange {
  background: #fff1e6;
  color: #c47a43;
}

.icon-red {
  background: #fceeed;
  color: #b42318;
}

.card-label {
  color: #718078;
  font-size: 12px;
  font-weight: 600;
}

.summary-card h2 {
  margin: 16px 0 6px;
  color: #19352e;
  font-size: 32px;
  font-weight: 800;
  line-height: 1.1;
  letter-spacing: -0.5px;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}

.summary-card p {
  margin: 0;
  color: #98a39c;
  font-size: 12px;
  line-height: 1.4;
}

@media (max-width: 600px) {
  .summary-card {
    padding: 13px;
  }

  .summary-card h2 {
    font-size: 26px;
  }
}
</style>