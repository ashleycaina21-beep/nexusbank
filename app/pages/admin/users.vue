<script setup lang="ts">
import { computed, ref } from 'vue'
import AppButton from '~/components/buttons/AppButton.vue'
import SummaryCard from '~/components/dashboard/SummaryCard.vue'
import { useToast } from '~/composables/useToast'
import {
  useAdminUsers,
  type AdminUser
} from '~/composables/Admin/useAdminUsers'

definePageMeta({ layout: 'admin', middleware: 'admin' })

useHead({
  title: 'User Management | NexusBank'
})

const {
  users,
  totalUsers,
  activeUsers,
  suspendedUsers,
  suspendUser,
  reactivateUser
} = useAdminUsers()

const searchQuery = ref('')
const selectedStatus = ref('All statuses')
const selectedUser = ref<AdminUser | null>(null)
const statusConfirmationUser = ref<AdminUser | null>(null)
const toast = useToast()
const feedbackMessage = ref('')
const feedbackType = ref<'success' | 'error'>('success')

const statusOptions = [
  'All statuses',
  'Active',
  'Suspended'
]

const filteredUsers = computed(() => {
  const query = searchQuery.value.toLowerCase().trim()

  return users.value.filter(user => {
    const matchesSearch =
      user.name.toLowerCase().includes(query) ||
      user.email.toLowerCase().includes(query) ||
      user.role.toLowerCase().includes(query) ||
      String(user.id).includes(query)

    const matchesStatus =
      selectedStatus.value === 'All statuses' ||
      user.status === selectedStatus.value

    return matchesSearch && matchesStatus
  })
})

function viewUser(user: AdminUser) {
  selectedUser.value = user
}

function closeModal() {
  selectedUser.value = null
}

function updateUserStatus(user: AdminUser) {
  statusConfirmationUser.value = user
}

function confirmUserStatusChange() {
  const user = statusConfirmationUser.value
  if (!user) return

  const isActive = user.status === 'Active'
  statusConfirmationUser.value = null

  const success = isActive
    ? suspendUser(user.id)
    : reactivateUser(user.id)

  if (success) {
    feedbackMessage.value = `${user.name}'s account was ${
      isActive ? 'suspended' : 'reactivated'
    } successfully.`

    feedbackType.value = 'success'
    toast.success(
      isActive ? 'Account suspended' : 'Account reactivated',
      `${user.name}'s demo account status was updated.`
    )

    if (selectedUser.value) {
      selectedUser.value = { ...user }
    }
  } else {
    feedbackMessage.value = 'Unable to update this account.'
    feedbackType.value = 'error'
    toast.error('Status update failed', 'Unable to update this account.')
  }
}

function clearFeedback() {
  feedbackMessage.value = ''
}

function exportUsers() {
  const headers = [
    'ID',
    'Name',
    'Email',
    'Role',
    'Status',
    'Date Joined'
  ]

  const rows = filteredUsers.value.map(user => [
    user.id,
    user.name,
    user.email,
    user.role,
    user.status,
    user.dateJoined
  ])

  const csvContent = [
    headers,
    ...rows
  ]
    .map(row =>
      row.map(value =>
        `"${String(value).replace(/"/g, '""')}"`
      ).join(',')
    )
    .join('\n')

  const blob = new Blob([csvContent], {
    type: 'text/csv;charset=utf-8;'
  })

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = 'nexusbank-users.csv'
  link.click()

  URL.revokeObjectURL(url)
}
</script>

