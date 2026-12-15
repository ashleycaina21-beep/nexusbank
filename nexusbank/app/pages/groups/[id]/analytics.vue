
<script setup lang="ts">
import { useGroups } from '~/composables/useGroups'
import { useAuth } from '~/composables/useAuth'
import { useGroupWorkspace } from '~/composables/useGroupWorkspace'
import GroupNavigation from '~/components/groups/GroupNavigation.vue'
import { computed, ref } from 'vue'

const route = useRoute()

const { groups } = useGroups()
const { currentUser } = useAuth()

const {
  getMembers,
  getGroupTransactions
} = useGroupWorkspace()

const groupId = computed(() => Number(route.params.id))

const group = computed(() =>
  groups.value.find(item => item.id === groupId.value)
)

const transactions = computed(() =>
  group.value
    ? getGroupTransactions(group.value.id).filter(
        item => item.status === 'Completed'
      )
    : []
)

const members = computed(() =>
  group.value ? getMembers(group.value.id) : []
)

const hasAccess = computed(() =>
  Boolean(
    group.value &&
    currentUser.value &&
    (
      group.value.ownerId === currentUser.value.id ||
      group.value.memberIds.includes(currentUser.value.id)
    )
  )
)

const totalContributions = computed(() =>
  transactions.value
    .filter(item => item.type === 'Contribution')
    .reduce(
      (sum, item) => sum + Math.abs(Number(item.amount) || 0),
      0
    )
)

const totalWithdrawals = computed(() =>
  transactions.value
    .filter(item => item.type === 'Withdrawal')
    .reduce(
      (sum, item) => sum + Math.abs(Number(item.amount) || 0),
      0
    )
)

const availableBalance = computed(() =>
  totalContributions.value - totalWithdrawals.value
)

const contributionCount = computed(() =>
  transactions.value.filter(
    item => item.type === 'Contribution'
  ).length
)

const withdrawalCount = computed(() =>
  transactions.value.filter(
    item => item.type === 'Withdrawal'
  ).length
)

const transactionCount = computed(() =>
  transactions.value.length
)

const averageContribution = computed(() =>
  contributionCount.value
    ? totalContributions.value / contributionCount.value
    : 0
)

const averageWithdrawal = computed(() =>
  withdrawalCount.value
    ? totalWithdrawals.value / withdrawalCount.value
    : 0
)

const contributionPercentage = computed(() => {
  const total =
    totalContributions.value + totalWithdrawals.value

  return total > 0
    ? totalContributions.value / total * 100
    : 0
})

const withdrawalPercentage = computed(() => {
  const total =
    totalContributions.value + totalWithdrawals.value

  return total > 0
    ? totalWithdrawals.value / total * 100
    : 0
})

const activeFilter = ref('6 months')

const money = (value: number) =>
  new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(Number.isFinite(value) ? value : 0)

function getDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

function getMonthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

function getMonthLabel(date: Date) {
  return date.toLocaleDateString('en-PH', {
    month: 'short',
    year: '2-digit'
  })
}

// Choose a period based on the most recent recorded transaction.
const latestTransactionDate = computed(() => {
  const dates = transactions.value
    .map(item => getDate(item.date))
    .filter((date): date is Date => date !== null)

  if (!dates.length) return new Date()

  return new Date(
    Math.max(...dates.map(date => date.getTime()))
  )
})

const periodLength = computed(() =>
  activeFilter.value === '3 months' ? 3 : 6
)

