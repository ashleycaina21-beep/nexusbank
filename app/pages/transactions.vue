
<script setup lang="ts">
import { useWallet } from '~/composables/useWallet'
import { ref, computed } from 'vue'
import type { Transaction } from '~/stores/wallet'

const { transactions } = useWallet()

const searchQuery = ref('')
const selectedType = ref('All types')
const selectedPeriod = ref('All time')
const selectedTransaction = ref<Transaction | null>(null)

const typeOptions = [
  'All types',
  'Deposit',
  'Withdrawal',
  'Contribution',
  'Group Withdrawal',
  'Group Contribution'
]

const periodOptions = [
  'Last 7 days',
  'Last 30 days',
  'Last 90 days',
  'All time'
]

const filteredTransactions = computed(() => {
  let result = transactions.value

  const query = searchQuery.value.trim().toLowerCase()

  if (query) {
    result = result.filter(transaction =>
      transaction.name.toLowerCase().includes(query) ||
      transaction.id.toLowerCase().includes(query) ||
      transaction.type.toLowerCase().includes(query) ||
      transaction.description.toLowerCase().includes(query) ||
      (transaction.recipient ?? '').toLowerCase().includes(query) ||
      (transaction.ewalletProvider ?? '').toLowerCase().includes(query) ||
      (transaction.recipientName ?? '').toLowerCase().includes(query) ||
      (transaction.recipientMobile ?? '').toLowerCase().includes(query) ||
      (transaction.recipientReference ?? '').toLowerCase().includes(query)
    )
  }

  if (selectedType.value !== 'All types') {
    result = result.filter(transaction =>
      transaction.type === selectedType.value
    )
  }

  if (selectedPeriod.value !== 'All time') {
    const days = Number(selectedPeriod.value.replace(/\D/g, ''))
    const cutoff = new Date()
    cutoff.setDate(cutoff.getDate() - days)
    cutoff.setHours(0, 0, 0, 0)

    result = result.filter(transaction => {
      const transactionDate = new Date(`${transaction.date}T00:00:00`)
      return transactionDate >= cutoff
    })
  }

  return result
})

const totalTransactions = computed(() => transactions.value.length)

function formatCurrency(value: number) {
  const formatted = Math.abs(value).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })

  return value < 0 ? `−₱${formatted}` : `+₱${formatted}`
}

function formatDateLabel(date: string) {
  const transactionDate = new Date(`${date}T00:00:00`)
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)

  if (transactionDate.getTime() === today.getTime()) return 'Today'
  if (transactionDate.getTime() === yesterday.getTime()) return 'Yesterday'

  return transactionDate.toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  })
}

function formatFullDate(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
}

function viewDetails(transaction: Transaction) {
  selectedTransaction.value = transaction
}

