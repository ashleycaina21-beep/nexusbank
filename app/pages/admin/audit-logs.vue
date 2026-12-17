
<script setup lang="ts">
import { computed, ref } from 'vue'
import AppButton from '~/components/buttons/AppButton.vue'
import SummaryCard from '~/components/dashboard/SummaryCard.vue'
import {
  useAdminAuditLogs,
  type AdminAuditLog
} from '~/composables/Admin/useAdminAuditLogs'

definePageMeta({
  layout: 'admin',
  middleware: 'admin'
})

useHead({
  title: 'Audit Logs | NexusBank'
})

// Shared mock audit log data
const {
  logs,
  totalLogs,
  userActivities,
  groupActivities,
  administrativeActions
} = useAdminAuditLogs()

const searchQuery = ref('')
const selectedAction = ref('All actions')
const selectedModule = ref('All modules')
const selectedLog = ref<AdminAuditLog | null>(null)

const actionOptions = [
  'All actions',
  'User Activity',
  'Group Activity',
  'Transaction Activity',
  'Administrative Action',
  'Issue Activity'
]

const moduleOptions = [
  'All modules',
  'User Management',
  'Group Monitoring',
  'Transactions',
  'Issue Management',
  'Audit Logs'
]

const filteredLogs = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()

  return logs.value.filter(log => {
    const matchesSearch =
      !query ||
      log.id.toLowerCase().includes(query) ||
      log.action.toLowerCase().includes(query) ||
      log.administrator.toLowerCase().includes(query) ||
      log.relatedUser.toLowerCase().includes(query) ||
      log.relatedRecord.toLowerCase().includes(query) ||
      log.description.toLowerCase().includes(query)

    const matchesAction =
      selectedAction.value === 'All actions' ||
      log.actionType === selectedAction.value

    const matchesModule =
      selectedModule.value === 'All modules' ||
      log.module === selectedModule.value

    return matchesSearch && matchesAction && matchesModule
  })
})

function viewDetails(log: AdminAuditLog) {
  selectedLog.value = log
}

function closeDetails() {
  selectedLog.value = null
}

function exportLogs() {
  const headers = [
    'Log ID',
    'Timestamp',
    'Administrator',
    'Action',
    'Action Type',
    'Module',
    'Related User',
    'Related Record',
    'Description'
  ]

  const escapeCsv = (value: string) =>
    `"${String(value).replace(/"/g, '""')}"`

  const rows = filteredLogs.value.map(log => [
    log.id,
    log.timestamp,
    log.administrator,
    log.action,
    log.actionType,
    log.module,
    log.relatedUser,
    log.relatedRecord,
    log.description
  ])

  const csv = [
    headers.map(escapeCsv).join(','),
    ...rows.map(row => row.map(escapeCsv).join(','))
  ].join('\n')

  const blob = new Blob([csv], {
    type: 'text/csv;charset=utf-8;'
  })

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = 'nexusbank-audit-logs.csv'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)

  URL.revokeObjectURL(url)
}

function actionClass(actionType: string) {
  return actionType.toLowerCase().replaceAll(' ', '-')
}
</script>