// Build monthly contribution and withdrawal summaries.
const monthlyData = computed(() => {
  const latest = latestTransactionDate.value
  const months: {
    key: string
    label: string
    contributions: number
    withdrawals: number
    net: number
  }[] = []

  for (let offset = periodLength.value - 1; offset >= 0; offset--) {
    const date = new Date(
      latest.getFullYear(),
      latest.getMonth() - offset,
      1
    )

    const key = getMonthKey(date)

    const monthTransactions = transactions.value.filter(item => {
      const transactionDate = getDate(item.date)

      return transactionDate &&
        getMonthKey(transactionDate) === key
    })

    const contributions = monthTransactions
      .filter(item => item.type === 'Contribution')
      .reduce(
        (sum, item) => sum + Math.abs(Number(item.amount) || 0),
        0
      )

    const withdrawals = monthTransactions
      .filter(item => item.type === 'Withdrawal')
      .reduce(
        (sum, item) => sum + Math.abs(Number(item.amount) || 0),
        0
      )

    months.push({
      key,
      label: getMonthLabel(date),
      contributions,
      withdrawals,
      net: contributions - withdrawals
    })
  }

  return months
})

const maximumMonthlyValue = computed(() =>
  Math.max(
    1,
    ...monthlyData.value.flatMap(month => [
      month.contributions,
      month.withdrawals
    ])
  )
)

function barHeight(value: number) {
  return Math.max(
    value > 0 ? 4 : 0,
    value / maximumMonthlyValue.value * 100
  )
}

const recentTransactions = computed(() =>
  [...transactions.value]
    .sort((a, b) => {
      const dateA = getDate(a.date)?.getTime() ?? 0
      const dateB = getDate(b.date)?.getTime() ?? 0

      return dateB - dateA
    })
    .slice(0, 5)
)

function formatDate(value: string) {
  const date = getDate(value)

  if (!date) return 'Unknown date'

  return date.toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase() ?? '')
    .join('')
}

function amountClass(type: string) {
  return type === 'Contribution'
    ? 'positive'
    : 'negative'
}
</script>

