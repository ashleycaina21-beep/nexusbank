
<script setup lang="ts">
import { computed, ref } from 'vue'

const { currentUser } = useAuth()
const { balance, transactions } = useWallet()

const period = ref<'All time' | 'Last 30 days' | 'Last 90 days'>('All time')

const filteredTransactions = computed(() => {
  const cutoff = new Date()

  if (period.value === 'Last 30 days') {
    cutoff.setDate(cutoff.getDate() - 30)
  }

  if (period.value === 'Last 90 days') {
    cutoff.setDate(cutoff.getDate() - 90)
  }

  cutoff.setHours(0, 0, 0, 0)

  return transactions.value
    .filter(item => item.status === 'Completed')
    .filter(item =>
      period.value === 'All time' ||
      new Date(`${item.date}T00:00:00`) >= cutoff
    )
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date))
})

const reportDeposits = computed(() =>
  filteredTransactions.value
    .filter(item => item.type === 'Deposit')
    .reduce((sum, item) => sum + Math.abs(item.amount), 0)
)

const reportWithdrawals = computed(() =>
  filteredTransactions.value
    .filter(item => item.type === 'Withdrawal')
    .reduce((sum, item) => sum + Math.abs(item.amount), 0)
)

const generatedAt = new Date().toLocaleString('en-PH', {
  dateStyle: 'long',
  timeStyle: 'short'
})

const money = (value: number) =>
  `₱${Math.abs(value).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`

const fullDate = (value: string) =>
  new Date(`${value}T00:00:00`).toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })

function printReport() {
  if (import.meta.client) {
    window.print()
  }
}
</script>

<template>
  <main class="report-page">
    <div class="screen-actions no-print">
      <NuxtLink to="/transactions">
        ← Back to Transactions
      </NuxtLink>

      <div class="action-group">
        <select v-model="period" aria-label="Report period">
          <option>All time</option>
          <option>Last 30 days</option>
          <option>Last 90 days</option>
        </select>

        <button type="button" @click="printReport">
          Print Report
        </button>
      </div>
    </div>

    <article class="report-sheet">
      <header class="report-header">
        <div class="brand-mark">N</div>

        <div>
          <p class="eyebrow">NEXUSBANK · PERSONAL FINANCE</p>
          <h1>Personal Transaction Report</h1>
          <p class="muted">
            A summary of completed personal wallet transactions.
          </p>
        </div>
      </header>

      <section class="identity-grid">
        <div>
          <span>Account holder</span>
          <strong>{{ currentUser?.name || 'Demo User' }}</strong>
        </div>

        <div>
          <span>Email address</span>
          <strong>{{ currentUser?.email || 'Not available' }}</strong>
        </div>

        <div>
          <span>Reporting period</span>
          <strong>{{ period }}</strong>
        </div>

        <div>
          <span>Generated</span>
          <strong>{{ generatedAt }}</strong>
        </div>
      </section>

      <section class="summary-grid">
        <div class="summary-card balance">
          <span>Current wallet balance</span>
          <strong>{{ money(balance) }}</strong>
        </div>

        <div class="summary-card">
          <span>Deposits in period</span>
          <strong class="positive">
            {{ money(reportDeposits) }}
          </strong>
        </div>

        <div class="summary-card">
          <span>Withdrawals in period</span>
          <strong class="negative">
            {{ money(reportWithdrawals) }}
          </strong>
        </div>

        <div class="summary-card">
          <span>Completed transactions</span>
          <strong>{{ filteredTransactions.length }}</strong>
        </div>
      </section>

      <section class="records-section">
        <div class="section-heading">
          <div>
            <p class="eyebrow">ACCOUNT ACTIVITY</p>
            <h2>Transaction Records</h2>
          </div>

          <span>{{ filteredTransactions.length }} records</span>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Reference</th>
                <th>Date</th>
                <th>Transaction</th>
                <th>Description</th>
                <th>Status</th>
                <th class="right">Amount</th>
              </tr>
            </thead>

            <tbody>
              <tr
                v-for="item in filteredTransactions"
                :key="item.id"
              >
                <td>{{ item.id }}</td>
                <td>{{ fullDate(item.date) }}</td>
                <td>{{ item.type }}</td>
                <td>{{ item.description || item.name }}</td>
                <td>
                  <span class="status">{{ item.status }}</span>
                </td>
                <td
                  class="right"
                  :class="item.amount < 0 ? 'negative' : 'positive'"
                >
                  {{ item.amount < 0 ? '−' : '+' }}{{ money(item.amount) }}
                </td>
              </tr>

              <tr v-if="!filteredTransactions.length">
                <td colspan="6" class="empty">
                  No completed transactions are available for this reporting period.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <footer class="report-footer">
        <strong>NexusBank</strong>

        <span>
          Demonstration report generated from the current frontend
          wallet records. It is not a bank statement or proof of
          an actual money transfer.
        </span>
      </footer>
    </article>
  </main>
</template>

<style scoped>
.report-page {
  max-width: 1120px;
  margin: 0 auto;
  color: #263a33;
}

.screen-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 18px;
}

.screen-actions a {
  color: #34765e;
  text-decoration: none;
  font-size: 12px;
  font-weight: 650;
}

.action-group {
  display: flex;
  gap: 9px;
}