<template>
  <div class="audit-page">

    <!-- PAGE HEADING -->
    <section class="page-heading">
      <div>
        <h1>Audit Logs</h1>
        <p>
          Trace important activities and administrative actions across NexusBank.
        </p>
      </div>

      <AppButton
        variant="outline"
        size="small"
        @click="exportLogs"
      >
        <span class="button-icon">⇩</span>
        Export Logs
      </AppButton>
    </section>

    <!-- SUMMARY CARDS -->
    <section class="summary-grid">
      <SummaryCard
        label="Total Logs"
        :value="totalLogs"
        description="Recorded activities"
        icon="transactions"
        color="green"
      />

      <SummaryCard
        label="User Activities"
        :value="userActivities"
        description="User-related records"
        icon="users"
        color="blue"
      />

      <SummaryCard
        label="Group Activities"
        :value="groupActivities"
        description="Group-related records"
        icon="groups"
        color="purple"
      />

      <SummaryCard
        label="Admin Actions"
        :value="administrativeActions"
        description="Administrative records"
        icon="issues"
        color="orange"
      />
    </section>

    <!-- FILTERS -->
    <section class="filter-toolbar">
      <div class="search-box">
        <span class="search-icon">⌕</span>

        <input
          v-model="searchQuery"
          type="search"
          placeholder="Search actions, users, or records..."
          aria-label="Search audit logs"
        />
      </div>

      <select
        v-model="selectedAction"
        aria-label="Filter by action type"
      >
        <option
          v-for="option in actionOptions"
          :key="option"
          :value="option"
        >
          {{ option }}
        </option>
      </select>

      <select
        v-model="selectedModule"
        aria-label="Filter by module"
      >
        <option
          v-for="option in moduleOptions"
          :key="option"
          :value="option"
        >
          {{ option }}
        </option>
      </select>
    </section>

    <!-- AUDIT TABLE -->
    <section class="table-card">
      <div class="table-heading">
        <div>
          <h2>Activity Records</h2>
          <p>Review recorded system activities.</p>
        </div>

        <span class="record-count">
          {{ filteredLogs.length }} records
        </span>
      </div>

      <div class="table-scroll">
        <table>
          <thead>
            <tr>
              <th>TIMESTAMP</th>
              <th>ADMINISTRATOR</th>
              <th>ACTION</th>
              <th>RELATED USER</th>
              <th>RELATED RECORD</th>
              <th>MODULE</th>
              <th>DETAILS</th>
            </tr>
          </thead>

          <tbody>
            <tr
              v-for="log in filteredLogs"
              :key="log.id"
            >
              <td class="timestamp-cell">
                {{ log.timestamp }}
              </td>

              <td>
                <div class="admin-cell">
                  <span class="admin-avatar">AD</span>
                  <strong>{{ log.administrator }}</strong>
                </div>
              </td>

              <td>
                <div class="action-cell">
                  <strong>{{ log.action }}</strong>

                  <span
                    class="action-badge"
                    :class="actionClass(log.actionType)"
                  >
                    {{ log.actionType }}
                  </span>
                </div>
              </td>

              <td>{{ log.relatedUser || '—' }}</td>

              <td class="record-cell">
                {{ log.relatedRecord || '—' }}
              </td>

              <td>{{ log.module }}</td>

              <td>
                <AppButton
                  variant="secondary"
                  size="small"
                  @click="viewDetails(log)"
                >
                  View
                </AppButton>
              </td>
            </tr>

            <tr v-if="filteredLogs.length === 0">
              <td colspan="7" class="empty-state">
                No audit records match your search or filters.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <Teleport to="body">
      <div
        v-if="selectedLog"
        class="modal-overlay"
        @click.self="closeDetails"
      >
        <section
          class="details-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="audit-log-detail-title"
        >
          <div class="details-top">
            <div>
              <span class="details-label">
                AUDIT RECORD DETAILS
              </span>

              <h2 id="audit-log-detail-title">{{ selectedLog.action }}</h2>
              <p>{{ selectedLog.id }}</p>
            </div>
          </div>

          <div class="details-grid">
            <div class="detail-item">
              <span>Timestamp</span>
              <strong>{{ selectedLog.timestamp }}</strong>
            </div>

            <div class="detail-item">
              <span>Administrator</span>
              <strong>{{ selectedLog.administrator }}</strong>
            </div>

            <div class="detail-item">
              <span>Action type</span>
              <strong>{{ selectedLog.actionType }}</strong>
            </div>

            <div class="detail-item">
              <span>Module</span>
              <strong>{{ selectedLog.module }}</strong>
            </div>

            <div class="detail-item">
              <span>Related user</span>
              <strong>
                {{ selectedLog.relatedUser || 'Not specified' }}
              </strong>
            </div>

            <div class="detail-item">
              <span>Related record</span>
              <strong>
                {{ selectedLog.relatedRecord || 'Not specified' }}
              </strong>
            </div>
          </div>

          <div class="description-box">
            <span>Description</span>
            <p>{{ selectedLog.description }}</p>
          </div>

          <div class="immutable-detail">
            <span>▣</span>
            This audit record is read-only and cannot be edited or deleted.
          </div>

          <div class="modal-actions">
            <AppButton variant="outline" @click="closeDetails">
              Close
            </AppButton>
          </div>
        </section>
      </div>
    </Teleport>

    <!-- IMMUTABLE NOTICE -->
    <section class="immutable-notice">
      <div class="notice-icon">▣</div>

      <div>
        <strong>Immutable activity records</strong>

        <p>
          Audit records are maintained as a read-only history of administrative
          activities. New activities are added to the shared mock record.
          Existing records cannot be edited or deleted from this page.
        </p>
      </div>
    </section>

  </div>
