<script setup lang="ts">
import { computed, ref } from 'vue'
import AppButton from '~/components/buttons/AppButton.vue'
import SummaryCard from '~/components/dashboard/SummaryCard.vue'
import { useAdminUsers, type AdminUser } from '~/composables/Admin/useAdminUsers'
import { useAdminGroups } from '~/composables/Admin/useAdminGroups'
import { useAdminTransactions } from '~/composables/Admin/useAdminTransactions'
import { useAdminIssues } from '~/composables/Admin/useAdminIssues'

definePageMeta({ layout: 'admin', middleware: 'admin' })

useHead({
  title: 'Admin Dashboard | NexusBank'
})

const {
  users,
  totalUsers,
  activeUsers,
  suspendedUsers,
  suspendUser,
  reactivateUser
} = useAdminUsers()

const {
  activeGroups,
  closedGroups
} = useAdminGroups()

const {
  transactions,
  totalTransactions,
  completedTransactions,
  pendingTransactions,
  failedTransactions
} = useAdminTransactions()

const {
  issues,
  totalIssues,
  openIssues,
  issuesInReview,
  resolvedIssues
} = useAdminIssues()

const selectedUser = ref<AdminUser | null>(null)
const feedbackMessage = ref('')
const feedbackType = ref<'success' | 'error'>('success')

const recentUsers = computed(() => [...users.value].slice(0, 5))
const recentIssues = computed(() => [...issues.value].slice(0, 4))
const recentTransactions = computed(() => [...transactions.value].slice(0, 5))

const overviewCards = computed(() => [
  {
    label: 'Total Users',
    value: totalUsers.value.toLocaleString(),
    description: `${activeUsers.value} active accounts`,
    icon: 'U',
    color: 'blue' as const
  },
  {
    label: 'Active Groups',
    value: activeGroups.value.toLocaleString(),
    description: 'Registered group wallets',
    icon: 'G',
    color: 'purple' as const
  },
  {
    label: 'Transactions',
    value: totalTransactions.value.toLocaleString(),
    description: `${completedTransactions.value} completed`,
    icon: 'T',
    color: 'green' as const
  },
  {
    label: 'Closed Groups',
    value: closedGroups.value.toLocaleString(),
    description: 'Group wallets marked as closed by the demo',
    icon: 'G',
    color: 'orange' as const
  }
])

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 2
  }).format(amount)
}

function viewUser(user: AdminUser) {
  selectedUser.value = user
}

function closeUserModal() {
  selectedUser.value = null
}

function toggleUserStatus(user: AdminUser) {
  const wasActive = user.status === 'Active'

  const confirmed = window.confirm(
    wasActive
      ? `Are you sure you want to suspend ${user.name}?`
      : `Are you sure you want to reactivate ${user.name}?`
  )

  if (!confirmed) return

  const success = wasActive
    ? suspendUser(user.id)
    : reactivateUser(user.id)

  if (success) {
    feedbackMessage.value = `${user.name}'s account has been ${
      wasActive ? 'suspended' : 'reactivated'
    }.`
    feedbackType.value = 'success'

    selectedUser.value = { ...user }
  } else {
    feedbackMessage.value = 'The account status could not be updated.'
    feedbackType.value = 'error'
  }
}

function clearFeedback() {
  feedbackMessage.value = ''
}
</script>

