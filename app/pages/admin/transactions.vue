
<script setup lang="ts">
import { computed, ref } from 'vue'
import AppButton from '~/components/buttons/AppButton.vue'
import SummaryCard from '~/components/dashboard/SummaryCard.vue'
import {
  useAdminTransactions,
  type AdminTransaction
} from '~/composables/Admin/useAdminTransactions'

definePageMeta({ layout: 'admin', middleware: 'admin' })

useHead({
  title: 'Transactions | NexusBank'
})

// Shared mock transaction data
const {
  transactions,
  totalTransactions,
  completedTransactions,
  pendingTransactions,
  failedTransactions,
  totalTransactionAmount
} = useAdminTransactions()

const searchQuery = ref('')
const selectedStatus = ref('All statuses')
const selectedTransaction = ref<AdminTransaction | null>(null)

const statusOptions = [
  'All statuses',
  'Completed',
  'Pending',
  'Failed'
]

const filteredTransactions = computed(() => {
  const query = searchQuery.value.toLowerCase().trim()

  return transactions.value.filter(transaction => {
    const matchesSearch =
      !query ||
      transaction.user.toLowerCase().includes(query) ||
      transaction.email.toLowerCase().includes(query) ||
      transaction.type.toLowerCase().includes(query) ||
      transaction.reference.toLowerCase().includes(query) ||
      transaction.description.toLowerCase().includes(query)

    const matchesStatus =
      selectedStatus.value === 'All statuses' ||
      transaction.status === selectedStatus.value

    return matchesSearch && matchesStatus
  })
})

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 2
  }).format(amount)
}

function viewDetails(transaction: AdminTransaction) {
  selectedTransaction.value = transaction
}

function closeDetails() {
  selectedTransaction.value = null
}
</script>