<template>
  <main v-if="group && hasAccess" class="analytics-page">
    <div v-if="group.status === 'Closed'" class="closed-readonly-banner">Closed group · This page is available in read-only mode for historical review.</div>

    <!-- BREADCRUMB -->
    <div class="breadcrumb">
      <NuxtLink to="/groups">My Groups</NuxtLink>
      <span>/</span>
      <NuxtLink :to="`/groups/${group.id}`">
        {{ group.name }}
      </NuxtLink>
      <span>/</span>
      <span>Analytics</span>
    </div>
    <!-- HEADER -->
    <header class="page-header">
      <div>
        <span class="eyebrow">GROUP FINANCIAL REPORT</span>
        <h1>Group Analytics</h1>
        <p>
          Understand your group's financial activities and performance.
        </p>
      </div>

      <span class="live-label">
        <span></span>
        Demo financial data
      </span>
    </header>

    
    <GroupNavigation v-if="group" :group-id="group.id" active-tab="analytics" />

    <!-- FINANCIAL SUMMARY -->
    <section class="summary-grid">

      <article class="summary-card balance-card">
        <div class="card-label">
          Available Group Balance
        </div>

        <strong>{{ money(availableBalance) }}</strong>

        <small>Contributions less completed withdrawals</small>
      </article>

      <article class="summary-card">
        <div class="card-label">Total Contributions</div>

        <strong class="positive">
          {{ money(totalContributions) }}
        </strong>

        <small>{{ contributionCount }} transactions recorded</small>
      </article>

      <article class="summary-card">
        <div class="card-label">Total Withdrawals</div>

        <strong class="negative">
          {{ money(totalWithdrawals) }}
        </strong>

        <small>{{ withdrawalCount }} transactions recorded</small>
      </article>

      <article class="summary-card">
        <div class="card-label">Total Transactions</div>

        <strong>{{ transactionCount }}</strong>

        <small>Completed financial records</small>
      </article>

    </section>

    <!-- MONTHLY CHART -->
    <section class="content-card chart-card">

      <div class="section-heading">
        <div>
          <span class="eyebrow">FINANCIAL ACTIVITY</span>
          <h2>Monthly Financial Overview</h2>
          <p>Compare contributions and withdrawals over time.</p>
        </div>

        <select v-model="activeFilter" aria-label="Chart period">
          <option value="3 months">Last 3 months</option>
          <option value="6 months">Last 6 months</option>
        </select>
      </div>

      <div class="chart-legend">
        <span>
          <i class="legend-contribution"></i>
          Contributions
        </span>

        <span>
          <i class="legend-withdrawal"></i>
          Withdrawals
        </span>
      </div>

      <div class="chart">
        <div
          v-for="month in monthlyData"
          :key="month.key"
          class="chart-month"
        >
          <div class="bar-area">

            <div
              class="bar contribution-bar"
              :style="{ height: `${barHeight(month.contributions)}%` }"
              :title="`Contributions: ${money(month.contributions)}`"
            ></div>

            <div
              class="bar withdrawal-bar"
              :style="{ height: `${barHeight(month.withdrawals)}%` }"
              :title="`Withdrawals: ${money(month.withdrawals)}`"
            ></div>

          </div>

          <span class="month-label">{{ month.label }}</span>
        </div>
      </div>

      <div class="chart-bottom">
        <div>
          <span>Period contributions</span>
          <strong class="positive">
            {{ money(monthlyData.reduce((sum, item) => sum + item.contributions, 0)) }}
          </strong>
        </div>

        <div>
          <span>Period withdrawals</span>
          <strong class="negative">
            {{ money(monthlyData.reduce((sum, item) => sum + item.withdrawals, 0)) }}
          </strong>
        </div>
      </div>

    </section>

    <!-- CONTRIBUTION VS WITHDRAWAL -->
    <section class="analysis-grid">

      <article class="content-card">
        <div class="section-heading">
          <div>
            <span class="eyebrow">FUND DISTRIBUTION</span>
            <h2>Financial Composition</h2>
            <p>Compare total incoming and outgoing transactions.</p>
          </div>
        </div>

        <div class="composition-bar">
          <div
            class="composition-contributions"
            :style="{ width: `${contributionPercentage}%` }"
          ></div>

          <div
            class="composition-withdrawals"
            :style="{ width: `${withdrawalPercentage}%` }"
          ></div>
        </div>

        <div class="composition-item">
          <span>
            <i class="legend-contribution"></i>
            Contributions
          </span>

          <strong>{{ contributionPercentage.toFixed(1) }}%</strong>
        </div>

        <div class="composition-item">
          <span>
            <i class="legend-withdrawal"></i>
            Withdrawals
          </span>

          <strong>{{ withdrawalPercentage.toFixed(1) }}%</strong>
        </div>

        <div class="composition-total">
          <span>Net available balance</span>
          <strong>{{ money(availableBalance) }}</strong>
        </div>
      </article>

      <!-- STATISTICS -->
      <article class="content-card">
        <div class="section-heading">
          <div>
            <span class="eyebrow">TRANSACTION STATISTICS</span>
            <h2>Average Transaction</h2>
            <p>Average amounts based on completed records.</p>
          </div>
        </div>

        <div class="stat-row">
          <div class="stat-icon contribution-icon">↓</div>

          <div class="stat-details">
            <span>Average Contribution</span>
            <strong>{{ money(averageContribution) }}</strong>
          </div>
        </div>

        <div class="stat-row">
          <div class="stat-icon withdrawal-icon">↑</div>

          <div class="stat-details">
            <span>Average Withdrawal</span>
            <strong>{{ money(averageWithdrawal) }}</strong>
          </div>
        </div>

        <div class="stat-row">
          <div class="stat-icon member-icon">♙</div>

          <div class="stat-details">
            <span>Total Group Members</span>
            <strong>{{ members.length }}</strong>
          </div>
        </div>

        <div class="stat-row">
          <div class="stat-icon transaction-icon">↔</div>

          <div class="stat-details">
            <span>Recorded Transactions</span>
            <strong>{{ transactionCount }}</strong>
          </div>
        </div>
      </article>

    </section>

    <!-- MONTHLY BREAKDOWN -->
    <section class="content-card breakdown-card">
      <div class="section-heading">
        <div>
          <span class="eyebrow">DETAILED REPORT</span>
          <h2>Monthly Breakdown</h2>
          <p>Review the group's monthly financial activity.</p>
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Month</th>
              <th>Contributions</th>
              <th>Withdrawals</th>
              <th>Net Activity</th>
            </tr>
          </thead>

          <tbody>
            <tr
              v-for="month in [...monthlyData].reverse()"
              :key="month.key"
            >
              <td><strong>{{ month.label }}</strong></td>

              <td class="positive">
                {{ money(month.contributions) }}
              </td>

              <td class="negative">
                {{ money(month.withdrawals) }}
              </td>

              <td :class="month.net >= 0 ? 'positive' : 'negative'">
                {{ money(month.net) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- RECENT TRANSACTIONS -->
    <section class="content-card recent-card">

      <div class="section-heading">
        <div>
          <span class="eyebrow">LATEST ACTIVITY</span>
          <h2>Recent Transactions</h2>
          <p>The five most recent completed financial records.</p>
        </div>

        <NuxtLink
          :to="`/groups/${group.id}/transactions`"
          class="view-all"
        >
          View all →
        </NuxtLink>
      </div>

      <div v-if="recentTransactions.length" class="recent-list">

        <article
          v-for="item in recentTransactions"
          :key="item.id"
          class="recent-item"
        >
          <div
            class="recent-icon"
            :class="item.type.toLowerCase()"
          >
            {{ item.type === 'Contribution' ? '↓' : '↑' }}
          </div>

          <div class="recent-details">
            <strong>{{ item.memberName }}</strong>
            <small>{{ item.description }}</small>
            <small>{{ formatDate(item.date) }}</small>
          </div>

          <div
            class="recent-amount"
            :class="amountClass(item.type)"
          >
            {{ item.type === 'Contribution' ? '+' : '-' }}{{ money(Math.abs(Number(item.amount))) }}
          </div>
        </article>

      </div>

      <div v-else class="empty-state">
        <h3>No financial activity yet</h3>
        <p>Completed transactions will appear here.</p>
      </div>

    </section>

    <!-- DISCLAIMER -->
    <p class="disclaimer">
      Academic demonstration only. Analytics are calculated from
      the group's recorded completed transactions. They are not
      actual bank statements or verified financial records.
    </p>

  </main>

  <main v-else class="not-found">
    <h1>Group Not Available</h1>
    <p>This group does not exist, is closed, or you are not a member.</p>
    <NuxtLink to="/groups">Return to My Groups</NuxtLink>
  </main>
</template>

<style scoped>
.analytics-page .page-header h1 { font-size: 28px; line-height: 1.2; letter-spacing: -0.6px; }

.analytics-page {
  width: 100%;
  color: #263a33;
}

.breadcrumb {
  display: flex;
  flex-wrap: wrap;
  gap: 9px;
  margin-bottom: 20px;
  color: #89958e;
  font-size: 11px;
}

.breadcrumb a {
  color: #60766a;
  text-decoration: none;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 15px;
  margin-bottom: 20px;
}

.page-header h1 {
  margin: 6px 0;
  color: #203b33;
  font-size: 24px;
}

.page-header p {
  margin: 0;
  color: #829087;
  font-size: 11px;
}

.eyebrow {
  color: #428d75;
  font-size: 9px;
  font-weight: 750;
  letter-spacing: 1px;
}

.live-label {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 8px 11px;
  border: 1px solid #e3eae6;
  border-radius: 20px;
  color: #78877f;
  font-size: 9px;
}

.live-label span {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #d5a15a;
}

.group-nav {
  display: flex;
  gap: 5px;
  overflow-x: auto;
  margin-bottom: 18px;
  padding: 5px;
  border: 1px solid #e3eae6;
  border-radius: 9px;
  background: white;
}

.group-nav a {
  padding: 9px 12px;
  border-radius: 7px;
  color: #718078;
  font-size: 10px;
  font-weight: 650;
  text-decoration: none;
  white-space: nowrap;
}

.group-nav a.active {
  background: #193b30;
  color: white;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.summary-card {
  min-width: 0;
  padding: 16px;
  border: 1px solid #e3eae6;
  border-radius: 10px;
  background: white;
}

.card-label {
  color: #78877f;
  font-size: 10px;
}

.summary-card strong {
  display: block;
  margin: 11px 0 6px;
  color: #203a32;
  font-size: 19px;
  overflow-wrap: anywhere;
}

.summary-card small {
  color: #89958e;
  font-size: 9px;
}

.balance-card {
  background: #193b30;
  border-color: #193b30;
}

.balance-card .card-label,
.balance-card small {
  color: #c2d8cc;
}

.balance-card strong {
  color: white;
}

.positive {
  color: #28774e !important;
}

.negative {
  color: #bd554d !important;
}

.content-card {
  min-width: 0;
  margin-top: 16px;
  padding: 19px;
  border: 1px solid #e3eae6;
  border-radius: 11px;
  background: white;
}

.section-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 20px;
}

.section-heading h2 {
  margin: 5px 0;
  color: #263a33;
  font-size: 16px;
}

.section-heading p {
  margin: 0;
  color: #89958e;
  font-size: 10px;
}

.section-heading select {
  padding: 9px;
  border: 1px solid #dfe7e1;
  border-radius: 7px;
  background: white;
  color: #344a40;
  font-size: 10px;
}

.chart-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
  margin-bottom: 18px;
}

.chart-legend span,
.composition-item span {
  display: flex;
  align-items: center;
  gap: 7px;
  color: #718078;
  font-size: 10px;
}

.legend-contribution,
.legend-withdrawal {
  display: inline-block;
  width: 9px;
  height: 9px;
  border-radius: 3px;
}

.legend-contribution {
  background: #397b5c;
}

.legend-withdrawal {
  background: #d99b65;
}

.chart {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 12px;
  min-height: 205px;
  padding: 15px 5px 0;
  border-bottom: 1px solid #e7ede8;
}

.chart-month {
  display: flex;
  flex-direction: column;
  min-width: 0;
  align-items: center;
  justify-content: flex-end;
}

.bar-area {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 5px;
  width: 100%;
  height: 165px;
  border-bottom: 1px dashed #e9eeea;
}

.bar {
  width: min(25px, 35%);
  min-height: 0;
  border-radius: 5px 5px 0 0;
  transition: height .3s ease;
}

.contribution-bar {
  background: #397b5c;
}

.withdrawal-bar {
  background: #d99b65;
}

.month-label {
  padding: 9px 0;
  color: #78877f;
  font-size: 9px;
  text-align: center;
}

.chart-bottom {
  display: flex;
  flex-wrap: wrap;
  gap: 30px;
  margin-top: 17px;
}

.chart-bottom div {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.chart-bottom span {
  color: #89958e;
  font-size: 9px;
}

.chart-bottom strong {
  font-size: 13px;
}

.analysis-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 15px;
}

.analysis-grid .content-card {
  min-width: 0;
}

.composition-bar {
  display: flex;
  width: 100%;
  height: 14px;
  overflow: hidden;
  margin: 24px 0;
  border-radius: 20px;
  background: #edf1ee;
}

.composition-contributions {
  background: #397b5c;
  transition: width .3s ease;
}

.composition-withdrawals {
  background: #d99b65;
  transition: width .3s ease;
}

.composition-item {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  margin: 15px 0;
}

.composition-item strong {
  color: #344a40;
  font-size: 11px;
}

.composition-total {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  margin-top: 22px;
  padding-top: 15px;
  border-top: 1px solid #edf0ee;
}

.composition-total span {
  color: #78877f;
  font-size: 10px;
}

.composition-total strong {
  color: #203b33;
  font-size: 12px;
}

.stat-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 13px 0;
  border-bottom: 1px solid #edf0ee;
}