</template>

<style scoped>
.audit-page {
  width: 100%;
  color: #263a33;
  font-family: inherit;
}

/* PAGE HEADING */
.page-heading {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 15px;
  margin-bottom: 22px;
}

.page-heading h1 {
  margin: 0 0 7px;
  color: #19352e;
  font-size: 26px;
  font-weight: 800;
  letter-spacing: -0.5px;
}

.page-heading p {
  margin: 0;
  color: #718078;
  font-size: 13px;
  line-height: 1.5;
}

.button-icon {
  font-size: 15px;
}

/* SUMMARY CARDS */
.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 20px;
}

/* FILTERS */
.filter-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 14px;
}

.search-box {
  width: min(350px, 100%);
  min-height: 38px;
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 0 12px;
  border: 1px solid #dfe7e1;
  border-radius: 8px;
  background: #fff;
}

.search-box:focus-within {
  border-color: #719985;
  box-shadow: 0 0 0 3px rgba(49, 110, 78, 0.08);
}

.search-icon {
  color: #829087;
  font-size: 18px;
}

.search-box input {
  width: 100%;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: #263a33;
  font-family: inherit;
  font-size: 12px;
}

.search-box input::placeholder {
  color: #a0aaa3;
}

.filter-toolbar select {
  min-width: 155px;
  min-height: 38px;
  padding: 0 11px;
  border: 1px solid #dfe7e1;
  border-radius: 8px;
  background: #fff;
  color: #34483e;
  font-family: inherit;
  font-size: 12px;
  cursor: pointer;
  outline: none;
}

.filter-toolbar select:focus {
  border-color: #719985;
}

/* TABLE */
.table-card {
  overflow: hidden;
  margin-bottom: 16px;
  border: 1px solid #e4eae6;
  border-radius: 11px;
  background: #fff;
  box-shadow: 0 3px 12px rgba(25, 53, 46, 0.025);
}

.table-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 17px 18px;
  border-bottom: 1px solid #edf0ed;
}

.table-heading h2 {
  margin: 0 0 5px;
  color: #263a33;
  font-size: 15px;
  font-weight: 700;
}