.action-group select,
.action-group button {
  border: 1px solid #dce6df;
  border-radius: 8px;
  padding: 10px 13px;
  background: white;
  color: #29483a;
  font-size: 12px;
}

.action-group button {
  background: #19382e;
  color: white;
  border-color: #19382e;
  font-weight: 700;
  cursor: pointer;
}

.report-sheet {
  background: white;
  border: 1px solid #e2eae4;
  border-radius: 16px;
  padding: 34px;
  box-shadow: 0 10px 35px #19382b0b;
}

.report-header {
  display: flex;
  gap: 17px;
  align-items: center;
  padding-bottom: 25px;
  border-bottom: 1px solid #e8eee9;
}

.brand-mark {
  width: 54px;
  height: 54px;
  display: grid;
  place-items: center;
  border-radius: 15px;
  background: #dff3e9;
  color: #1d5a43;
  font-size: 27px;
  font-weight: 800;
  flex-shrink: 0;
}

.eyebrow {
  margin: 0 0 6px;
  color: #54836d;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 1.3px;
}

.report-header h1 {
  margin: 0;
  color: #19382e;
  font-family: Georgia, serif;
  font-size: 27px;
}

.muted {
  margin: 7px 0 0;
  color: #7b8981;
  font-size: 12px;
}

.identity-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
  padding: 22px 0;
}

.identity-grid div {
  display: grid;
  gap: 5px;
}

.identity-grid span,
.summary-card span {
  color: #7e8b83;
  font-size: 10px;
}

.identity-grid strong {
  font-size: 12px;
  overflow-wrap: anywhere;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.summary-card {
  padding: 17px;
  border: 1px solid #e4ebe6;
  border-radius: 11px;
  background: #fbfdfb;
  display: grid;
  gap: 10px;
}

.summary-card strong {
  font-size: 20px;
  color: #203d32;
}

.summary-card.balance {
  background: #193d32;
  border-color: #193d32;
}

.summary-card.balance span,
.summary-card.balance strong {
  color: white;
}

.positive {
  color: #26724a !important;
}

.negative {
  color: #ad5148 !important;
}

.records-section {
  margin-top: 28px;
}

.section-heading {
  display: flex;
  justify-content: space-between;
  align-items: end;
  margin-bottom: 12px;
}

.section-heading h2 {
  margin: 0;
  color: #19382e;
  font-family: Georgia, serif;
  font-size: 20px;
}

.section-heading > span {
  color: #849188;
  font-size: 11px;
}

.table-wrap {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: 11px;
}

th {
  text-align: left;
  color: #7a8980;
  font-size: 9px;
  letter-spacing: .6px;
  background: #f6f9f6;
}

th,
td {
  padding: 12px 10px;
  border-bottom: 1px solid #e9efea;
  vertical-align: top;
}

td {
  color: #45594d;
}

.right {
  text-align: right;
  white-space: nowrap;
}

.status {
  display: inline-block;
  padding: 4px 8px;
  border-radius: 20px;
  background: #e5f5eb;
  color: #26724a;
  font-size: 9px;
  font-weight: 700;
}

.empty {
  text-align: center;
  padding: 28px;
  color: #87938c;
}

.report-footer {
  display: flex;
  justify-content: space-between;
  gap: 20px;
  margin-top: 28px;
  padding-top: 15px;
  border-top: 1px solid #e8eee9;
  color: #8a968e;
  font-size: 9px;
}

.report-footer strong {
  color: #47715d;
  letter-spacing: 1px;
}

.report-footer span {
  max-width: 70%;
  text-align: right;
  line-height: 1.5;
}

@media (max-width: 700px) {
  .report-sheet {
    padding: 20px 15px;
  }

  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .screen-actions {
    align-items: stretch;
    flex-direction: column;
  }

  .action-group {
    flex-wrap: wrap;
  }

  .report-header h1 {
    font-size: 21px;
  }

  .identity-grid {
    gap: 13px;
  }

  .report-footer {
    flex-direction: column;
  }

  .report-footer span {
    max-width: none;
    text-align: left;
  }
}

@media print {
  @page {
    size: A4;
    margin: 12mm;
  }

  /* Hide the application outside the report */
  :global(body *) {
    visibility: hidden !important;
  }

  /* Display only the report */
  .report-page,
  .report-page * {
    visibility: visible !important;
  }

  /* Remove the shared layout from the print flow */
  .report-page {
    position: absolute !important;
    left: 0 !important;
    top: 0 !important;
    width: 100% !important;
    max-width: none !important;
    margin: 0 !important;
    padding: 0 !important;
  }

  .screen-actions {
    display: none !important;
  }

  .report-sheet {
    width: 100% !important;
    margin: 0 !important;
    padding: 0 !important;
    border: 0 !important;
    border-radius: 0 !important;
    box-shadow: none !important;
  }

  .summary-card,
  .identity-grid,
  table {
    break-inside: avoid;
  }

  .records-section {
    break-inside: auto;
  }

  thead {
    display: table-header-group;
  }

  tr {
    break-inside: avoid;
  }

  .table-wrap {
    overflow: visible !important;
  }

  table {
    font-size: 9px;
  }

  .report-header h1 {
    font-size: 22px;
  }
}
</style>