.stat-row:last-child {
  border-bottom: 0;
}

.stat-icon {
  display: grid;
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  place-items: center;
  border-radius: 9px;
  font-size: 15px;
  font-weight: 750;
}

.contribution-icon,
.member-icon {
  background: #e4f3e9;
  color: #28774e;
}

.withdrawal-icon {
  background: #fff0e4;
  color: #b87539;
}

.transaction-icon {
  background: #eaf0f9;
  color: #5277a5;
}

.stat-details {
  display: flex;
  flex: 1;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}

.stat-details span {
  color: #78877f;
  font-size: 10px;
}

.stat-details strong {
  color: #344a40;
  font-size: 11px;
  text-align: right;
}

.table-wrap {
  width: 100%;
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  white-space: nowrap;
}

thead {
  background: #f5f8f5;
}

th {
  padding: 12px 10px;
  color: #78877f;
  font-size: 9px;
}

td {
  padding: 13px 10px;
  border-bottom: 1px solid #edf0ee;
  color: #40564a;
  font-size: 10px;
}

td strong {
  color: #344a40;
}

.view-all {
  color: #39745b;
  font-size: 10px;
  font-weight: 700;
  text-decoration: none;
}

.recent-list {
  display: flex;
  flex-direction: column;
}

.recent-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 13px 0;
  border-bottom: 1px solid #edf0ee;
}