<template>
  <div class="admin-dashboard">
    <div class="page-heading">
      <div>
        <p class="eyebrow">ADMINISTRATION</p>
        <h1>Dashboard</h1>
        <p class="page-description">
          Overview of NexusBank accounts, groups, transactions, and reported issues.
        </p>
      </div>

      <span class="admin-label">System Administrator</span>
    </div>

    <div
      v-if="feedbackMessage"
      class="feedback-message"
      :class="`feedback-${feedbackType}`"
    >
      <span>{{ feedbackMessage }}</span>

      <AppButton
        variant="outline"
        size="small"
        :icon-only="true"
        aria-label="Dismiss message"
        @click="clearFeedback"
      >
        ×
      </AppButton>
    </div>

    <div class="demo-notice">
      <span class="notice-icon">i</span>
      <p>
        <strong>Demo administration view.</strong>
        Information and account actions shown here use frontend mock data only.
      </p>
    </div>

    <section class="summary-grid">
      <SummaryCard
        v-for="card in overviewCards"
        :key="card.label"
        :label="card.label"
        :value="card.value"
        :description="card.description"
        :icon="card.icon"
        :color="card.color"
      />
    </section>

    <section class="secondary-summary">
      <div class="mini-summary">
        <span class="mini-label">Suspended Users</span>
        <strong>{{ suspendedUsers }}</strong>
      </div>

      <div class="mini-summary">
        <span class="mini-label">Closed Groups</span>
        <strong>{{ closedGroups }}</strong>
      </div>

      <div class="mini-summary">
        <span class="mini-label">Pending Transactions</span>
        <strong>{{ pendingTransactions }}</strong>
      </div>

      <div class="mini-summary">
        <span class="mini-label">Failed Transactions</span>
        <strong>{{ failedTransactions }}</strong>
      </div>

      <div class="mini-summary">
        <span class="mini-label">Resolved Issues</span>
        <strong>{{ resolvedIssues }}</strong>
      </div>

      <div class="mini-summary">
        <span class="mini-label">Total Issues</span>
        <strong>{{ totalIssues }}</strong>
      </div>
    </section>

    <div class="dashboard-columns">
      <section class="content-panel">
        <div class="panel-heading">
          <div>
            <h2>Recent Users</h2>
            <p>Latest accounts in the mock user records</p>
          </div>

          <NuxtLink to="/admin/users" class="panel-link">
            View all users →
          </NuxtLink>
        </div>

        <div v-if="recentUsers.length" class="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>User</th>
                <th>Status</th>
                <th>Joined</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="user in recentUsers" :key="user.id">
                <td>
                  <div class="user-cell">
                    <div class="avatar">{{ user.initials }}</div>

                    <div>
                      <strong>{{ user.name }}</strong>
                      <span>{{ user.email }}</span>
                    </div>
                  </div>
                </td>

                <td>
                  <span
                    class="status-badge"
                    :class="user.status === 'Active' ? 'status-success' : 'status-danger'"
                  >
                    {{ user.status }}
                  </span>
                </td>

                <td>{{ user.dateJoined }}</td>

                <td>
                  <AppButton
                    variant="secondary"
                    size="small"
                    @click="viewUser(user)"
                  >
                    View
                  </AppButton>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <p v-else class="empty-state">No user records available.</p>
      </section>

      <section class="content-panel">
        <div class="panel-heading">
          <div>
            <h2>Recent Issues</h2>
            <p>Latest reported concerns</p>
          </div>

          <NuxtLink to="/admin/issues" class="panel-link">
            Manage issues →
          </NuxtLink>
        </div>

        <div v-if="recentIssues.length" class="issue-list">
          <div
            v-for="issue in recentIssues"
            :key="issue.id"
            class="issue-item"
          >
            <div class="issue-main">
              <strong>{{ issue.title }}</strong>
              <span>{{ issue.id }} · {{ issue.reportedBy }}</span>
            </div>

            <div class="issue-tags">
              <span
                class="status-badge"
                :class="{
                  'status-danger': issue.priority === 'High',
                  'status-warning': issue.priority === 'Medium',
                  'status-info': issue.priority === 'Low'
                }"
              >
                {{ issue.priority }}
              </span>

              <span
                class="status-badge"
                :class="{
                  'status-danger': issue.status === 'Open',
                  'status-warning': issue.status === 'In Review',
                  'status-success': issue.status === 'Resolved'
                }"
              >
                {{ issue.status }}
              </span>
            </div>
          </div>
        </div>

        <p v-else class="empty-state">No issue records available.</p>
      </section>
    </div>

    <section class="content-panel transactions-panel">
      <div class="panel-heading">
        <div>
          <h2>Recent Transactions</h2>
          <p>Latest transaction records across the mock system</p>
        </div>

        <NuxtLink to="/admin/transactions" class="panel-link">
          View transactions →
        </NuxtLink>
      </div>

      <div v-if="recentTransactions.length" class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Reference</th>
              <th>User</th>
              <th>Type</th>
              <th>Amount</th>
              <th>Status</th>
            </tr>
          </thead>

          <tbody>
            <tr
              v-for="transaction in recentTransactions"
              :key="transaction.id"
            >
              <td>{{ transaction.reference }}</td>
              <td>{{ transaction.user }}</td>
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
            </tr>
          </tbody>
        </table>
      </div>

      <p v-else class="empty-state">No transaction records available.</p>
    </section>

    <div
      v-if="selectedUser"
      class="modal-overlay"
      @click.self="closeUserModal"
    >
      <div class="user-modal">
        <div class="modal-heading">
          <div>
            <p class="eyebrow">USER INFORMATION</p>
            <h2>Account Details</h2>
          </div>

          <AppButton
            variant="outline"
            size="small"
            :icon-only="true"
            aria-label="Close"
            @click="closeUserModal"
          >
            ×
          </AppButton>
        </div>

        <div class="modal-user">
          <div class="avatar avatar-large">
            {{ selectedUser.initials }}
          </div>

          <div>
            <h3>{{ selectedUser.name }}</h3>
            <p>{{ selectedUser.email }}</p>
          </div>
        </div>

        <div class="detail-list">
          <div>
            <span>Account ID</span>
            <strong>#USR-{{ selectedUser.id }}</strong>
          </div>

          <div>
            <span>Account Role</span>
            <strong>{{ selectedUser.role }}</strong>
          </div>

          <div>
            <span>Date Joined</span>
            <strong>{{ selectedUser.dateJoined }}</strong>
          </div>

          <div>
            <span>Account Status</span>
            <strong>{{ selectedUser.status }}</strong>
          </div>
        </div>

        <div class="modal-actions">
          <AppButton variant="outline" @click="closeUserModal">
            Close
          </AppButton>

          <AppButton
            :variant="selectedUser.status === 'Active' ? 'danger' : 'success'"
            @click="toggleUserStatus(selectedUser)"
          >
            {{ selectedUser.status === 'Active' ? 'Suspend Account' : 'Reactivate Account' }}
          </AppButton>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.admin-dashboard {
  width: 100%;
  color: #26352f;
  font-family: inherit;
}

