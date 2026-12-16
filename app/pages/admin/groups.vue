
<script setup lang="ts">
import { computed, ref } from 'vue'
import AppButton from '~/components/buttons/AppButton.vue'
import SummaryCard from '~/components/dashboard/SummaryCard.vue'
import {
  useAdminGroups,
  type AdminGroup,
  type GroupStatus
} from '~/composables/Admin/useAdminGroups'

definePageMeta({
  layout: 'admin',
  middleware: 'admin'
})

useHead({
  title: 'Group Monitoring | NexusBank'
})

// Shared admin group mock data
const {
  groups,
  totalGroups,
  activeGroups,
  closedGroups
} = useAdminGroups()

const searchQuery = ref('')
const selectedStatus = ref<'All statuses' | GroupStatus>('All statuses')
const selectedGroup = ref<AdminGroup | null>(null)

// Search and filter shared group records
const filteredGroups = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()

  return groups.value.filter(group => {
    const matchesSearch =
      group.name.toLowerCase().includes(query) ||
      group.owner.toLowerCase().includes(query)

    const matchesStatus =
      selectedStatus.value === 'All statuses' ||
      group.status === selectedStatus.value

    return matchesSearch && matchesStatus
  })
})

function formatCurrency(amount: number) {
  return amount.toLocaleString('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 2
  })
}

function viewGroup(group: AdminGroup) {
  selectedGroup.value = group
}

function closeDetails() {
  selectedGroup.value = null
}
</script>

<template>
  <main class="group-monitoring-page">

    <!-- PAGE HEADING -->
    <section class="page-heading">
      <div>
        <span class="admin-eyebrow">ADMINISTRATION</span>
        <h1>Group Monitoring</h1>
        <p>Monitor registered groups and their operational status.</p>
      </div>
    </section>

    <!-- SUMMARY CARDS -->
    <section class="summary-grid">
      <SummaryCard
        label="Total Groups"
        :value="totalGroups"
        description="Registered groups"
        icon="G"
        color="purple"
      />

      <SummaryCard
        label="Active Groups"
        :value="activeGroups"
        description="Currently active"
        icon="✓"
        color="green"
      />

      <SummaryCard
        label="Closed Groups"
        :value="closedGroups"
        description="Wallets marked as closed"
        icon="✓"
        color="orange"
      />
    </section>

    <!-- SEARCH AND FILTER -->
    <section class="toolbar">

      <div class="search-box">
        <span class="search-icon" aria-hidden="true">⌕</span>

        <input
          v-model="searchQuery"
          type="search"
          placeholder="Search group name or owner"
          aria-label="Search groups by name or owner"
        />
      </div>

      <select
        v-model="selectedStatus"
        class="status-filter"
        aria-label="Filter groups by status"
      >
        <option value="All statuses">All statuses</option>
        <option value="Active">Active</option>
        <option value="Closed">Closed</option>
      </select>

      <span class="results-count">
        {{ filteredGroups.length }}
        {{ filteredGroups.length === 1 ? 'group' : 'groups' }}
      </span>

    </section>

    <!-- GROUPS TABLE -->
    <section class="table-card">

      <div class="table-heading">
        <div>
          <h2>Registered Groups</h2>
          <p>Overview of group ownership and balances.</p>
        </div>

        <span class="total-label">
          {{ totalGroups }} total groups
        </span>
      </div>

      <div class="table-wrapper">
        <table>

          <thead>
            <tr>
              <th>GROUP NAME</th>
              <th>OWNER</th>
              <th>MEMBERS</th>
              <th>GROUP BALANCE</th>
              <th>STATUS</th>
              <th>ACTIONS</th>
            </tr>
          </thead>

          <tbody>
            <tr
              v-for="group in filteredGroups"
              :key="group.id"
            >
              <td>
                <strong class="group-name">
                  {{ group.name }}
                </strong>
              </td>

              <td>
                <span class="owner-name">
                  {{ group.owner }}
                </span>
              </td>

              <td>
                <span class="member-count">
                  {{ group.members }}
                </span>
              </td>

              <td>
                <strong class="balance">
                  {{ formatCurrency(group.balance) }}
                </strong>
              </td>

              <td>
                <span
                  class="status-badge"
                  :class="group.status === 'Active'
                    ? 'status-active'
                    : 'status-closed'"
                >
                  <span class="status-dot"></span>
                  {{ group.status }}
                </span>
              </td>

              <td>
                <AppButton
                  variant="secondary"
                  size="small"
                  @click="viewGroup(group)"
                >
                  View Details
                </AppButton>
              </td>
            </tr>

            <!-- EMPTY STATE -->
            <tr v-if="filteredGroups.length === 0">
              <td colspan="6" class="empty-state">
                <span class="empty-icon">⌕</span>
                <strong>No groups found</strong>
                <p>
                  Try another search term or change the status filter.
                </p>
              </td>
            </tr>

          </tbody>
        </table>
      </div>

    </section>

    <!-- ADMINISTRATIVE NOTICE -->
    <section class="notice-banner">
      <div class="notice-icon" aria-hidden="true">ⓘ</div>

      <div>
        <strong>Administrative monitoring notice</strong>
        <p>
          Group monitoring is intended for oversight purposes.
          Viewing group details does not modify group balances
          or perform financial transactions.
        </p>
      </div>
    </section>

    <!-- GROUP DETAILS MODAL -->
    <Teleport to="body">
      <div
        v-if="selectedGroup"
        class="modal-overlay"
        @click.self="closeDetails"
      >
        <section
          class="details-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="details-title"
        >

          <!-- MODAL HEADING -->
          <div class="modal-heading">
            <div>
              <span class="modal-eyebrow">GROUP INFORMATION</span>

              <h2 id="details-title">
                {{ selectedGroup.name }}
              </h2>

              <p>Group monitoring details</p>
            </div>

            <AppButton
              variant="outline"
              size="small"
              :icon-only="true"
              aria-label="Close group details"
              @click="closeDetails"
            >
              ×
            </AppButton>
          </div>

          <!-- GROUP STATUS -->
          <div class="modal-status">
            <span
              class="status-badge"
              :class="selectedGroup.status === 'Active'
                ? 'status-active'
                : 'status-closed'"
            >
              <span class="status-dot"></span>
              {{ selectedGroup.status }}
            </span>
          </div>

          <!-- GROUP INFORMATION -->
          <div class="detail-list">

            <div class="detail-row">
              <span>Group name</span>
              <strong>{{ selectedGroup.name }}</strong>
            </div>

            <div class="detail-row">
              <span>Group owner</span>
              <strong>{{ selectedGroup.owner }}</strong>
            </div>

            <div class="detail-row">
              <span>Total members</span>
              <strong>{{ selectedGroup.members }} members</strong>
            </div>

            <div class="detail-row">
              <span>Group balance</span>
              <strong class="detail-balance">
                {{ formatCurrency(selectedGroup.balance) }}
              </strong>
            </div>

            <div class="detail-row">
              <span>Date created</span>
              <strong>{{ selectedGroup.createdAt }}</strong>
            </div>

          </div>

          <!-- DESCRIPTION -->
          <div class="description-box">
            <span>Description</span>
            <p>{{ selectedGroup.description }}</p>
          </div>

          <!-- MODAL FOOTER -->
          <div class="modal-footer">
            <AppButton
              variant="outline"
              size="medium"
              @click="closeDetails"
            >
              Close
            </AppButton>
          </div>

        </section>
      </div>
    </Teleport>

  </main>