function exportRecord() {
  const headers = [
    'Transaction ID',
    'Transaction',
    'Type',
    'Date',
    'Status',
    'Amount',
    'Description',
    'Recipient',
    'E-Wallet provider',
    'Recipient name',
    'Recipient mobile number',
    'Recipient reference'
  ]

  const rows = filteredTransactions.value.map(transaction => [
    transaction.id,
    transaction.name,
    transaction.type,
    transaction.date,
    transaction.status,
    transaction.amount.toFixed(2),
    transaction.description,
    transaction.recipient ?? '',
    transaction.ewalletProvider ?? '',
    transaction.recipientName ?? '',
    transaction.recipientMobile ?? '',
    transaction.recipientReference ?? ''
  ])

  const csvContent = [headers, ...rows]
    .map(row =>
      row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(',')
    )
    .join('\n')

  const blob = new Blob(
    ['\uFEFF' + csvContent],
    { type: 'text/csv;charset=utf-8;' }
  )

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = 'NexusBank-Transactions.csv'

  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
</script>

<template>
  <div class="transactions-page">
    <section class="page-heading">
      <div>
        <h1>Transactions</h1>
        <p>View and manage your personal wallet transaction history.</p>
      </div>
      <NuxtLink to="/transaction-report" class="report-link">Personal Transaction Report</NuxtLink>
    </section>

    <section class="transaction-card">
      <div class="card-heading">
        <div>
          <h2>My Transactions</h2>
          <p>Review your deposits, withdrawals, and contributions.</p>
        </div>

        <button
          type="button"
          class="export-button"
          :disabled="filteredTransactions.length === 0"
          @click="exportRecord"
        >
          <span>↓</span> Export CSV
        </button>
      </div>

      <div class="filters">
        <div class="search-box">
          <span>⌕</span>
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Search transactions..."
          />
        </div>

        <select v-model="selectedType">
          <option v-for="type in typeOptions" :key="type" :value="type">
            {{ type }}
          </option>
        </select>

        <select v-model="selectedPeriod">
          <option v-for="period in periodOptions" :key="period" :value="period">
            {{ period }}
          </option>
        </select>
      </div>

      <div class="table-info">
        Showing {{ filteredTransactions.length }} of {{ totalTransactions }} transactions
      </div>

      <div class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>TRANSACTION</th>
              <th>TYPE</th>
              <th>DATE</th>
              <th>STATUS</th>
              <th class="amount-heading">AMOUNT</th>
              <th>DETAILS</th>
            </tr>
          </thead>

          <tbody>
            <tr
              v-for="transaction in filteredTransactions"
              :key="transaction.id"
            >
              <td>
                <div class="transaction-name">{{ transaction.name }}</div>
                <span class="transaction-id">{{ transaction.id }}</span>
              </td>

              <td>
                <span class="type-label">{{ transaction.type }}</span>
              </td>

              <td>{{ formatDateLabel(transaction.date) }}</td>

              <td>
                <span
                  class="status-badge"
                  :class="transaction.status.toLowerCase()"
                >
                  {{ transaction.status }}
                </span>
              </td>

              <td
                class="amount-cell"
                :class="transaction.amount < 0 ? 'negative' : 'positive'"
              >
                {{ formatCurrency(transaction.amount) }}
              </td>

              <td>
                <button
                  type="button"
                  class="details-button"
                  @click="viewDetails(transaction)"
                >
                  View
                </button>
              </td>
            </tr>

            <tr v-if="filteredTransactions.length === 0">
              <td colspan="6" class="empty-state">
                <div class="empty-icon">⌕</div>
                <strong>No transactions found</strong>
                <p>
                  No records match your current search or filters.
                  Try changing your filters.
                </p>
                <button
                  type="button"
                  class="reset-button"
                  @click="searchQuery = ''; selectedType = 'All types'; selectedPeriod = 'All time'"
                >
                  Clear filters
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- TRANSACTION DETAILS -->
    <div
      v-if="selectedTransaction"
      class="modal-overlay"
      @click.self="selectedTransaction = null"
    >
      <div class="modal-card">
        <button
          type="button"
          class="close-button"
          aria-label="Close details"
          @click="selectedTransaction = null"
        >
          ×
        </button>

        <div class="receipt-icon">✓</div>
        <h2>Transaction Details</h2>
        <p class="modal-subtitle">Transaction receipt information</p>

        <div class="receipt-details">
          <div>
            <span>Transaction ID</span>
            <strong>{{ selectedTransaction.id }}</strong>
          </div>
          <div>
            <span>Transaction</span>
            <strong>{{ selectedTransaction.name }}</strong>
          </div>
          <div>
            <span>Type</span>
            <strong>{{ selectedTransaction.type }}</strong>
          </div>
          <div>
            <span>Date</span>
            <strong>{{ formatFullDate(selectedTransaction.date) }}</strong>
          </div>
          <div>
            <span>Status</span>
            <strong>{{ selectedTransaction.status }}</strong>
          </div>
          <div>
            <span>Amount</span>
            <strong :class="selectedTransaction.amount < 0 ? 'negative' : 'positive'">
              {{ formatCurrency(selectedTransaction.amount) }}
            </strong>
          </div>
          <div>
            <span>Description</span>
            <strong>{{ selectedTransaction.description || 'No description provided' }}</strong>
          </div>
          <div v-if="selectedTransaction.recipient && !selectedTransaction.ewalletProvider">
            <span>Recipient</span>
            <strong>{{ selectedTransaction.recipient }}</strong>
          </div>
          <div v-if="selectedTransaction.ewalletProvider">
            <span>E-Wallet provider</span>
            <strong>{{ selectedTransaction.ewalletProvider }}</strong>
          </div>
          <div v-if="selectedTransaction.recipientName">
            <span>Recipient name</span>
            <strong>{{ selectedTransaction.recipientName }}</strong>
          </div>
          <div v-if="selectedTransaction.recipientMobile">
            <span>Recipient mobile number</span>
            <strong>{{ selectedTransaction.recipientMobile }}</strong>
          </div>
          <div v-if="selectedTransaction.recipientReference">
            <span>Recipient reference</span>
            <strong>{{ selectedTransaction.recipientReference }}</strong>
          </div>
        </div>

        <p class="receipt-notice">
          This is a demonstration receipt generated from sample frontend data.
          It is not proof of an actual money transfer.
        </p>

        <div class="receipt-actions">
          <NuxtLink class="done-button" :to="`/receipts/${encodeURIComponent(selectedTransaction.id)}`">Open Receipt Page</NuxtLink>
          <button type="button" class="done-button secondary" @click="selectedTransaction = null">Close</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.receipt-actions{display:flex;gap:8px;flex-wrap:wrap}.done-button{text-decoration:none;display:inline-flex;align-items:center;justify-content:center}.done-button.secondary{background:#edf2ee;color:#365246}
.transactions-page {
  width: 100%;
  color: #263a33;
}

.page-heading {
  margin-bottom: 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}

.report-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 10px 14px;
  border: 1px solid #dce8e0;
  border-radius: 8px;
  color: #245b43;
  background: #f0f8f3;
  text-decoration: none;
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
}

@media(max-width:560px) {
  .page-heading { align-items: flex-start; flex-direction: column; }
}

.page-heading h1 {
  margin: 0 0 7px;
  color: #203b33;
  font-size: 22px;
  font-weight: 750;
  letter-spacing: -0.7px;
}

.page-heading p {
  margin: 0;
  color: #78877f;
  font-size: 12px;
}

.transaction-card {
  overflow: hidden;
  border: 1px solid #e3eae6;
  border-radius: 13px;
  background: white;
  box-shadow: 0 7px 20px rgba(29, 54, 44, 0.045);
}

.card-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 15px;
  padding: 19px 20px;
}

