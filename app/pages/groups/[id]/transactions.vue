
<script setup lang="ts">
import { useGroups } from '~/composables/useGroups'
import { useAuth } from '~/composables/useAuth'
import { useGroupWorkspace } from '~/composables/useGroupWorkspace'
import GroupNavigation from '~/components/groups/GroupNavigation.vue'
import { computed, ref } from 'vue'

const route = useRoute()

const { groups } = useGroups()
const { currentUser } = useAuth()
const { getGroupTransactions } = useGroupWorkspace()

const groupId = computed(() => Number(route.params.id))

const group = computed(() =>
  groups.value.find(item => item.id === groupId.value)
)

const hasAccess = computed(() =>
  Boolean(
    group.value &&
    currentUser.value &&
    (
      group.value.ownerId === currentUser.value.id ||
      group.value.memberIds.includes(currentUser.value.id)
    ) &&
    group.value.status !== 'Closed'
  )
)

type TransactionFilter = 'All' | 'Contribution' | 'Withdrawal'

const activeFilter = ref<TransactionFilter>('All')
const searchQuery = ref('')
const sortOrder = ref<'Newest' | 'Oldest'>('Newest')

const transactions = computed(() =>
  group.value
    ? getGroupTransactions(group.value.id).filter(
        item => item.status === 'Completed'
      )
    : []
)

function getTimestamp(date: string) {
  const parsed = new Date(date).getTime()
  return Number.isNaN(parsed) ? 0 : parsed
}

// Sort oldest first to calculate the running balance correctly.
const chronologicalTransactions = computed(() =>
  transactions.value
    .map((item, index) => ({ ...item, originalIndex: index }))
    .sort((a, b) =>
      getTimestamp(a.date) - getTimestamp(b.date) ||
      a.originalIndex - b.originalIndex
    )
)

const transactionsWithBalance = computed(() => {
  let balance = 0

  return chronologicalTransactions.value.map(item => {
    const amount = Math.abs(Number(item.amount) || 0)

    if (item.type === 'Contribution') {
      balance += amount
    } else if (item.type === 'Withdrawal') {
      balance -= amount
    }

    return {
      ...item,
      displayAmount: amount,
      runningBalance: balance
    }
  })
})

const filteredTransactions = computed(() => {
  const term = searchQuery.value.trim().toLowerCase()

  let result = transactionsWithBalance.value.filter(item => {
    const matchesType =
      activeFilter.value === 'All' ||
      item.type === activeFilter.value

    const matchesSearch =
      !term ||
      item.id.toLowerCase().includes(term) ||
      item.memberName.toLowerCase().includes(term) ||
      item.description.toLowerCase().includes(term)

    return matchesType && matchesSearch
  })

  if (sortOrder.value === 'Newest') {
    result = [...result].reverse()
  }

  return result
})

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(Number.isFinite(value) ? value : 0)
}

function formatDate(value: string) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return 'Unknown date'

  return date.toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}

function formatTime(value: string) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return ''

  return date.toLocaleTimeString('en-PH', {
    hour: '2-digit',
    minute: '2-digit'
  })
}

function transactionAmount(item: { type: string; displayAmount: number }) {
  return item.type === 'Contribution'
    ? `+${formatCurrency(item.displayAmount)}`
    : `-${formatCurrency(item.displayAmount)}`
}

function exportTransactions() {
  if (!import.meta.client || !group.value) return

  const headers = [
    'Reference',
    'Type',
    'Member',
    'Date',
    'Description',
    'Amount',
    'Running Balance'
  ]

  const rows = filteredTransactions.value.map(item => [
    item.id,
    item.type,
    item.memberName,
    item.date,
    item.description,
    item.displayAmount.toFixed(2),
    item.runningBalance.toFixed(2)
  ])

  const escapeCsv = (value: unknown) =>
    `"${String(value ?? '').replace(/"/g, '""')}"`

  const csv = [
    headers.map(escapeCsv).join(','),
    ...rows.map(row => row.map(escapeCsv).join(','))
  ].join('\r\n')

  const blob = new Blob(['\uFEFF' + csv], {
    type: 'text/csv;charset=utf-8;'
  })

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = `NexusBank-Group-${group.value.id}-Transactions.csv`

  document.body.appendChild(link)
  link.click()
  link.remove()

  URL.revokeObjectURL(url)
}

function printTransactions() {
  if (import.meta.client) {
    window.print()
  }
}
</script>