</template>

<style scoped>
.group-monitoring-page {
  width: 100%;
  max-width: 1400px;
  margin: 0 auto;
  color: #263a33;
  font-family: inherit;
}

/* PAGE HEADING */
.page-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 23px;
}

.page-eyebrow {
  display: block;
  margin-bottom: 6px;
  color: #438d75;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 1px;
}

.page-heading h1 {
  margin: 0 0 7px;
  color: #203b33;
  font-size: 26px;
  font-weight: 800;
  letter-spacing: -0.6px;
}

.page-heading p {
  margin: 0;
  color: #78877f;
  font-size: 13px;
  line-height: 1.5;
}

/* SUMMARY CARDS */
.summary-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 22px;
}

/* SEARCH AND FILTER */
.toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
}

.search-box {
  width: min(100%, 320px);
  height: 38px;
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 0 12px;
  border: 1px solid #e0e7e2;
  border-radius: 8px;
  background: #fff;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.search-box:focus-within {
  border-color: #438d75;
  box-shadow: 0 0 0 3px rgba(67, 141, 117, 0.10);
}

.search-icon {
  color: #7b8b82;
  font-size: 19px;
}

.search-box input {
  width: 100%;
  min-width: 0;
  border: none;
  outline: none;
  background: transparent;
  color: #263a33;
  font-family: inherit;
  font-size: 12px;
}

.search-box input::placeholder {
  color: #9aa59f;
}

.status-filter {
  height: 38px;
  min-width: 145px;
  padding: 0 11px;
  border: 1px solid #e0e7e2;
  border-radius: 8px;
  outline: none;
  background: #fff;
  color: #43564c;
  font-family: inherit;
  font-size: 12px;
  cursor: pointer;
}

.status-filter:focus {
  border-color: #438d75;
  box-shadow: 0 0 0 3px rgba(67, 141, 117, 0.10);
}

.results-count {
  margin-left: auto;
  color: #78877f;
  font-size: 12px;
}