<template>
  <div class="transactions-page">

    <!-- PAGE HEADING -->
    <section class="page-heading">
      <div>
        <span class="admin-eyebrow">ADMINISTRATION</span>
        <h1>Transactions</h1>
        <p class="page-description">
          Monitor and review transaction records across NexusBank.
        </p>
      </div>
    </section>

    <!-- DEMO NOTICE -->
    <section class="demo-notice">
      <span class="notice-icon">i</span>
      <p>
        <strong>Read-only monitoring.</strong>
        These are frontend demonstration records. No real money is transferred
        or processed through this page.
      </p>
    </section>

    <!-- SUMMARY CARDS -->
    <section class="summary-grid">
      <SummaryCard
        label="Total Transactions"
        :value="totalTransactions.toLocaleString()"
        description="All recorded demo transactions"
        icon="transactions"
        color="blue"
      />

      <SummaryCard
        label="Completed"
        :value="completedTransactions.toLocaleString()"
        description="Successfully recorded transactions"
        icon="success"
        color="green"
      />

      <SummaryCard
        label="Pending"
        :value="pendingTransactions.toLocaleString()"
        description="Transactions awaiting completion"
        icon="issues"
        color="orange"
      />

      <SummaryCard
        label="Failed"
        :value="failedTransactions.toLocaleString()"
        description="Transactions marked as failed"
        icon="issues"
        color="red"
      />
    </section>

    <!-- TOTAL TRANSACTION AMOUNT -->
    <section class="total-amount-panel">
      <div>
        <span class="amount-label">
          Total Recorded Transaction Amount
        </span>
        <p>
          Combined amount from the current mock transaction records
        </p>
      </div>

      <strong>{{ formatCurrency(totalTransactionAmount) }}</strong>
    </section>

    <!-- TRANSACTION TABLE -->
    <section class="transactions-panel">
      <div class="panel-heading">
        <div>
          <h2>Transaction Records</h2>
          <p>Search and review transaction details.</p>
        </div>

        <span class="record-count">
          {{ filteredTransactions.length }} records
        </span>
      </div>

      <!-- SEARCH AND FILTER -->
      <div class="filters">
        <div class="search-field">
          <span class="search-icon">⌕</span>

          <input
            v-model="searchQuery"
            type="search"
            placeholder="Search user, email, type, or reference..."
            aria-label="Search transactions"
          />
        </div>

        <select
          v-model="selectedStatus"
          aria-label="Filter by transaction status"
        >
          <option
            v-for="status in statusOptions"
            :key="status"
            :value="status"
          >
            {{ status }}
          </option>
        </select>
      </div>

      <!-- TABLE -->
      <div class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>REFERENCE</th>
              <th>DATE</th>
              <th>USER</th>
              <th>TRANSACTION TYPE</th>
              <th>AMOUNT</th>
              <th>STATUS</th>
              <th>ACTION</th>
            </tr>
          </thead>

          <tbody>
            <tr
              v-for="transaction in filteredTransactions"
              :key="transaction.id"
            >
              <td class="reference-cell">
                {{ transaction.reference }}
              </td>

              <td>{{ transaction.date }}</td>

              <td>
                <div class="user-cell">
                  <strong>{{ transaction.user }}</strong>
                  <span>{{ transaction.email }}</span>
                </div>
              </td>

              <td>{{ transaction.type }}</td>

              <td class="amount-cell">
                {{ formatCurrency(transaction.amount) }}
              </td>

              <td>
                <span
                  class="status-badge"
                  :class="{
                    'status-success': transaction.status === 'Completed',
                    'status-warning': transaction.status === 'Pending',
                    'status-danger': transaction.status === 'Failed'
                  }"
                >
                  {{ transaction.status }}
                </span>
              </td>

              <td>
                <AppButton
                  variant="secondary"
                  size="small"
                  @click="viewDetails(transaction)"
                >
                  View Details
                </AppButton>
              </td>
            </tr>

            <tr v-if="filteredTransactions.length === 0">
              <td colspan="7" class="empty-cell">
                No transactions match your search or selected filter.
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="table-footer">
        Showing {{ filteredTransactions.length }} of
        {{ totalTransactions }} transactions
      </div>
    </section>

    <!-- TRANSACTION DETAILS MODAL -->
    <div
      v-if="selectedTransaction"
      class="modal-overlay"
      @click.self="closeDetails"
    >
      <div
        class="transaction-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="transaction-modal-title"
      >
        <div class="modal-heading">
          <div>
            <p class="eyebrow">TRANSACTION INFORMATION</p>
            <h2 id="transaction-modal-title">
              Transaction Details
            </h2>
          </div>

          <AppButton
            variant="outline"
            size="small"
            :icon-only="true"
            aria-label="Close modal"
            @click="closeDetails"
          >
            ×
          </AppButton>
        </div>

        <div class="transaction-reference">
          <span>Transaction Reference</span>
          <strong>{{ selectedTransaction.reference }}</strong>
        </div>

        <div class="transaction-amount">
          <span>Transaction Amount</span>

          <strong>
            {{ formatCurrency(selectedTransaction.amount) }}
          </strong>

          <span
            class="status-badge"
            :class="{
              'status-success': selectedTransaction.status === 'Completed',
              'status-warning': selectedTransaction.status === 'Pending',
              'status-danger': selectedTransaction.status === 'Failed'
            }"
          >
            {{ selectedTransaction.status }}
          </span>
        </div>

        <div class="detail-list">
          <div>
            <span>Transaction ID</span>
            <strong>{{ selectedTransaction.id }}</strong>
          </div>

          <div>
            <span>Date</span>
            <strong>{{ selectedTransaction.date }}</strong>
          </div>

          <div>
            <span>User</span>
            <strong>{{ selectedTransaction.user }}</strong>
          </div>

          <div>
            <span>Email</span>
            <strong>{{ selectedTransaction.email }}</strong>
          </div>

          <div>
            <span>Transaction Type</span>
            <strong>{{ selectedTransaction.type }}</strong>
          </div>

          <div>
            <span>Description</span>
            <strong>{{ selectedTransaction.description }}</strong>
          </div>
        </div>

        <div class="read-only-note">
          <span>i</span>
          <p>
            This transaction record is displayed for administrative monitoring.
            Changes to transaction records are not available on this page.
          </p>
        </div>

        <div class="modal-actions">
          <AppButton
            variant="outline"
            @click="closeDetails"
          >
            Close Details
          </AppButton>
        </div>
      </div>
    </div>

  </div>