.table-heading p {
  margin: 0;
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

.table-scroll {
  overflow-x: auto;
}

table {
  width: 100%;
  min-width: 1050px;
  border-collapse: collapse;
  text-align: left;
}

thead {
  background: #f5f7f5;
}

th {
  height: 40px;
  padding: 0 13px;
  color: #74847b;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.4px;
  white-space: nowrap;
}

td {
  height: 59px;
  padding: 10px 13px;
  border-top: 1px solid #edf0ed;
  color: #34483e;
  font-size: 12px;
  white-space: nowrap;
}

tbody tr:hover {
  background: #f8faf8;
}

.timestamp-cell {
  color: #53675c;
}

.admin-cell {
  display: flex;
  align-items: center;
  gap: 9px;
}

.admin-cell strong {
  font-size: 12px;
  font-weight: 600;
}

.admin-avatar {
  width: 29px;
  height: 29px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  border-radius: 50%;
  background: #dff2e8;
  color: #286b53;
  font-size: 10px;
  font-weight: 800;
}

.action-cell {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 5px;
}

.action-cell strong {
  color: #263a33;
  font-size: 12px;
  font-weight: 600;
}

.action-badge {
  padding: 4px 8px;
  border-radius: 20px;
  font-size: 10px;
  font-weight: 650;
}

.user-activity {
  background: #eaf0fa;
  color: #5373a8;
}

.group-activity {
  background: #f0eafa;
  color: #8560a8;
}

.transaction-activity {
  background: #e7f4ed;
  color: #287d67;
}

.administrative-action {
  background: #fff2dc;
  color: #ad7829;
}

.issue-activity {
  background: #fdebea;
  color: #bc5148;
}

.record-cell {
  color: #537968;
  font-weight: 600;
}

.empty-state {
  height: 100px;
  color: #829087;
  font-size: 13px;
  text-align: center;
}

/* DETAILS */
.modal-overlay {
  position: fixed;
  z-index: 200;
  inset: var(--admin-modal-header-height, 76px) 0 0;
  display: grid;
  place-items: center;
  padding: 12px;
  background: rgba(17, 32, 25, 0.52);
}

.details-modal {
  width: min(720px, 100%);
  max-height: calc(100dvh - var(--admin-modal-header-height, 76px) - 24px);
  overflow-y: auto;
  padding: 24px;
  border: 1px solid #dce9e0;
  border-radius: 14px;
  background: #fff;
  box-shadow: 0 18px 55px rgba(0, 0, 0, 0.16);
}

.details-top {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding-bottom: 16px;
  border-bottom: 1px solid #edf0ed;
}

.details-label {
  color: #398873;
  font-size: 10px;
  font-weight: 750;
  letter-spacing: 0.8px;
}

.details-top h2 {
  margin: 7px 0 5px;
  color: #263a33;
  font-size: 17px;
  font-weight: 700;
}

.details-top p {
  margin: 0;
  color: #829087;
  font-size: 12px;
}

.details-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
  padding: 18px 0;
}

.detail-item {
  display: flex;
  flex-direction: column;
  gap: 7px;
  min-width: 0;
}

.detail-item span,
.description-box > span {
  color: #829087;
  font-size: 11px;
  font-weight: 500;
}

.detail-item strong {
  color: #34483e;
  font-size: 12px;
  font-weight: 600;
  overflow-wrap: anywhere;
}

.description-box {
  padding: 14px;
  border-radius: 8px;
  background: #f6f9f7;
}

.description-box p {
  margin: 7px 0 0;
  color: #53675c;
  font-size: 12px;
  line-height: 1.6;
}

.immutable-detail {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 14px;
  color: #7b683b;
  font-size: 11px;
}

/* IMMUTABLE NOTICE */
.immutable-notice {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 16px;
  border: 1px solid #f1dca5;
  border-radius: 9px;
  background: #fff7e5;
  color: #95651d;
}

.notice-icon {
  font-size: 17px;
}

.immutable-notice strong {
  font-size: 12px;
  font-weight: 700;
}

.immutable-notice p {
  margin: 6px 0 0;
  color: #8c6b38;
  font-size: 12px;
  line-height: 1.6;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  padding-top: 16px;
  margin-top: 20px;
  border-top: 1px solid #edf0ed;
}

/* RESPONSIVE */
@media (max-width: 1000px) {
  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 650px) {
  .page-heading {
    flex-direction: column;
  }

  .filter-toolbar {
    display: grid;
    grid-template-columns: 1fr 1fr;
  }

  .search-box {
    width: 100%;
    grid-column: 1 / -1;
  }

  .filter-toolbar select {
    width: 100%;
    min-width: 0;
  }

  .details-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 420px) {
  .summary-grid {
    grid-template-columns: 1fr;
  }

  .details-grid {
    grid-template-columns: 1fr;
  }
}
</style>