/* TABLE CARD */
.table-card {
  overflow: hidden;
  border: 1px solid #e4eae6;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 3px 12px rgba(25, 53, 46, 0.025);
}

.table-heading {
  min-height: 68px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 16px 18px;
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

.total-label {
  color: #78877f;
  font-size: 12px;
  white-space: nowrap;
}

.table-wrapper {
  width: 100%;
  overflow-x: auto;
}

table {
  width: 100%;
  min-width: 760px;
  border-collapse: collapse;
  text-align: left;
}

thead {
  background: #f5f8f5;
}

th {
  height: 39px;
  padding: 0 14px;
  color: #718078;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.45px;
  white-space: nowrap;
}

td {
  height: 58px;
  padding: 11px 14px;
  border-top: 1px solid #edf0ed;
  color: #34483e;
  font-size: 12px;
}

tbody tr:hover:not(:last-child) {
  background: #fbfdfb;
}

.group-name {
  color: #263a33;
  font-size: 12px;
  font-weight: 700;
}

.owner-name {
  color: #43564c;
  font-size: 12px;
}

.member-count {
  color: #34483e;
  font-size: 12px;
  font-weight: 600;
}

.balance {
  color: #263a33;
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
}

/* STATUS BADGES */
.status-badge {
  width: fit-content;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 9px;
  border-radius: 20px;
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
}

.status-dot {
  width: 6px;
  height: 6px;
  flex-shrink: 0;
  border-radius: 50%;
  background: currentColor;
}

.status-active {
  background: #e4f5eb;
  color: #217849;
}

.status-closed {
  background: #fff0d0;
  color: #a55a0c;
}

/* EMPTY STATE */
.empty-state {
  height: 160px;
  text-align: center;
}

.empty-state strong {
  display: block;
  margin: 8px 0;
  color: #34483e;
  font-size: 13px;
}

.empty-state p {
  margin: 0;
  color: #829087;
  font-size: 12px;
}

.empty-icon {
  color: #89a69a;
  font-size: 24px;
}

/* ADMINISTRATIVE NOTICE */
.notice-banner {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-top: 16px;
  padding: 15px 16px;
  border: 1px solid #f0dfaa;
  border-radius: 10px;
  background: #fff4d5;
  color: #94500d;
}

.notice-icon {
  font-size: 18px;
}

.notice-banner strong {
  display: block;
  margin-bottom: 5px;
  font-size: 12px;
}

.notice-banner p {
  margin: 0;
  color: #9a5b1c;
  font-size: 12px;
  line-height: 1.6;
}

/* DETAILS MODAL */
.modal-overlay {
  position: fixed;
  z-index: 1000;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 20px;
  background: rgba(15, 35, 29, 0.48);
  backdrop-filter: blur(3px);
}

.details-modal {
  width: 100%;
  max-width: 480px;
  max-height: 90vh;
  overflow-y: auto;
  padding: 24px;
  border: 1px solid #e4eae6;
  border-radius: 13px;
  background: #fff;
  box-shadow: 0 15px 45px rgba(15, 35, 29, 0.18);
}

.modal-heading {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}

.modal-eyebrow {
  color: #438d75;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 1px;
}

.modal-heading h2 {
  margin: 8px 0 5px;
  color: #263a33;
  font-size: 20px;
  font-weight: 700;
  overflow-wrap: anywhere;
}

.modal-heading p {
  margin: 0;
  color: #829087;
  font-size: 12px;
}

.modal-status {
  margin: 18px 0 12px;
}

.detail-list {
  border-top: 1px solid #e9eeeb;
}

.detail-row {
  min-height: 46px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  border-bottom: 1px solid #e9eeeb;
  font-size: 12px;
}

.detail-row span {
  color: #829087;
}

.detail-row strong {
  color: #34483e;
  text-align: right;
  overflow-wrap: anywhere;
}

.detail-row .detail-balance {
  color: #287b67;
  font-size: 13px;
}

.description-box {
  margin-top: 16px;
  padding: 14px;
  border-radius: 9px;
  background: #f5f8f5;
}

.description-box span {
  color: #34483e;
  font-size: 12px;
  font-weight: 700;
}

.description-box p {
  margin: 7px 0 0;
  color: #78877f;
  font-size: 12px;
  line-height: 1.6;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}

/* RESPONSIVE */
@media (max-width: 850px) {
  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 550px) {
  .page-heading h1 {
    font-size: 23px;
  }

  .summary-grid {
    grid-template-columns: 1fr;
  }

  .toolbar {
    flex-wrap: wrap;
  }

  .search-box {
    width: 100%;
  }

  .status-filter {
    flex: 1;
  }

  .results-count {
    margin-left: 0;
  }

  .table-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .notice-banner {
    padding: 13px;
  }

  .details-modal {
    padding: 18px;
  }
}
</style>