.card-heading h2 {
  margin: 0 0 5px;
  color: #263a33;
  font-size: 14px;
  font-weight: 700;
}

.card-heading p {
  margin: 0;
  color: #7c8b83;
  font-size: 10px;
}

.export-button,
.details-button,
.reset-button,
.done-button {
  border: 0;
  border-radius: 7px;
  cursor: pointer;
  font-family: inherit;
  font-weight: 650;
}

.export-button {
  min-height: 34px;
  padding: 0 12px;
  border: 1px solid #dce4df;
  background: white;
  color: #30463b;
  font-size: 10px;
}

.export-button span {
  margin-right: 5px;
  font-size: 14px;
}

.export-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.filters {
  display: grid;
  grid-template-columns: minmax(180px, 1fr) 175px 155px;
  gap: 10px;
  padding: 0 20px 15px;
}

.search-box {
  height: 35px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 10px;
  border: 1px solid #dce4df;
  border-radius: 7px;
}

.search-box span {
  color: #87948d;
  font-size: 17px;
}

.search-box input {
  width: 100%;
  border: 0;
  outline: 0;
  color: #30463b;
  font-family: inherit;
  font-size: 10px;
}

.search-box input::placeholder {
  color: #929d97;
}

.filters select {
  min-width: 0;
  height: 35px;
  padding: 0 9px;
  border: 1px solid #dce4df;
  border-radius: 7px;
  outline: 0;
  background: white;
  color: #52645a;
  font-family: inherit;
  font-size: 10px;
}

.table-info {
  padding: 11px 20px;
  border-top: 1px solid #edf1ee;
  color: #87948d;
  font-size: 9px;
}

.table-wrapper {
  width: 100%;
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
}

thead {
  background: #f7f9f7;
}