</template>

<style scoped>
.transactions-page {
  width: 100%;
  color: #263a33;
  font-family: inherit;
}

/* PAGE HEADING */
.page-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 22px;
}

.eyebrow {
  margin: 0 0 7px;
  color: #75847b;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 1.2px;
}

.page-heading h1 {
  margin: 0;
  color: #19352e;
  font-size: 26px;
  font-weight: 800;
  letter-spacing: -0.5px;
}

.page-description {
  margin: 7px 0 0;
  color: #718078;
  font-size: 13px;
  line-height: 1.5;
}

/* DEMO NOTICE */
.demo-notice {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 13px 15px;
  margin-bottom: 18px;
  border: 1px solid #dce8f4;
  border-radius: 9px;
  background: #f1f6fb;
  color: #4d6c8b;
  font-size: 12px;
}

.demo-notice p {
  margin: 0;
  line-height: 1.5;
}

.notice-icon {
  display: grid;
  width: 22px;
  height: 22px;
  flex-shrink: 0;
  place-items: center;
  border-radius: 50%;
  background: #dceafa;
  font-size: 12px;
  font-weight: 800;
}

/* SUMMARY CARDS */
.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 16px;
}

/* TOTAL AMOUNT */
.total-amount-panel {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 18px 20px;
  margin-bottom: 20px;
  border: 1px solid #dce7df;
  border-radius: 11px;
  background: #f7faf7;
}

.amount-label {
  color: #426653;
  font-size: 12px;
  font-weight: 700;
}

.total-amount-panel p {
  margin: 5px 0 0;
  color: #829087;
  font-size: 11px;
}

.total-amount-panel > strong {
  color: #19352e;
  font-size: 30px;
  font-weight: 800;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

/* TRANSACTION PANEL */
.transactions-panel {
  padding: 19px;
  border: 1px solid #e5ebe7;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 3px 12px rgba(25, 53, 46, 0.025);
}

.panel-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 17px;
}

.panel-heading h2 {
  margin: 0;
  color: #19352e;
  font-size: 15px;
  font-weight: 750;
}

.panel-heading p {
  margin: 5px 0 0;
  color: #829087;
  font-size: 12px;
}

.record-count {
  padding: 6px 10px;
  border-radius: 20px;
  background: #edf5f0;
  color: #36765e;
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
}

/* FILTERS */
.filters {
  display: flex;
  gap: 10px;
  margin-bottom: 17px;
}

.search-field {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 9px;
  min-width: 180px;
  min-height: 38px;
  padding: 0 12px;
  border: 1px solid #dfe7e1;
  border-radius: 8px;
  background: #fff;
}

.search-field:focus-within {
  border-color: #719985;
  box-shadow: 0 0 0 3px rgba(49, 110, 78, 0.08);
}

.search-icon {
  color: #829087;
  font-size: 18px;
}

.search-field input {
  width: 100%;
  min-width: 0;
  min-height: 36px;
  border: 0;
  outline: 0;
  color: #34463c;
  background: transparent;
  font-family: inherit;
  font-size: 12px;
}

.search-field input::placeholder {
  color: #a1aaa4;
}

.filters select {
  min-width: 155px;
  min-height: 38px;
  padding: 0 11px;
  border: 1px solid #dfe7e1;
  border-radius: 8px;
  background: #fff;
  color: #536159;
  font-family: inherit;
  font-size: 12px;
  cursor: pointer;
  outline: none;
}

.filters select:focus {
  border-color: #719985;
}

/* TABLE */
.table-wrapper {
  width: 100%;
  overflow-x: auto;
}

table {
  width: 100%;
  min-width: 1050px;
  border-collapse: collapse;
  text-align: left;
  white-space: nowrap;
}

thead {
  background: #f5f7f5;
}

th {
  height: 40px;
  padding: 0 12px;
  border-bottom: 1px solid #edf0ed;
  color: #74847b;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.4px;
  text-transform: uppercase;
}