.page-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 24px;
}

.eyebrow {
  margin: 0 0 7px;
  color: #75847b;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 1.3px;
}

.page-heading h1 {
  margin: 0;
  color: #19352e;
  font-size: 26px;
  font-weight: 800;
}

.page-description {
  margin: 7px 0 0;
  color: #87928c;
  font-size: 12px;
}

.admin-label {
  padding: 8px 12px;
  border: 1px solid #dce7df;
  border-radius: 8px;
  background: #f5f8f5;
  color: #426653;
  font-size: 11px;
  font-weight: 700;
}

.demo-notice,
.feedback-message {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  margin-bottom: 18px;
  border-radius: 9px;
  font-size: 11px;
}

.demo-notice {
  border: 1px solid #dce8f4;
  background: #f1f6fb;
  color: #4d6c8b;
}

.demo-notice p {
  margin: 0;
}

.notice-icon {
  display: grid;
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  place-items: center;
  border-radius: 50%;
  background: #dceafa;
  font-weight: 800;
}

.feedback-message {
  justify-content: space-between;
}

.feedback-success {
  background: #eaf6ee;
  color: #267346;
}

.feedback-error {
  background: #fceeed;
  color: #b42318;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 14px;
}

.secondary-summary {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 22px;
}

.mini-summary {
  padding: 13px;
  border: 1px solid #e5ebe7;
  border-radius: 9px;
  background: #fff;
}

.mini-label {
  display: block;
  color: #829087;
  font-size: 10px;
}

.mini-summary strong {
  display: block;
  margin-top: 7px;
  color: #19352e;
  font-size: 18px;
}

.dashboard-columns {
  display: grid;
  grid-template-columns: 1.2fr 0.8fr;
  gap: 16px;
  margin-bottom: 16px;
}

.content-panel {
  min-width: 0;
  padding: 18px;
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
  font-size: 14px;
  font-weight: 800;
}

.panel-heading p {
  margin: 5px 0 0;
  color: #98a39c;
  font-size: 10px;
}

.panel-link {
  flex-shrink: 0;
  color: #356b50;
  font-size: 10px;
  font-weight: 700;
  text-decoration: none;
}