.recent-item:last-child {
  border-bottom: 0;
}

.recent-icon {
  display: grid;
  flex-shrink: 0;
  width: 37px;
  height: 37px;
  place-items: center;
  border-radius: 50%;
  font-size: 16px;
  font-weight: 750;
}

.recent-icon.contribution {
  background: #e4f3e9;
  color: #28774e;
}

.recent-icon.withdrawal {
  background: #fff0e4;
  color: #b87539;
}

.recent-details {
  display: flex;
  flex: 1;
  min-width: 0;
  flex-direction: column;
  gap: 4px;
}

.recent-details strong {
  color: #344a40;
  font-size: 10px;
}

.recent-details small {
  color: #89958e;
  font-size: 9px;
  overflow-wrap: anywhere;
}

.recent-amount {
  font-size: 11px;
  font-weight: 750;
  white-space: nowrap;
}

.empty-state {
  padding: 25px;
  text-align: center;
}

.empty-state h3 {
  color: #344a40;
  font-size: 13px;
}

.empty-state p {
  color: #89958e;
  font-size: 10px;
}

.disclaimer {
  margin-top: 16px;
  color: #89958e;
  font-size: 10px;
  line-height: 1.6;
}

.not-found {
  padding: 50px 20px;
  text-align: center;
}

.not-found h1 {
  color: #203b33;
  font-size: 20px;
}

.not-found p,
.not-found a {
  color: #78877f;
  font-size: 11px;
}

@media (max-width: 1000px) {
  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 700px) {
  .analysis-grid {
    grid-template-columns: 1fr;
  }

  .page-header {
    align-items: flex-start;
    flex-direction: column;
  }

  .chart {
    gap: 5px;
  }

  .bar {
    width: 22px;
  }
}

@media (max-width: 450px) {
  .summary-grid {
    gap: 8px;
  }

  .summary-card {
    padding: 12px;
  }

  .summary-card strong {
    font-size: 15px;
  }

  .content-card {
    padding: 13px;
  }

  .section-heading {
    align-items: flex-start;
  }

  .stat-details {
    flex-direction: column;
    align-items: flex-start;
  }

  .chart-bottom {
    gap: 15px;
  }
}
</style>

<style>
.closed-readonly-banner { margin:12px 0; padding:12px 15px; border:1px solid #e7dfc9; border-radius:9px; background:#fff9ec; color:#765b2b; font-size:11px; }
</style>
