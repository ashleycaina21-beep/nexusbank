<script setup lang="ts">
import { computed, ref } from 'vue'
import AppButton from '~/components/buttons/AppButton.vue'
import {
  useAdminIssues,
  type AdminIssue,
  type IssueStatus,
  type IssuePriority
} from '~/composables/Admin/useAdminIssues'

definePageMeta({
  layout: 'admin',
  middleware: 'admin'
})

useHead({
  title: 'Issue Management | NexusBank'
})

const {
  issues,
  totalIssues,
  openIssues,
  issuesInReview,
  resolvedIssues,
  addAdminNote: saveAdminNote,
  updateIssueStatus: saveIssueStatus
} = useAdminIssues()

const searchQuery = ref('')
const selectedCategory = ref('All categories')
const selectedStatus = ref('All statuses')
const selectedIssueId = ref<string | null>(null)
const adminNote = ref('')
const feedbackMessage = ref('')

const filteredIssues = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()

  return issues.value.filter(issue => {
    const matchesSearch =
      !query ||
      issue.id.toLowerCase().includes(query) ||
      issue.title.toLowerCase().includes(query) ||
      issue.reportedBy.toLowerCase().includes(query) ||
      issue.category.toLowerCase().includes(query)

    const matchesCategory =
      selectedCategory.value === 'All categories' ||
      issue.category === selectedCategory.value

    const matchesStatus =
      selectedStatus.value === 'All statuses' ||
      issue.status === selectedStatus.value

    return matchesSearch && matchesCategory && matchesStatus
  })
})

const selectedIssue = computed(
  () => issues.value.find(issue => issue.id === selectedIssueId.value) ?? null
)

const issueCounts = computed(() => ({
  total: totalIssues.value,
  open: openIssues.value,
  reviewing: issuesInReview.value,
  resolved: resolvedIssues.value
}))

function selectIssue(issue: AdminIssue) {
  selectedIssueId.value = issue.id
  adminNote.value = ''
  feedbackMessage.value = ''
}

function closeIssueDetails() {
  selectedIssueId.value = null
}

function addAdminNote() {
  if (!selectedIssue.value) return

  const note = adminNote.value.trim()

  if (!note) {
    feedbackMessage.value = 'Please enter an administrator note first.'
    return
  }

  const saved = saveAdminNote(selectedIssue.value.id, note)

  if (!saved) {
    feedbackMessage.value = 'Unable to add the administrator note.'
    return
  }

  adminNote.value = ''
  feedbackMessage.value = 'Administrator note added successfully.'
}

function updateIssueStatus(status: IssueStatus) {
  if (!selectedIssue.value) return

  if (selectedIssue.value.status === 'Resolved' && status !== 'Resolved') {
    feedbackMessage.value = 'Resolved issues cannot be reopened in this demo.'
    return
  }

  const updated = saveIssueStatus(selectedIssue.value.id, status)

  if (!updated) {
    feedbackMessage.value = 'Unable to update this issue.'
    return
  }

  feedbackMessage.value = `Issue ${selectedIssue.value.id} marked as ${status}.`
}

function priorityClass(priority: IssuePriority) {
  return priority.toLowerCase()
}

function statusClass(status: IssueStatus) {
  return status.toLowerCase().replace(' ', '-')
}
</script>