th {
  padding: 12px 15px;
  color: #849188;
  font-size: 9px;
  font-weight: 750;
  letter-spacing: 0.35px;
  white-space: nowrap;
}

td {
  padding: 14px 15px;
  border-top: 1px solid #edf1ee;
  color: #627168;
  font-size: 10px;
  white-space: nowrap;
}

.transaction-name {
  color: #30463b;
  font-size: 10px;
  font-weight: 700;
}

.transaction-id {
  display: block;
  margin-top: 4px;
  color: #929d97;
  font-size: 9px;
}

.type-label {
  color: #52645a;
  font-size: 10px;
}

.status-badge {
  display: inline-block;
  padding: 5px 8px;
  border-radius: 20px;
  font-size: 9px;
  font-weight: 700;
}

.status-badge.completed {
  background: #e5f4eb;
  color: #28815a;
}

.status-badge.pending {
  background: #fff4dc;
  color: #a97819;
}

.status-badge.failed {
  background: #fbe9e9;
  color: #bd4c4c;
}

.amount-heading,
.amount-cell {
  text-align: right;
}

.amount-cell {
  font-weight: 750;
}

.positive {
  color: #28815a !important;
}

.negative {
  color: #b65b55 !important;
}

.details-button {
  padding: 6px 10px;
  background: #edf5f0;
  color: #32664f;
  font-size: 9px;
}

.details-button:hover {
  background: #dceee3;
}

.empty-state {
  padding: 45px 20px;
  text-align: center;
  white-space: normal;
}

.empty-icon {
  margin-bottom: 9px;
  color: #9aaa9f;
  font-size: 27px;
}

.empty-state strong {
  display: block;
  color: #344a3e;
  font-size: 12px;
}

.empty-state p {
  max-width: 290px;
  margin: 7px auto 13px;
  color: #87948d;
  font-size: 10px;
  line-height: 1.6;
}

.reset-button {
  padding: 8px 12px;
  background: #19352e;
  color: white;
  font-size: 10px;
}

/* RECEIPT MODAL */
.modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 200;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 20px;
  background: rgba(20, 42, 34, 0.48);
}

.modal-card {
  position: relative;
  width: 100%;
  max-width: 410px;
  max-height: 90vh;
  overflow-y: auto;
  padding: 25px;
  border-radius: 14px;
  background: white;
  box-shadow: 0 15px 50px rgba(0, 0, 0, 0.15);
}

.close-button {
  position: absolute;
  top: 12px;
  right: 15px;
  border: 0;
  background: transparent;
  color: #77867d;
  font-size: 24px;
  cursor: pointer;
}

.receipt-icon {
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  margin-bottom: 13px;
  border-radius: 50%;
  background: #e2f4eb;
  color: #28815a;
  font-size: 19px;
  font-weight: 750;
}

.modal-card h2 {
  margin: 0 0 5px;
  color: #203b33;
  font-size: 18px;
}

.modal-subtitle {
  margin: 0 0 17px;
  color: #87948d;
  font-size: 10px;
}

.receipt-details {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px;
  border-radius: 9px;
  background: #f5f8f6;
}

.receipt-details div {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  font-size: 10px;
}

.receipt-details span {
  flex-shrink: 0;
  color: #7b8982;
}

.receipt-details strong {
  max-width: 62%;
  color: #30463b;
  text-align: right;
  overflow-wrap: anywhere;
}

.receipt-notice {
  margin: 13px 0;
  color: #87948d;
  font-size: 9px;
  line-height: 1.6;
}

.done-button {
  width: 100%;
  min-height: 36px;
  background: #19352e;
  color: white;
  font-size: 10px;
}

@media (max-width: 750px) {
  .filters {
    grid-template-columns: 1fr 1fr;
  }

  .search-box {
    grid-column: 1 / -1;
  }
}

@media (max-width: 500px) {
  .page-heading h1 {
    font-size: 20px;
  }

  .card-heading {
    align-items: flex-start;
    flex-direction: column;
    gap: 12px;
  }

  .filters {
    grid-template-columns: 1fr;
  }

  .search-box {
    grid-column: auto;
  }

  th,
  td {
    padding: 12px 10px;
  }
}
</style>