.panel-link:hover {
  text-decoration: underline;
}

.table-wrapper {
  width: 100%;
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  white-space: nowrap;
}

th {
  padding: 10px 9px;
  border-bottom: 1px solid #edf0ed;
  color: #8b968f;
  font-size: 9px;
  font-weight: 700;
  text-transform: uppercase;
}

td {
  padding: 12px 9px;
  border-bottom: 1px solid #f0f2f0;
  color: #536159;
  font-size: 10px;
}

tbody tr:last-child td {
  border-bottom: 0;
}

.user-cell {
  display: flex;
  align-items: center;
  gap: 9px;
}

.user-cell strong,
.user-cell span {
  display: block;
}

.user-cell strong {
  color: #2e4037;
  font-size: 10px;
}

.user-cell span {
  margin-top: 3px;
  color: #9aa49e;
  font-size: 9px;
}

.avatar {
  display: grid;
  width: 30px;
  height: 30px;
  flex-shrink: 0;
  place-items: center;
  border-radius: 50%;
  background: #eaf2ed;
  color: #356b50;
  font-size: 10px;
  font-weight: 800;
}

.avatar-large {
  width: 46px;
  height: 46px;
  font-size: 14px;
}

.status-badge {
  display: inline-flex;
  align-items: center;
  padding: 5px 8px;
  border-radius: 20px;
  font-size: 9px;
  font-weight: 700;
}

.status-success {
  background: #e8f5ed;
  color: #267346;
}

.status-danger {
  background: #fceeed;
  color: #b42318;
}

.status-warning {
  background: #fff4df;
  color: #a66a12;
}

.status-info {
  background: #eaf2fb;
  color: #4777ad;
}

.issue-list {
  display: flex;
  flex-direction: column;
}

.issue-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 13px 0;
  border-bottom: 1px solid #f0f2f0;
}

.issue-item:first-child {
  padding-top: 0;
}

.issue-item:last-child {
  padding-bottom: 0;
  border-bottom: 0;
}

.issue-main strong,
.issue-main span {
  display: block;
}

.issue-main strong {
  color: #34463c;
  font-size: 11px;
}

.issue-main span {
  margin-top: 5px;
  color: #9aa49e;
  font-size: 9px;
}

.issue-tags {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 5px;
}

.amount-cell {
  color: #19352e;
  font-weight: 700;
}

.empty-state {
  padding: 20px 0;
  color: #9aa49e;
  font-size: 11px;
  text-align: center;
}

.transactions-panel {
  margin-bottom: 20px;
}

.modal-overlay {
  position: fixed;
  z-index: 100;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 18px;
  background: rgba(17, 32, 25, 0.48);
}

.user-modal {
  width: 100%;
  max-width: 460px;
  padding: 23px;
  border-radius: 14px;
  background: #fff;
  box-shadow: 0 18px 55px rgba(0, 0, 0, 0.16);
}

.modal-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}

.modal-heading h2 {
  margin: 0;
  color: #19352e;
  font-size: 18px;
}

.modal-user {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 20px 0;
  border-bottom: 1px solid #edf0ed;
}

.modal-user h3 {
  margin: 0;
  color: #263a30;
  font-size: 14px;
}

.modal-user p {
  margin: 5px 0 0;
  color: #8d9991;
  font-size: 10px;
}

.detail-list {
  padding: 12px 0;
}

.detail-list div {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 9px 0;
  font-size: 11px;
}

.detail-list span {
  color: #849087;
}

.detail-list strong {
  color: #34463c;
  text-align: right;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 9px;
  padding-top: 14px;
  border-top: 1px solid #edf0ed;
}

@media (max-width: 1100px) {
  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .secondary-summary {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 800px) {
  .dashboard-columns {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 560px) {
  .page-heading {
    flex-direction: column;
  }

  .summary-grid {
    gap: 9px;
  }

  .secondary-summary {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .content-panel {
    padding: 13px;
  }

  .panel-heading {
    align-items: flex-start;
  }

  .modal-actions {
    flex-direction: column-reverse;
  }

  .modal-actions :deep(.app-button) {
    width: 100%;
  }
}
</style>