<template>
  <div class="issues-page">
    <section class="page-heading">
      <div>
        <h1>Issue Management</h1>
        <p>
          Review reported account, group, and transaction concerns.
        </p>
      </div>
    </section>

    <section class="filter-toolbar">
      <div class="search-box">
        <span>⌕</span>

        <input
          v-model="searchQuery"
          type="search"
          placeholder="Search issues"
          aria-label="Search issues"
        />
      </div>

      <select
        v-model="selectedCategory"
        aria-label="Filter by category"
      >
        <option>All categories</option>
        <option>Account</option>
        <option>Contribution</option>
        <option>Group</option>
      </select>

      <select
        v-model="selectedStatus"
        aria-label="Filter by status"
      >
        <option>All statuses</option>
        <option>Open</option>
        <option>In Review</option>
        <option>Resolved</option>
      </select>
    </section>

    <section class="table-card">
      <div class="table-scroll">
        <table>
          <thead>
            <tr>
              <th>ISSUE</th>
              <th>CATEGORY</th>
              <th>REPORTED BY</th>
              <th>DATE</th>
              <th>STATUS</th>
              <th>PRIORITY</th>
              <th>ACTIONS</th>
            </tr>
          </thead>

          <tbody>
            <tr
              v-for="issue in filteredIssues"
              :key="issue.id"
              :class="{
                'selected-row': selectedIssueId === issue.id
              }"
            >
              <td class="issue-id">{{ issue.id }}</td>
              <td class="issue-title">{{ issue.title }}</td>
              <td>{{ issue.reportedBy }}</td>
              <td>{{ issue.date }}</td>

              <td>
                <span
                  class="status-badge"
                  :class="statusClass(issue.status)"
                >
                  <span class="status-dot"></span>
                  {{ issue.status }}
                </span>
              </td>

              <td>
                <span
                  class="priority-badge"
                  :class="priorityClass(issue.priority)"
                >
                  <span class="status-dot"></span>
                  {{ issue.priority }}
                </span>
              </td>

              <td>
                <AppButton
                  variant="secondary"
                  size="small"
                  @click="selectIssue(issue)"
                >
                  View Issue
                </AppButton>
              </td>
            </tr>

            <tr v-if="filteredIssues.length === 0">
              <td colspan="7" class="empty-state">
                No issues found matching your search or filters.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <Teleport to="body">
      <div
        v-if="selectedIssue"
        class="modal-overlay"
        @click.self="closeIssueDetails"
      >
        <section
          class="issue-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="issue-modal-title"
        >
          <div class="selected-label">
            SELECTED ISSUE · {{ selectedIssue.id }}
          </div>

          <div class="details-heading">
            <div>
              <h2 id="issue-modal-title">{{ selectedIssue.title }}</h2>
              <p>{{ selectedIssue.description }}</p>
            </div>
          </div>

          <div class="issue-information">
            <div class="info-row">
              <span>Reported by</span>
              <strong>{{ selectedIssue.reportedBy }}</strong>
            </div>

            <div class="info-row">
              <span>Related record</span>
              <strong>{{ selectedIssue.relatedRecord }}</strong>
            </div>

            <div class="info-row">
              <span>Current status</span>
              <strong>
                <span
                  class="status-badge"
                  :class="statusClass(selectedIssue.status)"
                >
                  <span class="status-dot"></span>
                  {{ selectedIssue.status }}
                </span>
              </strong>
            </div>

            <div class="info-row">
              <span>Date reported</span>
              <strong>{{ selectedIssue.date }}</strong>
            </div>
          </div>

          <div class="notes-section">
            <label for="adminNotes">Admin notes</label>

            <textarea
              id="adminNotes"
              v-model="adminNote"
              placeholder="Add a traceable note about your review..."
              rows="4"
            ></textarea>

            <AppButton
              variant="secondary"
              size="small"
              @click="addAdminNote"
            >
              Add Note
            </AppButton>

            <div
              v-if="selectedIssue.notes.length"
              class="notes-history"
            >
              <h3>Previous administrator notes</h3>

              <div
                v-for="(note, index) in selectedIssue.notes"
                :key="index"
                class="note-item"
              >
                <span class="note-avatar">AD</span>

                <div>
                  <strong>Admin Demo</strong>
                  <p>{{ note }}</p>
                </div>
              </div>
            </div>
          </div>

          <p
            v-if="feedbackMessage"
            class="feedback-message"
            role="status"
          >
            {{ feedbackMessage }}
          </p>

          <div class="details-actions">
            <AppButton
              v-if="selectedIssue.status === 'Open'"
              variant="outline"
              size="small"
              @click="updateIssueStatus('In Review')"
            >
              Mark In Review
            </AppButton>

            <AppButton
              v-if="selectedIssue.status === 'In Review'"
              variant="outline"
              size="small"
              @click="updateIssueStatus('Open')"
            >
              Return to Open
            </AppButton>

            <AppButton
              v-if="selectedIssue.status !== 'Resolved'"
              variant="primary"
              size="small"
              @click="updateIssueStatus('Resolved')"
            >
              Resolve Issue
            </AppButton>

            <span
              v-else
              class="resolved-message"
            >
              ✓ This issue has been resolved.
            </span>

            <AppButton
              variant="outline"
              size="small"
              @click="closeIssueDetails"
            >
              Close
            </AppButton>
          </div>
        </section>
      </div>
    </Teleport>

    <div class="notice">
      <span class="notice-icon">ⓘ</span>

      <div>
        <strong>Administrator review and accountability</strong>
        <p>
          Issue management allows administrators to review reports,
          document findings, and update issue statuses. Financial
          records cannot be directly modified here.
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.issues-page {
  width: 100%;
  color: #263a33;
  font-family: inherit;
}