td {
  height: 60px;
  padding: 10px 12px;
  border-bottom: 1px solid #edf0ed;
  color: #536159;
  font-size: 12px;
}

tbody tr:last-child td {
  border-bottom: 0;
}

tbody tr:hover {
  background: #f8faf8;
}

.reference-cell {
  color: #356b50;
  font-weight: 700;
}

.user-cell strong,
.user-cell span {
  display: block;
}

.user-cell strong {
  color: #2e4037;
  font-size: 12px;
  font-weight: 600;
}

.user-cell span {
  margin-top: 4px;
  color: #8b978f;
  font-size: 11px;
}

.amount-cell {
  color: #19352e;
  font-weight: 700;
}

.status-badge {
  display: inline-flex;
  align-items: center;
  padding: 5px 9px;
  border-radius: 20px;
  font-size: 10px;
  font-weight: 700;
  white-space: nowrap;
}

.status-success {
  background: #e8f5ed;
  color: #267346;
}

.status-warning {
  background: #fff4df;
  color: #a66a12;
}

.status-danger {
  background: #fceeed;
  color: #b42318;
}

.empty-cell {
  height: 100px;
  padding: 20px;
  color: #829087;
  font-size: 13px;
  text-align: center;
}

.table-footer {
  padding-top: 13px;
  border-top: 1px solid #edf0ed;
  color: #829087;
  font-size: 11px;
}

/* MODAL */
.modal-overlay {
  position: fixed;
  z-index: 100;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 18px;
  background: rgba(17, 32, 25, 0.48);
}

.transaction-modal {
  width: 100%;
  max-width: 520px;
  max-height: 90vh;
  overflow-y: auto;
  padding: 23px;
  border: 1px solid #e5ebe7;
  border-radius: 14px;
  background: #fff;
  box-shadow: 0 18px 55px rgba(0, 0, 0, 0.16);
}

.modal-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.modal-heading h2 {
  margin: 0;
  color: #19352e;
  font-size: 18px;
  font-weight: 750;
}

.transaction-reference {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 0;
  margin-top: 10px;
  border-bottom: 1px solid #edf0ed;
  font-size: 12px;
}

.transaction-reference span {
  color: #829087;
}

.transaction-reference strong {
  color: #356b50;
}

.transaction-amount {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 22px 10px;
  border-bottom: 1px solid #edf0ed;
}

.transaction-amount > span:first-child {
  color: #829087;
  font-size: 11px;
}

.transaction-amount > strong {
  color: #19352e;
  font-size: 26px;
  font-weight: 800;
}

.detail-list {
  padding: 12px 0;
}

.detail-list div {
  display: flex;
  justify-content: space-between;
  gap: 15px;
  padding: 11px 0;
  font-size: 12px;
}

.detail-list span {
  flex-shrink: 0;
  color: #829087;
}

.detail-list strong {
  color: #34463c;
  font-weight: 600;
  text-align: right;
  overflow-wrap: anywhere;
}

.read-only-note {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 13px;
  border: 1px solid #dce8f4;
  border-radius: 8px;
  background: #f1f6fb;
  color: #4d6c8b;
}

.read-only-note > span {
  display: grid;
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  place-items: center;
  border-radius: 50%;
  background: #dceafa;
  font-size: 11px;
  font-weight: 800;
}

.read-only-note p {
  margin: 0;
  font-size: 11px;
  line-height: 1.6;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  padding-top: 17px;
}

/* RESPONSIVE */
@media (max-width: 1100px) {
  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 560px) {
  .filters {
    flex-direction: column;
  }

  .filters select {
    width: 100%;
  }

  .transactions-panel {
    padding: 14px;
  }

  .total-amount-panel {
    align-items: flex-start;
    flex-direction: column;
  }

  .total-amount-panel > strong {
    font-size: 24px;
  }

  .transaction-modal {
    padding: 17px;
  }

  .detail-list div {
    align-items: flex-start;
  }

  .modal-actions {
    justify-content: stretch;
  }

  .modal-actions :deep(.app-button) {
    width: 100%;
  }
}

@media (max-width: 420px) {
  .summary-grid {
    grid-template-columns: 1fr;
  }
}
</style>
