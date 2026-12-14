
<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  Wallet,
  Users,
  Clock3,
  CalendarDays,
  Eye,
  EyeOff
} from '@lucide/vue'

import { useAuth } from '~/composables/useAuth'
import { useGroups } from '~/composables/useGroups'
import { useWallet } from '~/composables/useWallet'
import { useGroupWorkspace } from '~/composables/useGroupWorkspace'

const { currentUser } = useAuth()
const { getUserGroups } = useGroups()
const { balance, savingsBalance, transactions } = useWallet()
const { getGroupTransactions, getGroupBalance } = useGroupWorkspace()


const showBalance = ref(true)

const selectedPeriod = ref<'This month' | 'Last 6 months' | 'This year'>('Last 6 months')

const currentDate = new Intl.DateTimeFormat('en-PH', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric'
}).format(new Date())

const groups = computed(() => {
  if (!currentUser.value) return []

  return getUserGroups(currentUser.value.id).map(group => ({
    ...group,
    balance: getGroupBalance(group.id),
    role: group.ownerId === currentUser.value!.id ? 'Owner' : 'Member',
    status: group.paymentStatus === 'PAID' ? 'Paid' : 'Due soon',
    contribution: group.contributionAmount,
    progress: Math.min(100, Math.max(0, Number(group.progress) || 0))
  }))
})

const personalBalance = computed(() => balance.value)

const totalGroupFunds = computed(() =>
  groups.value.reduce((total, group) => total + group.balance, 0)
)

const totalMembers = computed(() =>
  groups.value.reduce((total, group) => total + group.members, 0)
)

const pendingActivityCount = computed(() =>
  transactions.value.filter(item => item.status === 'Pending').length
)

const activities = computed(() => {
  const personal = transactions.value.map(item => ({
    id: `personal-${item.id}`,
    name: item.name,
    description: item.description,
    date: item.date,
    type: item.type,
    status: item.status,
    amount: item.type === 'Withdrawal'
      ? -Math.abs(item.amount)
      : Math.abs(item.amount),
    wallet: 'Personal wallet'
  }))

  const group = groups.value.flatMap(group =>
    getGroupTransactions(group.id).map(item => ({
      id: `group-${item.id}`,
      name: `${item.type} · ${group.name}`,
      description: `${item.memberName} — ${item.description}`,
      date: item.date,
      type: item.type,
      status: item.status,
      amount: item.type === 'Withdrawal'
        ? -Math.abs(item.amount)
        : Math.abs(item.amount),
      wallet: 'Group wallet'
    }))
  )

  return [...personal, ...group]
    .sort((a, b) =>
      new Date(`${b.date}T00:00:00`).getTime() -
      new Date(`${a.date}T00:00:00`).getTime()
    )
    .slice(0, 7)
    .map(item => ({
      ...item,
      dateLabel: formatDate(item.date)
    }))
})

function formatMoney(amount: number) {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 2
  }).format(Number.isFinite(amount) ? amount : 0)
}

