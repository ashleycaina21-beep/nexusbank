
<script setup lang="ts">
import { computed, ref } from 'vue'

const route = useRoute()
const { groups } = useGroups()
const { currentUser } = useAuth()
const { getGroupTransactions, getMembers } = useGroupWorkspace()

const period = ref<'All time' | 'Last 30 days' | 'Last 90 days'>('All time')

const groupId = computed(() => Number(route.params.id))

const group = computed(() =>
  groups.value.find(item => item.id === groupId.value) ?? null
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

const members = computed(() =>
  group.value ? getMembers(group.value.id) : []
)

const completedTransactions = computed(() => {
  if (!group.value) return []

  const cutoff = new Date()

  if (period.value === 'Last 30 days') {
    cutoff.setDate(cutoff.getDate() - 30)
  }

  if (period.value === 'Last 90 days') {
    cutoff.setDate(cutoff.getDate() - 90)
  }

  cutoff.setHours(0, 0, 0, 0)

  return getGroupTransactions(group.value.id)
    .filter(item => item.status === 'Completed')
    .filter(item =>
      period.value === 'All time' ||
      new Date(`${item.date}T00:00:00`) >= cutoff
    )
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
})

const contributions = computed(() =>
  completedTransactions.value
    .filter(item => item.type === 'Contribution')
    .reduce(
      (sum, item) => sum + Math.abs(Number(item.amount) || 0),
      0
    )
)

const withdrawals = computed(() =>
  completedTransactions.value
    .filter(item => item.type === 'Withdrawal')
    .reduce(
      (sum, item) => sum + Math.abs(Number(item.amount) || 0),
      0
    )
)

const balance = computed(() =>
  contributions.value - withdrawals.value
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
  <main v-if="group && hasAccess" class="report-page">

    <!-- SCREEN CONTROLS -->
    <div class="screen-actions no-print">
      <NuxtLink :to="`/groups/${group.id}/transactions`">
        ← Back to Group Transactions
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

    <!-- PRINTABLE REPORT -->
    <article class="report-sheet">

      <header class="report-header">
        <div class="brand-mark">N</div>

        <div>
          <p class="eyebrow">
            NEXUSBANK · GROUP FINANCIAL MANAGEMENT
          </p>

          <h1>Group Wallet Financial Report</h1>

          <p class="muted">
            Contributions, withdrawals, membership, and available balance.
          </p>
        </div>
      </header>

      <!-- GROUP INFORMATION -->
      <section class="identity-grid">
        <div>
          <span>Group wallet</span>
          <strong>{{ group.name }}</strong>
        </div>

        <div>
          <span>Group owner</span>
          <strong>{{ group.owner }}</strong>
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

      <!-- FINANCIAL SUMMARY -->
      <section class="summary-grid">

        <div class="summary-card balance-card">
          <span>Net balance for period</span>
          <strong>{{ money(balance) }}</strong>
        </div>

        <div class="summary-card">
          <span>Total contributions</span>
          <strong class="positive">
            {{ money(contributions) }}
          </strong>
        </div>

        <div class="summary-card">
          <span>Total withdrawals</span>
          <strong class="negative">
            {{ money(withdrawals) }}
          </strong>
        </div>

        <div class="summary-card">
          <span>Completed transactions</span>
          <strong>{{ completedTransactions.length }}</strong>
        </div>

      </section>

      <!-- GROUP MEMBERS -->
      <section class="records-section">

        <div class="section-heading">
          <div>
            <p class="eyebrow">GROUP MEMBERSHIP</p>
            <h2>Approved Members</h2>
          </div>

          <span>{{ members.length }} members</span>
        </div>

        <div class="member-list">

          <div
            v-for="member in members"
            :key="member.id"
          >
            <strong>{{ member.name }}</strong>
            <span>{{ member.role }}</span>
          </div>

          <p v-if="!members.length" class="empty">
            No member records are available.
          </p>

        </div>
      </section>

      <!-- TRANSACTION RECORDS -->
      <section class="records-section">

        <div class="section-heading">
          <div>
            <p class="eyebrow">FINANCIAL ACTIVITY</p>
            <h2>Transaction Records</h2>
          </div>

          <span>
            {{ completedTransactions.length }} records
          </span>
        </div>

        <div class="table-wrap">
          <table>

            <thead>
              <tr>
                <th>Reference</th>
                <th>Date</th>
                <th>Type</th>
                <th>Member</th>
                <th>Description</th>
                <th class="right">Amount</th>
              </tr>
            </thead>

            <tbody>

              <tr
                v-for="item in completedTransactions"
                :key="item.id"
              >
                <td>{{ item.id }}</td>

                <td>{{ fullDate(item.date) }}</td>

                <td>{{ item.type }}</td>

                <td>{{ item.memberName }}</td>

                <td>{{ item.description || '—' }}</td>

                <td
                  class="right"
                  :class="
                    item.type === 'Withdrawal'
                      ? 'negative'
                      : 'positive'
                  "
                >
                  {{ item.type === 'Withdrawal' ? '−' : '+' }}{{ money(item.amount) }}
                </td>
              </tr>

              <tr v-if="!completedTransactions.length">
                <td colspan="6" class="empty">
                  No completed transactions are available
                  for this reporting period.
                </td>
              </tr>

            </tbody>
          </table>
        </div>
      </section>

      <!-- FOOTER -->
      <footer class="report-footer">
        <strong>NexusBank</strong>

        <span>
          Demonstration report generated from current frontend group records.
          It is not an audited financial statement or proof of an actual
          money transfer.
        </span>
      </footer>

    </article>
  </main>

  <!-- ACCESS ERROR -->
  <main v-else class="unavailable">
    <h1>Report unavailable</h1>

    <p>
      The group could not be found, or you do not have permission
      to view this report.
    </p>

    <NuxtLink to="/groups">
      Return to My Groups
    </NuxtLink>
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

.screen-actions a,
.unavailable a {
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

.balance-card {
  background: #193d32;
  border-color: #193d32;
}

.balance-card span,
.balance-card strong {
  color: white !important;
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

.member-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.member-list div {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
  border: 1px solid #e8eee9;
  border-radius: 8px;
  font-size: 11px;
}

.member-list span {
  color: #658071;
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

.empty {
  text-align: center;
  padding: 24px;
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

.unavailable {
  max-width: 650px;
  margin: 30px auto;
  padding: 35px;
  background: white;
  border: 1px solid #e3ebe5;
  border-radius: 14px;
}

.unavailable h1 {
  font-family: Georgia, serif;
}

.unavailable p {
  color: #7b8981;
  font-size: 13px;
}

/* TABLET AND MOBILE */

@media (max-width: 700px) {
  .report-sheet {
    padding: 20px 15px;
  }

  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .member-list {
    grid-template-columns: 1fr;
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

  .report-footer {
    flex-direction: column;
  }

  .report-footer span {
    max-width: none;
    text-align: left;
  }
}

/* PRINT SETTINGS */

@media print {
  @page {
    size: A4 portrait;
    margin: 12mm;
  }

  /* Hide the entire application interface */
  :global(body *) {
    visibility: hidden !important;
  }

  /* Show only the group report */
  .report-page,
  .report-page * {
    visibility: visible !important;
  }

  .no-print {
    display: none !important;
  }

  /* Position report correctly on the printed page */
  .report-page {
    position: absolute !important;
    top: 0 !important;
    left: 0 !important;
    width: 100% !important;
    max-width: none !important;
    margin: 0 !important;
    padding: 0 !important;
    background: #ffffff !important;
    color: #263a33 !important;
  }

  .report-sheet {
    width: 100% !important;
    max-width: none !important;
    margin: 0 !important;
    padding: 0 !important;
    border: none !important;
    border-radius: 0 !important;
    box-shadow: none !important;
    background: #ffffff !important;
  }

  .report-header,
  .identity-grid,
  .summary-grid,
  .records-section,
  .member-list,
  .report-footer {
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .table-wrap {
    overflow: visible !important;
  }

  table {
    width: 100% !important;
    border-collapse: collapse !important;
  }

  thead {
    display: table-header-group;
  }

  tfoot {
    display: table-footer-group;
  }

  tr {
    break-inside: avoid;
    page-break-inside: avoid;
  }

  th,
  td {
    color: #263a33 !important;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .balance-card {
    background: #193d32 !important;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .report-footer {
    margin-top: 20px;
  }
}
</style>