.eyebrow {
  margin: 0 0 7px;
  color: #75847b;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 1.3px;
}

.page-heading {
  margin-bottom: 22px;
}

.page-heading h1 {
  margin: 0 0 7px;
  color: #203b33;
  font-size: 26px;
  font-weight: 800;
  letter-spacing: -0.5px;
}

.page-heading p {
  margin: 0;
  color: #78877f;
  font-size: 12px;
}

.filter-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 9px;
  margin-bottom: 12px;
}

.search-box {
  width: 280px;
  height: 38px;
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 0 11px;
  border: 1px solid #dfe7e1;
  border-radius: 8px;
  background: #fff;
}

.search-box span {
  color: #829087;
  font-size: 17px;
}

.search-box input {
  width: 100%;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: #263a33;
  font-family: inherit;
  font-size: 11px;
}

.filter-toolbar select {
  min-width: 130px;
  height: 38px;
  padding: 0 10px;
  border: 1px solid #dfe7e1;
  border-radius: 8px;
  background: #fff;
  color: #34483e;
  font-family: inherit;
  font-size: 11px;
  cursor: pointer;
}

.table-card {
  overflow: hidden;
  margin-bottom: 13px;
  border: 1px solid #e4eae6;
  border-radius: 11px;
  background: #fff;
  box-shadow: 0 4px 14px rgba(29, 54, 44, 0.025);
}

.table-scroll {
  overflow-x: auto;
}

table {
  width: 100%;
  min-width: 760px;
  border-collapse: collapse;
  text-align: left;
}

thead {
  background: #f5f7f5;
}

th {
  height: 38px;
  padding: 0 13px;
  color: #74847b;
  font-size: 10px;
  font-weight: 750;
  letter-spacing: 0.5px;
  white-space: nowrap;
}

td {
  height: 50px;
  padding: 8px 13px;
  border-top: 1px solid #edf0ed;
  color: #34483e;
  font-size: 11px;
  white-space: nowrap;
}

tbody tr {
  transition: background 0.15s;
}

tbody tr:hover,
tbody tr.selected-row {
  background: #f3f9f5;
}

.issue-id {
  font-weight: 700;
  color: #263a33;
}

.issue-title {
  font-weight: 650;
}

.empty-state {
  height: 80px;
  color: #829087;
  text-align: center;
}

.status-badge,
.priority-badge {
  width: fit-content;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 8px;
  border-radius: 20px;
  font-size: 9px;
  font-weight: 700;
}

.status-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: currentColor;
}

.open,
.high {
  background: #fdebea;
  color: #bc332b;
}

.in-review,
.medium {
  background: #fff0d0;
  color: #a95a08;
}

.resolved,
.low {
  background: #e4f5eb;
  color: #247a4c;
}