function formatDate(date: string) {
  const parsed = new Date(`${date}T00:00:00`)

  if (Number.isNaN(parsed.getTime())) return date

  return new Intl.DateTimeFormat('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }).format(parsed)
}

function formatActivityAmount(amount: number) {
  return `${amount > 0 ? '+' : '−'}${formatMoney(Math.abs(amount))}`
}

const chartBuckets = computed(() => {
  const now = new Date()
  const isCalendarYear = selectedPeriod.value === 'This year'

  const count =
    selectedPeriod.value === 'This month'
      ? 1
      : isCalendarYear
        ? 12
        : 6
  const firstMonth = isCalendarYear
    ? 0
    : now.getMonth() - (count - 1)

  const buckets = Array.from({ length: count }, (_, index) => {
    const date = new Date(
      now.getFullYear(),
      firstMonth + index,
      1
    )

    return {
      key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
      label: new Intl.DateTimeFormat('en-PH', {
        month: 'short'
      }).format(date),
      deposits: 0,
      withdrawals: 0
    }
  })

  for (const transaction of transactions.value) {
    if (transaction.status !== 'Completed') continue

    const date = new Date(`${transaction.date}T00:00:00`)

    if (Number.isNaN(date.getTime())) continue

    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`

    const bucket = buckets.find(item => item.key === key)

    if (!bucket) continue

    if (transaction.type === 'Deposit') {
      bucket.deposits += Math.abs(transaction.amount)
    }

    if (transaction.type === 'Withdrawal') {
      bucket.withdrawals += Math.abs(transaction.amount)
    }
  }

  return buckets
})

const chartMaximum = computed(() =>
  Math.max(
    1,
    ...chartBuckets.value.flatMap(item => [
      item.deposits,
      item.withdrawals
    ])
  )
)

const chartDepositTotal = computed(() =>
  chartBuckets.value.reduce((sum, item) => sum + item.deposits, 0)
)

const chartWithdrawalTotal = computed(() =>
  chartBuckets.value.reduce((sum, item) => sum + item.withdrawals, 0)
)
</script>

<template>
  <div class="dashboard">

    <!-- WELCOME SECTION -->
    <section class="welcome-panel">
      <div class="welcome-copy">
        <span class="eyebrow">
          <span class="eyebrow-dot"></span>
          MEMBER OVERVIEW
        </span>

        <h1>
          Good to see you,
          <em>{{ currentUser?.name?.split(' ')[0] || 'there' }}</em>.
        </h1>

        <p>
          Your personal wallet and group finances, all in one place.
        </p>

        <div class="welcome-meta">
          <CalendarDays class="calendar-mark" :size="15" :stroke-width="1.8" aria-hidden="true" />
          {{ currentDate }}
        </div>
      </div>

      <div class="welcome-actions">
        <NuxtLink to="/groups" class="primary-action">
          <span>＋</span>
          Explore my groups
        </NuxtLink>

        <NuxtLink to="/transactions" class="secondary-action">
          View transactions <span>↗</span>
        </NuxtLink>
      </div>

      <div class="welcome-decoration" aria-hidden="true">
        <span></span>
        <span></span>
        <span></span>
      </div>
    </section>

    <!-- FINANCIAL SUMMARY -->
    <section class="summary-grid" aria-label="Financial summary">

      <article class="summary-card personal-card">
        <div class="summary-top">
          <span class="summary-icon personal-icon"><Wallet :size="19" :stroke-width="1.9" aria-hidden="true" /></span>
          <span class="summary-label">PERSONAL WALLET</span>

          <button
            class="visibility-button"
            type="button"
            @click="showBalance = !showBalance"
            :aria-label="showBalance ? 'Hide balance' : 'Show balance'"
            :title="showBalance ? 'Hide balance' : 'Show balance'"
          >
            <Eye v-if="showBalance" :size="17" :stroke-width="1.8" aria-hidden="true" />
            <EyeOff v-else :size="17" :stroke-width="1.8" aria-hidden="true" />
          </button>
        </div>

        <span class="metric-caption">Available balance</span>

        <strong class="main-metric">
          {{ showBalance ? formatMoney(personalBalance) : '₱ ••••••' }}
        </strong>

        <div class="summary-bottom">
          <span>Personal funds only</span>
          <NuxtLink to="/deposit">
            Manage wallet <span>→</span>
          </NuxtLink>
        </div>
      </article>

      <article class="summary-card savings-card">
        <div class="summary-top">
          <span class="summary-icon"><Wallet :size="19" :stroke-width="1.9" aria-hidden="true" /></span>
          <span class="summary-label">PERSONAL SAVINGS</span>
        </div>
        <span class="metric-caption">Protected savings balance</span>
        <strong class="main-metric">{{ showBalance ? formatMoney(savingsBalance) : '₱ ••••••' }}</strong>
        <div class="summary-bottom">
          <span>Separate from group funds</span>
          <NuxtLink to="/savings">Manage savings <span>→</span></NuxtLink>
        </div>
      </article>

      <article class="summary-card">
        <div class="summary-top">
          <span class="summary-icon group-icon"><Wallet :size="19" :stroke-width="1.9" aria-hidden="true" /></span>
          <span class="summary-label">GROUP FUNDS</span>
          <span class="metric-index">01</span>
        </div>

        <span class="metric-caption">Combined group wallet balances</span>
        <strong class="main-metric">{{ formatMoney(totalGroupFunds) }}</strong>

        <div class="summary-bottom">
          <span>{{ groups.length }} active groups</span>
          <NuxtLink to="/groups">View groups <span>→</span></NuxtLink>
        </div>
      </article>

      <article class="summary-card">
        <div class="summary-top">
          <span class="summary-icon members-icon"><Users :size="19" :stroke-width="1.9" aria-hidden="true" /></span>
          <span class="summary-label">GROUP MEMBERS</span>
          <span class="metric-index">02</span>
        </div>

        <span class="metric-caption">Members across your groups</span>
        <strong class="main-metric">
          {{ totalMembers.toLocaleString('en-PH') }}
        </strong>

        <div class="summary-bottom">
          <span>Across {{ groups.length }} groups</span>
          <NuxtLink to="/groups">Manage groups <span>→</span></NuxtLink>
        </div>
      </article>

      <article class="summary-card">
        <div class="summary-top">
          <span class="summary-icon pending-icon"><Clock3 :size="19" :stroke-width="1.9" aria-hidden="true" /></span>
          <span class="summary-label">PENDING ACTIVITY</span>
          <span class="metric-index">03</span>
        </div>

        <span class="metric-caption">Personal transactions awaiting action</span>
        <strong class="main-metric">{{ pendingActivityCount }}</strong>

        <div class="summary-bottom">
          <span>
            {{ pendingActivityCount ? 'Needs your attention' : 'You are all caught up' }}
          </span>
          <NuxtLink to="/transactions">Review activity <span>→</span></NuxtLink>
        </div>
      </article>

    </section>

    <!-- GROUP WALLETS -->
    <section class="content-section">
      <div class="section-heading">
        <div>
          <span class="section-kicker">YOUR ORGANIZATIONS</span>
          <h2>My group wallets</h2>
          <p>Quick access to the groups you're part of.</p>
        </div>

        <NuxtLink to="/groups" class="section-link">
          All groups <span>↗</span>
        </NuxtLink>
      </div>

      <div v-if="groups.length" class="group-grid">
        <article
          v-for="group in groups"
          :key="group.id"
          class="group-card"
        >
          <div class="group-card-top">
            <div class="group-identity">
              <span class="group-avatar">{{ group.initial }}</span>

              <div class="group-name-wrap">
                <h3>{{ group.name }}</h3>
                <span>{{ group.role }}</span>
              </div>
            </div>

            <span
              class="status-pill"
              :class="group.status === 'Paid' ? 'status-paid' : 'status-due'"
            >
              <i></i>{{ group.status }}
            </span>
          </div>

          <div class="group-balance">
            <span>Group wallet balance</span>
            <strong>{{ formatMoney(group.balance) }}</strong>
          </div>

          <div class="group-details">
            <span>{{ group.members }} members</span>
            <span>{{ formatMoney(group.contribution) }} contribution</span>
          </div>

          <div class="progress-head">
            <span>Contribution progress</span>
            <strong>{{ group.progress }}%</strong>
          </div>

          <div
            class="progress-track"
            role="progressbar"
            :aria-label="`${group.name} contribution progress`"
            :aria-valuenow="group.progress"
            aria-valuemin="0"
            aria-valuemax="100"
          >
            <span :style="{ width: `${group.progress}%` }"></span>
          </div>

          <NuxtLink
            :to="`/groups/${group.id}`"
            class="group-open-link"
          >
            Open group workspace <span>→</span>
          </NuxtLink>
        </article>
      </div>

      <div v-else class="empty-groups">
        <span class="empty-icon">♧</span>
        <strong>You haven't joined a group yet.</strong>
        <p>
          Create a group or join one to see shared wallet activity here.
        </p>
        <NuxtLink to="/groups">Explore groups <span>→</span></NuxtLink>
      </div>
    </section>

    <!-- FINANCIAL OVERVIEW -->
    <section class="content-section analytics-section">
      <div class="section-heading analytics-heading">
        <div>
          <span class="section-kicker">FINANCIAL INSIGHTS</span>
          <h2>Financial overview</h2>
          <p>
            Completed personal wallet transactions for the selected period.
          </p>
        </div>

        <label class="period-control">
          <span>Period</span>
          <select v-model="selectedPeriod" aria-label="Select chart period">
            <option>This month</option>
            <option>Last 6 months</option>
            <option>This year</option>
          </select>
        </label>
      </div>

      <div class="analytics-card">
        <div class="analytics-topline">
          <div class="chart-total">
            <span>Deposits in selected period</span>
            <strong class="deposit-total">
              {{ formatMoney(chartDepositTotal) }}
            </strong>
          </div>

          <div class="chart-total">
            <span>Withdrawals in selected period</span>
            <strong class="withdrawal-total">
              {{ formatMoney(chartWithdrawalTotal) }}
            </strong>
          </div>

          <div class="chart-legend">
            <span><i class="legend-deposit"></i> Deposits</span>
            <span><i class="legend-withdrawal"></i> Withdrawals</span>
          </div>
        </div>

        <div
          v-if="chartDepositTotal || chartWithdrawalTotal"
          class="chart-area"
        >
          <div class="chart-y-axis">
            <span>₱{{ Math.round(chartMaximum).toLocaleString('en-PH') }}</span>
            <span>₱{{ Math.round(chartMaximum * .75).toLocaleString('en-PH') }}</span>
            <span>₱{{ Math.round(chartMaximum * .5).toLocaleString('en-PH') }}</span>
            <span>₱{{ Math.round(chartMaximum * .25).toLocaleString('en-PH') }}</span>
            <span>₱0</span>
          </div>

          <div class="chart-plot">
            <div class="chart-grid-lines">
              <span></span>
              <span></span>
              <span></span>
              <span></span>
              <span></span>
            </div>

            <div
              v-for="bucket in chartBuckets"
              :key="bucket.key"
              class="chart-column-group"
            >
              <div class="bar-pair">
                <span
                  class="chart-bar deposit-bar"
                  :style="{ height: `${bucket.deposits / chartMaximum * 100}%` }"
                  :title="`Deposits: ${formatMoney(bucket.deposits)}`"
                ></span>

                <span
                  class="chart-bar withdrawal-bar"
                  :style="{ height: `${bucket.withdrawals / chartMaximum * 100}%` }"
                  :title="`Withdrawals: ${formatMoney(bucket.withdrawals)}`"
                ></span>
              </div>

              <span class="month-label">{{ bucket.label }}</span>
            </div>
          </div>
        </div>

        <div v-else class="chart-empty">
          <span>▥</span>
          <strong>No completed transactions in this period</strong>
          <p>
            Once you make a deposit or withdrawal, your activity will appear here.
          </p>
        </div>

        <p class="chart-note">
          Based on completed personal wallet records. Group wallet transactions
          are displayed separately in recent activity.
        </p>
      </div>
    </section>

    <!-- RECENT ACTIVITY -->
    <section class="content-section">
      <div class="section-heading">
        <div>
          <span class="section-kicker">LATEST RECORDS</span>
          <h2>Recent activity</h2>
          <p>Your latest personal and group transactions in one view.</p>
        </div>

        <NuxtLink to="/transactions" class="section-link">
          All transactions <span>↗</span>
        </NuxtLink>
      </div>

      <div class="activity-card">
        <div
          v-if="activities.length"
          class="activity-table-header"
        >
          <span>TRANSACTION</span>
          <span>WALLET</span>
          <span>DATE</span>
          <span>STATUS</span>
          <span class="amount-heading">AMOUNT</span>
        </div>

        <div
          v-for="activity in activities"
          :key="activity.id"
          class="activity-row"
        >
          <div class="activity-description">
            <span
              class="activity-symbol"
              :class="activity.amount >= 0 ? 'symbol-in' : 'symbol-out'"
            >
              {{ activity.amount >= 0 ? '↓' : '↑' }}
            </span>

            <div>
              <strong>{{ activity.name }}</strong>
              <small>{{ activity.description }}</small>
            </div>
          </div>

          <span class="activity-wallet">{{ activity.wallet }}</span>
          <span class="activity-date">{{ activity.dateLabel }}</span>

          <span
            class="status-pill"
            :class="
              activity.status === 'Completed'
                ? 'status-paid'
                : activity.status === 'Failed'
                  ? 'status-failed'
                  : 'status-due'
            "
          >
            <i></i>{{ activity.status }}
          </span>

          <strong
            class="activity-amount"
            :class="activity.amount >= 0 ? 'amount-positive' : 'amount-negative'"
          >
            {{ formatActivityAmount(activity.amount) }}
          </strong>
        </div>

        <div v-if="!activities.length" class="activity-empty">
          <strong>No transactions yet</strong>
          <p>Your recent wallet activity will appear here.</p>
          <NuxtLink to="/deposit">
            Make your first deposit <span>→</span>
          </NuxtLink>
        </div>

        <div v-else class="activity-footnote">
          Personal and group transactions are combined for viewing only.
          Their balances and records remain separate.
        </div>
      </div>
    </section>

  </div>
</template>

<style scoped>
.dashboard {
  width: 100%;
  max-width: 1500px;
  margin: 0 auto;
  color: #26352f;
  font-family: var(--font-primary, 'DM Sans', sans-serif);
}

.welcome-panel {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  min-height: 190px;
  margin-bottom: 24px;
  padding: 30px 34px;
  border: 1px solid #dce9e1;
  border-radius: 18px;
  background: linear-gradient(115deg, #fff 0%, #f4faf6 66%, #e8f4ed 100%);
}

.welcome-copy {
  position: relative;
  z-index: 1;
}

.eyebrow,
.section-kicker {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: #43866e;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 1.35px;
}

.eyebrow-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #65b48f;
  box-shadow: 0 0 0 4px #dff1e6;
}

.welcome-panel h1 {
  margin: 13px 0 7px;
  color: #19352e;
  font-family: var(--font-heading, 'Source Serif 4', Georgia, serif);
  font-size: clamp(27px, 3vw, 38px);
  font-weight: 600;
  letter-spacing: -.8px;
  line-height: 1.15;
}

.welcome-panel h1 em {
  color: #43866e;
  font-style: normal;
}

.welcome-panel p {
  margin: 0;
  color: #74837a;
  font-size: 13px;
  line-height: 1.6;
}

.welcome-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 17px;
  color: #7e8c83;
  font-size: 11px;
}

.calendar-mark {
  color: #43866e;
  font-size: 15px;
}

.welcome-actions {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 10px;
  min-width: 180px;
}

.primary-action,
.secondary-action {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  min-height: 43px;
  padding: 0 17px;
  border-radius: 9px;
  text-decoration: none;
  font-size: 12px;
  font-weight: 700;
  transition: transform .2s, background .2s;
}

.primary-action {
  background: #193b30;
  color: #fff;
  box-shadow: 0 5px 14px #193b3020;
}

.primary-action:hover {
  background: #285747;
  transform: translateY(-1px);
}

.secondary-action {
  border: 1px solid #d9e7df;
  background: #fff;
  color: #365d4b;
}

.secondary-action:hover {
  background: #f4faf6;
}

.welcome-decoration {
  position: absolute;
  z-index: -1;
  right: 18%;
  top: -95px;
  width: 290px;
  height: 290px;
  border: 1px solid #d8e9df;
  border-radius: 50%;
  opacity: .75;
}

.welcome-decoration span {
  position: absolute;
  inset: 24px;
  border: 1px solid #d8e9df;
  border-radius: 50%;
}

.welcome-decoration span:nth-child(2) {
  inset: 50px;
}

.welcome-decoration span:nth-child(3) {
  inset: 76px;
  background: #e5f3e9aa;
}

/* SUMMARY CARDS */

.summary-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 15px;
  margin-bottom: 36px;
}

.summary-card {
  display: flex;
  min-width: 0;
  min-height: 184px;
  flex-direction: column;
  padding: 19px;
  border: 1px solid #e4ebe6;
  border-radius: 13px;
  background: #fff;
  box-shadow: 0 3px 14px #19352e08;
}

.personal-card {
  border-color: #193b30;
  background: linear-gradient(145deg, #193b30, #285747);
  color: #fff;
}

.summary-top {
  display: flex;
  align-items: center;
  gap: 9px;
}

.summary-icon {
  display: grid;
  width: 36px;
  height: 36px;
  flex: 0 0 36px;
  place-items: center;
  border-radius: 10px;
  font-size: 17px;
  font-weight: 700;
}

.personal-icon {
  background: #ffffff19;
  color: #a9e2c6;
}

.group-icon {
  background: #e6f4eb;
  color: #39775b;
}

.members-icon {
  background: #edf0fa;
  color: #6879ad;
}

.pending-icon {
  background: #fff3df;
  color: #a8752c;
}

.summary-label {
  flex: 1;
  color: #7b8980;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: .8px;
}

.personal-card .summary-label {
  color: #b8d0c3;
}

.metric-index {
  color: #a6b0aa;
  font-size: 9px;
  font-weight: 700;
}

.visibility-button {
  display: grid;
  width: 30px;
  height: 30px;
  place-items: center;
  border: 0;
  border-radius: 7px;
  background: #ffffff12;
  color: #e8f5ed;
  cursor: pointer;
}

.visibility-button:hover {
  background: #ffffff24;
}

.visibility-button svg {
  width: 17px;
  height: 17px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.7;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.metric-caption {
  margin-top: 20px;
  color: #859188;
  font-size: 11px;
}

.personal-card .metric-caption {
  color: #c5d9ce;
}

.main-metric {
  display: block;
  margin-top: 5px;
  color: #203b30;
  font-size: clamp(19px, 2vw, 25px);
  font-weight: 700;
  letter-spacing: -.7px;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}

.personal-card .main-metric {
  color: #fff;
}

.summary-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 7px;
  margin-top: auto;
  padding-top: 14px;
  color: #8b9890;
  font-size: 9px;
}

.summary-bottom a {
  color: #43866e;
  font-size: 10px;
  font-weight: 700;
  text-decoration: none;
  white-space: nowrap;
}

.summary-bottom a:hover {
  text-decoration: underline;
}

.personal-card .summary-bottom {
  border-top: 1px solid #ffffff25;
  color: #c1d5ca;
}

.personal-card .summary-bottom a {
  color: #a9e2c6;
}

/* CONTENT SECTIONS */

.content-section {
  margin-bottom: 35px;
}

.section-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 16px;
}

.section-heading h2 {
  margin: 6px 0 4px;
  color: #203b30;
  font-family: var(--font-heading, 'Source Serif 4', Georgia, serif);
  font-size: 23px;
  font-weight: 600;
  letter-spacing: -.35px;
}

.section-heading p {
  margin: 0;
  color: #87938b;
  font-size: 11px;
  line-height: 1.6;
}

.section-link {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  flex-shrink: 0;
  padding-bottom: 3px;
  color: #43866e;
  font-size: 11px;
  font-weight: 700;
  text-decoration: none;
}

.section-link:hover {
  text-decoration: underline;
}

/* GROUP CARDS */

.group-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 15px;
}

.group-card {
  min-width: 0;
  padding: 19px;
  border: 1px solid #e4ebe6;
  border-radius: 13px;
  background: #fff;
  box-shadow: 0 3px 14px #19352e07;
  transition: transform .2s, box-shadow .2s, border-color .2s;
}

.group-card:hover {
  transform: translateY(-2px);
  border-color: #c8ded1;
  box-shadow: 0 8px 22px #19352e0d;
}

.group-card-top,
.group-identity {
  display: flex;
  align-items: center;
}

.group-card-top {
  justify-content: space-between;
  gap: 10px;
}

.group-identity {
  min-width: 0;
  gap: 10px;
}

.group-avatar {
  display: grid;
  width: 40px;
  height: 40px;
  flex: 0 0 40px;
  place-items: center;
  border-radius: 11px;
  background: #e7f3eb;
  color: #315f4a;
  font-size: 15px;
  font-weight: 800;
}

.group-name-wrap {
  min-width: 0;
}

.group-name-wrap h3 {
  overflow: hidden;
  margin: 0 0 4px;
  color: #263a31;
  font-size: 13px;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.group-name-wrap > span {
  color: #89958e;
  font-size: 10px;
}

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 9px;
  border-radius: 30px;
  font-size: 9px;
  font-weight: 700;
  white-space: nowrap;
}

.status-pill i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}

.status-paid {
  background: #e8f5ed;
  color: #28734c;
}

.status-due {
  background: #fff3df;
  color: #94611c;
}

.status-failed {
  background: #fcebea;
  color: #b42318;
}

.group-balance {
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin: 22px 0 13px;
}

.group-balance > span,
.group-details,
.progress-head {
  color: #87938b;
  font-size: 10px;
}

.group-balance strong {
  color: #203b30;
  font-size: 22px;
  font-weight: 700;
  letter-spacing: -.5px;
  font-variant-numeric: tabular-nums;
}

.group-details {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  padding-bottom: 15px;
  border-bottom: 1px solid #edf1ed;
}

.progress-head {
  display: flex;
  justify-content: space-between;
  margin: 14px 0 8px;
}

.progress-head strong {
  color: #43866e;
}

.progress-track {
  height: 6px;
  overflow: hidden;
  border-radius: 20px;
  background: #eaf0eb;
}

.progress-track span {
  display: block;
  height: 100%;
  border-radius: 20px;
  background: linear-gradient(90deg, #43866e, #8bc9a7);
  transition: width .3s;
}

.group-open-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 16px;
  padding-top: 13px;
  border-top: 1px solid #edf1ed;
  color: #43866e;
  font-size: 11px;
  font-weight: 700;
  text-decoration: none;
}

.group-open-link:hover {
  color: #193b30;
}

.empty-groups,
.activity-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 36px 20px;
  border: 1px dashed #cfded4;
  border-radius: 13px;
  background: #fbfdfb;
  text-align: center;
}

.empty-icon {
  display: grid;
  width: 46px;
  height: 46px;
  place-items: center;
  margin-bottom: 12px;
  border-radius: 13px;
  background: #e8f5ed;
  color: #43866e;
  font-size: 22px;
}

.empty-groups strong,
.activity-empty strong {
  color: #294338;
  font-size: 13px;
}

.empty-groups p,
.activity-empty p {
  margin: 7px 0 13px;
  color: #87938b;
  font-size: 11px;
}

.empty-groups a,
.activity-empty a {
  color: #43866e;
  font-size: 11px;
  font-weight: 700;
  text-decoration: none;
}

/* FINANCIAL ANALYTICS */

.analytics-card {
  padding: 22px;
  border: 1px solid #e4ebe6;
  border-radius: 13px;
  background: #fff;
  box-shadow: 0 3px 14px #19352e07;
}

.analytics-topline {
  display: flex;
  align-items: flex-end;
  gap: 35px;
  flex-wrap: wrap;
}

.chart-total {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.chart-total > span {
  color: #87938b;
  font-size: 10px;
}

.chart-total strong {
  font-size: 19px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.deposit-total {
  color: #43866e;
}

.withdrawal-total {
  color: #bd8960;
}

.chart-legend {
  display: flex;
  gap: 17px;
  margin-left: auto;
  color: #718078;
  font-size: 10px;
}

.chart-legend span {
  display: flex;
  align-items: center;
  gap: 7px;
}

.chart-legend i {
  width: 9px;
  height: 9px;
  border-radius: 3px;
}

.legend-deposit {
  background: #43866e;
}

.legend-withdrawal {
  background: #d7ad82;
}

.period-control {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-left: auto;
  color: #849188;
  font-size: 10px;
}

.period-control select {
  min-height: 36px;
  padding: 0 30px 0 11px;
  border: 1px solid #dfe8e1;
  border-radius: 8px;
  background: #fff;
  color: #40564a;
  font: inherit;
  cursor: pointer;
}

.chart-area {
  display: flex;
  height: 225px;
  gap: 12px;
  margin-top: 24px;
}

.chart-y-axis {
  display: flex;
  width: 70px;
  flex: 0 0 70px;
  flex-direction: column;
  justify-content: space-between;
  padding-bottom: 24px;
  color: #9aa59e;
  font-size: 9px;
  text-align: right;
}

.chart-plot {
  position: relative;
  display: flex;
  flex: 1;
  justify-content: space-around;
  align-items: stretch;
  min-width: 0;
}

.chart-grid-lines {
  position: absolute;
  inset: 0 0 24px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.chart-grid-lines span {
  width: 100%;
  border-top: 1px dashed #e8eee9;
}

.chart-column-group {
  z-index: 1;
  display: flex;
  width: 100%;
  max-width: 90px;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
}

.bar-pair {
  display: flex;
  width: 100%;
  height: 201px;
  align-items: flex-end;
  justify-content: center;
  gap: 5px;
}

.chart-bar {
  width: min(22px, 28%);
  min-height: 0;
  border-radius: 5px 5px 0 0;
  transition: height .25s;
}

.deposit-bar {
  background: linear-gradient(180deg, #78b995, #43866e);
}

.withdrawal-bar {
  background: linear-gradient(180deg, #e7c7a5, #c99b6c);
}

.month-label {
  height: 24px;
  padding-top: 7px;
  color: #89958e;
  font-size: 9px;
}

.chart-empty {
  display: flex;
  min-height: 190px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #839087;
  text-align: center;
}

.chart-empty > span {
  margin-bottom: 8px;
  color: #78a88c;
  font-size: 27px;
}

.chart-empty strong {
  color: #365244;
  font-size: 12px;
}

.chart-empty p {
  margin: 6px 0 0;
  font-size: 10px;
}

.chart-note {
  margin: 12px 0 0;
  padding-top: 11px;
  border-top: 1px solid #eff2ef;
  color: #9aa49e;
  font-size: 9px;
  line-height: 1.5;
}

/* RECENT ACTIVITY */

.activity-card {
  overflow: hidden;
  border: 1px solid #e4ebe6;
  border-radius: 13px;
  background: #fff;
  box-shadow: 0 3px 14px #19352e07;
}

.activity-table-header,
.activity-row {
  display: grid;
  grid-template-columns:
    minmax(230px, 1.8fr)
    minmax(105px, .9fr)
    minmax(95px, .8fr)
    minmax(90px, .7fr)
    minmax(125px, .9fr);
  gap: 13px;
  align-items: center;
  padding: 13px 18px;
}

.activity-table-header {
  background: #f7faf7;
  color: #89958e;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: .65px;
}

.activity-row {
  min-height: 70px;
  border-top: 1px solid #edf1ed;
}

.activity-description {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 11px;
}

.activity-description > div {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 4px;
}

.activity-symbol {
  display: grid;
  width: 34px;
  height: 34px;
  flex: 0 0 34px;
  place-items: center;
  border-radius: 10px;
  font-size: 17px;
  font-weight: 700;
}

.symbol-in {
  background: #e8f5ed;
  color: #28734c;
}

.symbol-out {
  background: #fff1e9;
  color: #b47a54;
}

.activity-description strong {
  overflow: hidden;
  color: #293b32;
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.activity-description small {
  overflow: hidden;
  color: #89958e;
  font-size: 9px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.activity-wallet,
.activity-date {
  color: #89958e;
  font-size: 10px;
}

.activity-amount {
  text-align: right;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.amount-positive {
  color: #26724a;
}

.amount-negative {
  color: #a56d4d;
}

.amount-heading {
  text-align: right;
}

.activity-footnote {
  padding: 11px 18px;
  border-top: 1px solid #edf1ed;
  color: #929d95;
  font-size: 9px;
}

.activity-empty {
  border: 0;
  border-radius: 0;
}

.activity-empty a {
  margin-top: 4px;
}

/* RESPONSIVE */

@media (max-width: 1200px) {
  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .group-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .activity-table-header,
  .activity-row {
    grid-template-columns:
      minmax(190px, 1.6fr)
      minmax(95px, .8fr)
      minmax(85px, .7fr)
      minmax(85px, .7fr)
      minmax(115px, .9fr);
    gap: 9px;
    padding-right: 13px;
    padding-left: 13px;
  }
}

@media (max-width: 850px) {
  .welcome-panel {
    padding: 25px;
  }

  .welcome-actions {
    min-width: 165px;
  }

  .group-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .activity-table-header {
    display: none;
  }

  .activity-row {
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 8px 12px;
    padding: 14px;
  }

  .activity-wallet,
  .activity-date {
    display: none;
  }

  .activity-row .status-pill {
    justify-self: start;
  }

  .activity-amount {
    grid-column: 2;
    grid-row: 1;
  }

  .activity-description {
    grid-column: 1;
    grid-row: 1;
  }
}

@media (max-width: 600px) {
  .welcome-panel {
    align-items: flex-start;
    flex-direction: column;
    gap: 20px;
    min-height: 0;
    padding: 23px 20px;
  }

  .welcome-actions {
    width: 100%;
    min-width: 0;
    flex-direction: row;
  }

  .welcome-actions a {
    flex: 1;
    padding: 0 10px;
    font-size: 10px;
  }

  .welcome-decoration {
    right: -90px;
    top: -70px;
  }

  .summary-grid {
    gap: 10px;
  }

  .summary-card {
    min-height: 165px;
    padding: 15px;
  }

  .main-metric {
    font-size: 21px;
  }

  .group-grid {
    grid-template-columns: 1fr;
  }

  .section-heading {
    align-items: flex-start;
    flex-direction: column;
    gap: 9px;
  }

  .section-heading h2 {
    font-size: 21px;
  }

  .section-link {
    padding: 0;
  }

  .analytics-heading {
    align-items: flex-start;
  }

  .analytics-heading .period-control {
    margin: 0;
  }

  .analytics-card {
    padding: 15px;
  }

  .analytics-topline {
    gap: 17px;
  }

  .chart-total {
    min-width: calc(50% - 10px);
  }

  .chart-total strong {
    font-size: 16px;
  }

  .chart-legend {
    width: 100%;
    margin: 0;
  }

  .chart-area {
    height: 195px;
    gap: 7px;
  }

  .chart-y-axis {
    width: 55px;
    flex-basis: 55px;
    font-size: 8px;
  }

  .bar-pair {
    height: 171px;
    gap: 3px;
  }

  .chart-column-group {
    max-width: 55px;
  }

  .chart-bar {
    width: clamp(8px, 3vw, 15px);
  }

  .period-control {
    gap: 6px;
  }

  .period-control select {
    max-width: 135px;
  }

  .activity-row {
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .activity-description small {
    max-width: 220px;
  }

  .activity-footnote {
    line-height: 1.5;
  }
}

@media (max-width: 380px) {
  .summary-grid {
    grid-template-columns: 1fr;
  }

  .summary-card {
    min-height: 150px;
  }

  .welcome-panel h1 {
    font-size: 27px;
  }

  .welcome-actions {
    flex-direction: column;
  }

  .activity-description small {
    max-width: 175px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .dashboard * {
    scroll-behavior: auto !important;
    transition: none !important;
  }
}
</style>


<style scoped>
/* Keep the wallet summary visually separated and use a clear native select affordance. */
.personal-card .summary-bottom {
  border-top: 1px solid rgba(255,255,255,.24);
  padding-top: 15px;
}
.period-control select {
  appearance: none;
  -webkit-appearance: none;
  min-width: 138px;
  padding-right: 34px;
  background-color: #fff;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2340564a' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 11px center;
  transition: border-color .18s ease, box-shadow .18s ease, background-color .18s ease;
}
.period-control select:hover {
  border-color: #b9d2c3;
  background-color: #fbfdfb;
}
.period-control select:focus-visible {
  outline: none;
  border-color: #43866e;
  box-shadow: 0 0 0 3px rgba(67,134,110,.14);
}
.summary-icon :deep(svg) { display: block; }
.calendar-mark { flex: 0 0 auto; }
</style>