<template>
  <div class="users-page">
    <div class="page-heading">
      <div>
        <p class="eyebrow">ADMINISTRATION</p>
        <h1>User Management</h1>
        <p class="page-description">
          View, search, and manage NexusBank user accounts.
        </p>
      </div>

      <AppButton variant="outline" @click="exportUsers">
        Export List
      </AppButton>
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
        Account status changes are demonstrations using frontend mock data.
        They do not suspend or modify real accounts.
      </p>
    </div>

    <section class="summary-grid">
      <SummaryCard
        label="Total Users"
        :value="totalUsers.toLocaleString()"
        description="All registered demo accounts"
        icon="U"
        color="blue"
      />

      <SummaryCard
        label="Active Users"
        :value="activeUsers.toLocaleString()"
        description="Accounts currently marked active"
        icon="✓"
        color="green"
      />

      <SummaryCard
        label="Suspended Users"
        :value="suspendedUsers.toLocaleString()"
        description="Accounts currently marked suspended"
        icon="!"
        color="red"
      />
    </section>

    <section class="users-panel">
      <div class="panel-heading">
        <div>
          <h2>All Users</h2>
          <p>Manage registered user accounts and their status.</p>
        </div>

        <span class="record-count">
          {{ filteredUsers.length }} records
        </span>
      </div>

      <div class="filters">
        <div class="search-field">
          <span>⌕</span>

          <input
            v-model="searchQuery"
            type="search"
            placeholder="Search by name, email, role, or ID..."
          />
        </div>

        <select v-model="selectedStatus">
          <option
            v-for="status in statusOptions"
            :key="status"
            :value="status"
          >
            {{ status }}
          </option>
        </select>
      </div>

      <div class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>User</th>
              <th>Role</th>
              <th>Date Joined</th>
              <th>Status</th>
              <th class="action-heading">Actions</th>
            </tr>
          </thead>

          <tbody>
            <tr v-for="user in filteredUsers" :key="user.id">
              <td>
                <div class="user-cell">
                  <div class="avatar">
                    {{ user.initials }}
                  </div>

                  <div>
                    <strong>{{ user.name }}</strong>
                    <span>{{ user.email }}</span>
                  </div>
                </div>
              </td>

              <td>{{ user.role }}</td>

              <td>{{ user.dateJoined }}</td>

              <td>
                <span
                  class="status-badge"
                  :class="user.status === 'Active' ? 'status-success' : 'status-danger'"
                >
                  {{ user.status }}
                </span>
              </td>

              <td>
                <div class="row-actions">
                  <AppButton
                    variant="secondary"
                    size="small"
                    @click="viewUser(user)"
                  >
                    View Details
                  </AppButton>
                </div>
              </td>
            </tr>

            <tr v-if="filteredUsers.length === 0">
              <td colspan="5" class="empty-cell">
                No users match your search or selected filter.
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="table-footer">
        Showing {{ filteredUsers.length }} of {{ totalUsers }} users
      </div>
    </section>

    <div
      v-if="selectedUser"
      class="modal-overlay"
      @click.self="closeModal"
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
            aria-label="Close modal"
            @click="closeModal"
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
            <span>User ID</span>
            <strong>#USR-{{ selectedUser.id }}</strong>
          </div>

          <div>
            <span>Email Address</span>
            <strong>{{ selectedUser.email }}</strong>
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
            <span
              class="status-badge"
              :class="selectedUser.status === 'Active' ? 'status-success' : 'status-danger'"
            >
              {{ selectedUser.status }}
            </span>
          </div>
        </div>

        <div class="modal-actions">
          <AppButton variant="outline" @click="closeModal">
            Close
          </AppButton>

          <AppButton
            :variant="selectedUser.status === 'Active' ? 'danger' : 'success'"
            @click="updateUserStatus(selectedUser)"
          >
            {{ selectedUser.status === 'Active' ? 'Suspend Account' : 'Reactivate Account' }}
          </AppButton>
        </div>
      </div>

      <div
        v-if="statusConfirmationUser"
        class="modal-overlay"
        @click.self="statusConfirmationUser = null"
      >
        <div class="user-modal" role="dialog" aria-modal="true">
          <p class="eyebrow">CONFIRM ACCOUNT ACTION</p>
          <h2>
            {{ statusConfirmationUser.status === 'Active' ? 'Suspend' : 'Reactivate' }}
            {{ statusConfirmationUser.name }}?
          </h2>
          <p class="page-description">
            This changes the demonstration account status immediately and records an audit entry.
          </p>
          <div class="modal-actions">
            <AppButton variant="outline" @click="statusConfirmationUser = null">Cancel</AppButton>
            <AppButton
              :variant="statusConfirmationUser.status === 'Active' ? 'danger' : 'success'"
              @click="confirmUserStatusChange"
            >
              {{ statusConfirmationUser.status === 'Active' ? 'Suspend Account' : 'Reactivate Account' }}
            </AppButton>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.users-page {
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
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 22px;
}

.users-panel {
  padding: 20px;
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
  margin-bottom: 18px;
}

.panel-heading h2 {
  margin: 0;
  color: #19352e;
  font-size: 15px;
  font-weight: 800;
}

.panel-heading p {
  margin: 5px 0 0;
  color: #98a39c;
  font-size: 10px;
}

.record-count {
  padding: 6px 9px;
  border-radius: 20px;
  background: #f0f4f1;
  color: #63736a;
  font-size: 10px;
  font-weight: 700;
}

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
  padding: 0 12px;
  border: 1px solid #e1e8e3;
  border-radius: 8px;
  background: #fff;
  color: #839087;
}

.search-field span {
  font-size: 18px;
}

.search-field input {
  width: 100%;
  min-height: 38px;
  border: 0;
  outline: 0;
  color: #34463c;
  font-family: inherit;
  font-size: 11px;
}

.search-field input::placeholder {
  color: #a1aaa4;
}

.filters select {
  min-width: 145px;
  padding: 0 11px;
  border: 1px solid #e1e8e3;
  border-radius: 8px;
  background: #fff;
  color: #536159;
  font-family: inherit;
  font-size: 11px;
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
  padding: 11px 10px;
  border-bottom: 1px solid #edf0ed;
  color: #8b968f;
  font-size: 9px;
  font-weight: 700;
  text-transform: uppercase;
}

td {
  padding: 13px 10px;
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
  gap: 10px;
}

.user-cell strong,
.user-cell span {
  display: block;
}

.user-cell strong {
  color: #2e4037;
  font-size: 11px;
}

.user-cell span {
  margin-top: 4px;
  color: #9aa49e;
  font-size: 9px;
}

.avatar {
  display: grid;
  width: 33px;
  height: 33px;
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
  padding: 5px 9px;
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

.row-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.empty-cell {
  padding: 30px;
  color: #9aa49e;
  text-align: center;
}

.table-footer {
  padding-top: 13px;
  border-top: 1px solid #edf0ed;
  color: #98a39c;
  font-size: 10px;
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

.detail-list div > span:first-child {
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

@media (max-width: 900px) {
  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 560px) {
  .page-heading {
    flex-direction: column;
  }

  .filters {
    flex-direction: column;
  }

  .filters select {
    min-height: 38px;
  }

  .users-panel {
    padding: 13px;
  }

  .modal-actions {
    flex-direction: column-reverse;
  }

  .modal-actions :deep(.app-button) {
    width: 100%;
  }
}
</style>