<template>
  <main v-if="group && hasAccess" class="transactions-page">
    <div v-if="group.status === 'Closed'" class="closed-readonly-banner">Closed group · This page is available in read-only mode for historical review.</div>

    <!-- BREADCRUMB -->
    <div class="breadcrumb">
      <NuxtLink to="/groups">My Groups</NuxtLink>
      <span>/</span>
      <NuxtLink :to="`/groups/${group.id}`">
        {{ group.name }}
      </NuxtLink>
      <span>/</span>
      <span>Transactions</span>
    </div>
    <!-- HEADER -->
    <header class="page-header">
      <div>
        <h1>Group Transactions</h1>
        <p>
          View and track all financial activities of
          {{ group.name }}.
        </p>
      </div>

      <div class="header-actions">
        <NuxtLink class="secondary-button report-link" :to="`/groups/${group.id}/report`">Financial Report</NuxtLink>
        <button class="secondary-button" @click="printTransactions">
          Print
        </button>

        <button
          class="primary-button"
          :disabled="!filteredTransactions.length"
          @click="exportTransactions"
        >
          Export CSV
        </button>
      </div>
    </header>

    
    <GroupNavigation v-if="group" :group-id="group.id" active-tab="transactions" />

    <!-- FILTERS -->
    <section class="content-card">

      <div class="section-heading">
        <div>
          <span class="eyebrow">FINANCIAL HISTORY</span>
          <h2>Transaction Records</h2>
          <p>Search, filter, and review your group transactions.</p>
        </div>

        <span class="record-count">
          {{ filteredTransactions.length }} records
        </span>
      </div>

      <div class="filter-tabs">
        <button
          v-for="filter in ['All', 'Contribution', 'Withdrawal'] as const"
          :key="filter"
          :class="{ active: activeFilter === filter }"
          @click="activeFilter = filter"
        >
          {{ filter === 'All' ? 'All Transactions' : filter + 's' }}
        </button>
      </div>

      <div class="toolbar">
        <div class="search-box">
          <span>⌕</span>
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Search reference, member, or description..."
          />
        </div>

        <select v-model="sortOrder" aria-label="Sort transactions">
          <option value="Newest">Newest first</option>
          <option value="Oldest">Oldest first</option>
        </select>
      </div>

      <!-- TABLE -->
      <div v-if="filteredTransactions.length" class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Transaction</th>
              <th>Member</th>
              <th>Date</th>
              <th>Type</th>
              <th>Amount</th>
              <th>Running Balance</th>
            </tr>
          </thead>

          <tbody>
            <tr
              v-for="item in filteredTransactions"
              :key="item.id"
            >
              <td>
                <strong class="reference">{{ item.id }}</strong>
                <small class="description">{{ item.description }}</small>
              </td>

              <td>{{ item.memberName }}</td>

              <td>
                <strong>{{ formatDate(item.date) }}</strong>
                <small class="description">
                  {{ formatTime(item.date) }}
                </small>
              </td>

              <td>
                <span
                  class="type-badge"
                  :class="item.type.toLowerCase()"
                >
                  {{ item.type }}
                </span>
              </td>

              <td
                class="amount-cell"
                :class="item.type === 'Contribution' ? 'positive' : 'negative'"
              >
                {{ transactionAmount(item) }}
              </td>

              <td class="balance-cell">
                {{ formatCurrency(item.runningBalance) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- EMPTY STATE -->
      <div v-else class="empty-state">
        <div class="empty-icon">↗</div>

        <h3>
          {{ searchQuery
            ? 'No matching transactions'
            : 'No transactions yet'
          }}
        </h3>

        <p>
          {{
            searchQuery
              ? 'Try another search term or change your filter.'
              : 'Completed group contributions and approved withdrawals will appear here.'
          }}
        </p>

        <button
          v-if="searchQuery || activeFilter !== 'All'"
          class="secondary-button"
          @click="searchQuery = ''; activeFilter = 'All'"
        >
          Clear filters
        </button>
      </div>

    </section>

    <p class="disclaimer">
      NexusBank academic demonstration. Transaction information
      is based on the frontend mock data and is not an audited
      financial statement.
    </p>

  </main>

  <main v-else class="not-found">
    <h1>Group Not Available</h1>
    <p>
      This group does not exist, is closed, or you are not a member.
    </p>
    <NuxtLink to="/groups">Return to My Groups</NuxtLink>
  </main>
</template>

<style scoped>
.transactions-page {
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

.report-link { text-decoration: none; display: inline-flex; align-items: center; }

.header-actions {
  display: flex;
  gap: 8px;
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

.group-nav a:hover:not(.active) {
  background: #f2f7f3;
}

.positive {
  color: #268454 !important;
}

.negative {
  color: #c15c52 !important;
}

.content-card {
  min-width: 0;
  margin-bottom: 15px;
  padding: 18px;
  border: 1px solid #e3eae6;
  border-radius: 11px;
  background: white;
}

.section-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 17px;
}

.section-heading h2 {
  margin: 5px 0;
  color: #263a33;
  font-size: 15px;
}

.section-heading p {
  margin: 0;
  color: #89958e;
  font-size: 10px;
}

.record-count {
  padding: 6px 10px;
  border-radius: 20px;
  background: #edf5ef;
  color: #39745b;
  font-size: 9px;
  font-weight: 700;
}

.primary-button,
.secondary-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 37px;
  padding: 0 14px;
  border-radius: 7px;
  font-size: 10px;
  font-weight: 700;
  cursor: pointer;
}

.primary-button {
  border: 1px solid #193b30;
  background: #193b30;
  color: white;
}

.secondary-button {
  border: 1px solid #dfe7e1;
  background: white;
  color: #344a40;
}

.primary-button:disabled {
  opacity: .5;
  cursor: not-allowed;
}

.filter-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-bottom: 15px;
}

.filter-tabs button {
  padding: 8px 12px;
  border: 1px solid #e1e8e3;
  border-radius: 20px;
  background: white;
  color: #718078;
  font-size: 9px;
  cursor: pointer;
}

.filter-tabs button.active {
  border-color: #193b30;
  background: #193b30;
  color: white;
}

.toolbar {
  display: flex;
  gap: 10px;
  margin-bottom: 17px;
}

.search-box {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 8px;
  min-width: 0;
  padding: 0 11px;
  border: 1px solid #dfe7e1;
  border-radius: 7px;
}

.search-box span {
  color: #829087;
  font-size: 18px;
}

.search-box input {
  width: 100%;
  min-width: 0;
  height: 38px;
  border: 0;
  outline: none;
  background: transparent;
  color: #344a40;
  font-size: 10px;
}

.toolbar select {
  padding: 0 10px;
  border: 1px solid #dfe7e1;
  border-radius: 7px;
  background: white;
  color: #344a40;
  font-size: 10px;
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
  font-weight: 700;
}

td {
  padding: 13px 10px;
  border-bottom: 1px solid #edf0ee;
  color: #40564a;
  font-size: 10px;
}

tbody tr:hover {
  background: #fafcfb;
}

.reference {
  display: block;
  color: #30483d;
  font-size: 10px;
}

.description {
  display: block;
  margin-top: 5px;
  color: #89958e;
  font-size: 9px;
  white-space: normal;
  max-width: 190px;
}

.type-badge {
  display: inline-flex;
  padding: 5px 9px;
  border-radius: 20px;
  font-size: 9px;
  font-weight: 700;
}

.type-badge.contribution {
  background: #e4f5e9;
  color: #28774e;
}

.type-badge.withdrawal {
  background: #fdebea;
  color: #b33c36;
}

.amount-cell {
  font-weight: 750;
}

.balance-cell {
  color: #30483d;
  font-weight: 750;
}

.empty-state {
  padding: 35px 15px;
  text-align: center;
}

.empty-icon {
  display: grid;
  width: 45px;
  height: 45px;
  margin: auto;
  place-items: center;
  border-radius: 50%;
  background: #eaf5ed;
  color: #39745b;
  font-size: 20px;
}

.empty-state h3 {
  margin: 12px 0 5px;
  color: #344a40;
  font-size: 13px;
}

.empty-state p {
  margin-bottom: 15px;
  color: #89958e;
  font-size: 10px;
}

.disclaimer {
  margin-top: 15px;
  color: #89958e;
  font-size: 10px;
  line-height: 1.6;
}

.not-found {
  padding: 60px 20px;
  border: 1px solid #e3eae6;
  border-radius: 12px;
  background: white;
  text-align: center;
}

.not-found h1 {
  color: #203b33;
  font-size: 20px;
}

.not-found p {
  color: #78877f;
  font-size: 11px;
}

.not-found a {
  color: #34765e;
  font-size: 11px;
}

@media (max-width: 600px) {
  .page-header {
    align-items: flex-start;
    flex-direction: column;
  }

  .report-link { text-decoration: none; display: inline-flex; align-items: center; }

.header-actions {
    width: 100%;
  }

  .header-actions button {
    flex: 1;
  }

  .content-card {
    padding: 13px;
  }

  .toolbar {
    flex-direction: column;
  }

  .toolbar select {
    min-height: 38px;
  }
}

@media print {
  .group-nav,
  .header-actions,
  .filter-tabs,
  .toolbar {
    display: none !important;
  }

  .transactions-page {
    color: #000;
  }

  .content-card {
    break-inside: avoid;
  }
}
</style>

<style>
.closed-readonly-banner { margin:12px 0; padding:12px 15px; border:1px solid #e7dfc9; border-radius:9px; background:#fff9ec; color:#765b2b; font-size:11px; }
</style>