.modal-overlay {
  position: fixed;
  z-index: 200;
  inset: var(--admin-modal-header-height, 76px) 0 0;
  display: grid;
  place-items: center;
  padding: 12px;
  background: rgba(17, 32, 25, 0.52);
}

.issue-modal {
  width: min(720px, 100%);
  max-height: calc(100dvh - var(--admin-modal-header-height, 76px) - 24px);
  overflow-y: auto;
  padding: 22px;
  border: 1px solid #e4eae6;
  border-radius: 11px;
  background: #fff;
  box-shadow: 0 5px 15px rgba(29, 54, 44, 0.035);
}

.selected-label {
  margin-bottom: 9px;
  color: #398873;
  font-size: 9px;
  font-weight: 750;
  letter-spacing: 0.8px;
}

.details-heading {
  margin-bottom: 13px;
}

.details-heading h2 {
  margin: 0 0 6px;
  color: #263a33;
  font-size: 16px;
  font-weight: 750;
}

.details-heading p {
  margin: 0;
  color: #829087;
  font-size: 11px;
  line-height: 1.6;
}

.issue-information {
  display: grid;
  grid-template-columns: 1fr 1fr;
  column-gap: 18px;
  border-top: 1px solid #e9eeeb;
}

.info-row {
  min-height: 40px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  border-bottom: 1px solid #edf0ed;
  font-size: 11px;
}

.info-row > span {
  color: #829087;
}

.info-row strong {
  color: #34483e;
  font-size: 11px;
  text-align: right;
  overflow-wrap: anywhere;
}

.notes-section {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 9px;
  margin-top: 17px;
}

.notes-section label {
  color: #34483e;
  font-size: 11px;
  font-weight: 750;
}

.notes-section textarea {
  width: 100%;
  min-height: 85px;
  resize: vertical;
  padding: 11px;
  border: 1px solid #dfe7e1;
  border-radius: 7px;
  outline: none;
  background: #fff;
  color: #263a33;
  font-family: inherit;
  font-size: 11px;
}

.notes-section textarea:focus {
  border-color: #438d75;
  box-shadow: 0 0 0 3px rgba(67, 141, 117, 0.08);
}

.notes-section textarea::placeholder {
  color: #a0aaa4;
}

.notes-history {
  width: 100%;
  padding-top: 13px;
  border-top: 1px solid #e9eeeb;
}

.notes-history h3 {
  margin: 0 0 10px;
  font-size: 11px;
}

.note-item {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  padding: 10px;
  margin-bottom: 7px;
  border-radius: 7px;
  background: #f5f8f6;
}

.note-avatar {
  width: 27px;
  height: 27px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  border-radius: 50%;
  background: #89d7b7;
  color: #19352e;
  font-size: 9px;
  font-weight: 800;
}

.note-item strong {
  font-size: 10px;
}

.note-item p {
  margin: 4px 0 0;
  color: #65756c;
  font-size: 10px;
  line-height: 1.5;
}

.details-actions {
  display: flex;
  justify-content: flex-end;
  gap: 9px;
  margin-top: 16px;
}

.resolved-message {
  color: #247a4c;
  font-size: 11px;
  font-weight: 700;
}

.feedback-message {
  margin: 10px 0 0;
  color: #287d67;
  font-size: 11px;
}

.notice {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 13px 14px;
  border: 1px solid #f1dca5;
  border-radius: 9px;
  background: #fff0c9;
  color: #9a470b;
}

.notice-icon {
  font-size: 14px;
}

.notice strong {
  font-size: 11px;
}

.notice p {
  margin: 5px 0 0;
  color: #9a5b21;
  font-size: 10px;
  line-height: 1.6;
}

@media (max-width: 900px) {
  .issue-information {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 520px) {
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

  .details-actions {
    flex-direction: column;
  }

  .details-actions :deep(.app-button) {
    width: 100%;
  }

  .info-row {
    align-items: flex-start;
    flex-direction: column;
    justify-content: center;
    gap: 5px;
    padding: 9px 0;
  }

  .info-row strong {
    text-align: left;
  }
}
</style>