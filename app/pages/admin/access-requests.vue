
<script setup lang="ts">
import { computed, ref } from 'vue'
import AppButton from '~/components/buttons/AppButton.vue'
import SummaryCard from '~/components/dashboard/SummaryCard.vue'
import {
  useAdminAccessRequests,
  type AccessRequestStatus
} from '~/composables/Admin/useAdminAccessRequests'

definePageMeta({ layout: 'admin', middleware: 'admin' })

const {
  requests,
  totalRequests,
  pendingRequests,
  approvedRequests,
  rejectedRequests,
  updateRequestStatus,
  addAdminNote
} = useAdminAccessRequests()

const search = ref('')
const statusFilter = ref('All')
const selectedRequestId = ref<string | null>(null)
const adminNote = ref('')
const feedback = ref('')
const feedbackType = ref<'success' | 'error'>('success')

const selectedRequest = computed(() =>
  requests.value.find(request => request.id === selectedRequestId.value) ?? null
)

const filteredRequests = computed(() => {
  const term = search.value.toLowerCase().trim()

  return requests.value.filter(request => {
    const matchesSearch =
      !term ||
      request.id.toLowerCase().includes(term) ||
      request.name.toLowerCase().includes(term) ||
      request.email.toLowerCase().includes(term) ||
      request.requestType.toLowerCase().includes(term)

    const matchesStatus =
      statusFilter.value === 'All' ||
      request.status === statusFilter.value

    return matchesSearch && matchesStatus
  })
})

function openDetails(id: string) {
  selectedRequestId.value = id
  adminNote.value = ''
}

function closeDetails() {
  selectedRequestId.value = null
  adminNote.value = ''
}

function showFeedback(
  message: string,
  type: 'success' | 'error' = 'success'
) {
  feedback.value = message
  feedbackType.value = type
}

function reviewRequest(status: AccessRequestStatus) {
  if (!selectedRequest.value) return

  const success = updateRequestStatus(
    selectedRequest.value.id,
    status,
    adminNote.value
  )

  if (!success) {
    showFeedback('This request has already been reviewed.', 'error')
    return
  }

  showFeedback(`Request ${status.toLowerCase()} successfully.`)
  closeDetails()
}

function saveNote() {
  if (!selectedRequest.value || !adminNote.value.trim()) {
    showFeedback('Please enter an admin note.', 'error')
    return
  }

  const success = addAdminNote(
    selectedRequest.value.id,
    adminNote.value
  )

  if (!success) {
    showFeedback(
      'Unable to save this note. Please reopen the request and try again.',
      'error'
    )
    return
  }

  showFeedback('Admin note saved.')
  adminNote.value = ''
}

function statusClass(status: string) {
  return `status-${status.toLowerCase()}`
}
</script>

<template>
  <div class="admin-page access-page">
    <div class="page-heading">
      <div>
        <h1>Access Requests</h1>
        <p>Review and manage requests related to user account access.</p>
      </div>
    </div>

    <div
      v-if="feedback"
      class="feedback"
      :class="`feedback-${feedbackType}`"
    >
      <span>{{ feedback }}</span>
      <AppButton
        variant="outline"
        size="small"
        :icon-only="true"
        aria-label="Dismiss message"
        @click="feedback = ''"
      >
        ×
      </AppButton>
    </div>

    <section class="summary-grid">
      <SummaryCard
        label="Total Requests"
        :value="totalRequests"
        description="All submitted requests"
        icon="users"
        color="blue"
      />
      <SummaryCard
        label="Pending Review"
        :value="pendingRequests"
        description="Waiting for admin review"
        icon="!"
        color="orange"
      />
      <SummaryCard
        label="Approved"
        :value="approvedRequests"
        description="Successfully reviewed"
        icon="✓"
        color="green"
      />
      <SummaryCard
        label="Rejected"
        :value="rejectedRequests"
        description="Requests not approved"
        icon="issues"
        color="red"
      />
    </section>

    <section class="content-card">
      <div class="section-heading">
        <div>
          <h2>Submitted Requests</h2>
          <p>Review account reactivation and access assistance requests.</p>
        </div>
      </div>

      <div class="toolbar">
        <input
          v-model="search"
          type="search"
          placeholder="Search name, email, or request ID..."
        />

        <select v-model="statusFilter">
          <option>All</option>
          <option>Pending</option>
          <option>Approved</option>
          <option>Rejected</option>
        </select>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>REQUEST ID</th>
              <th>USER</th>
              <th>REQUEST TYPE</th>
              <th>DATE SUBMITTED</th>
              <th>STATUS</th>
              <th>ACTION</th>
            </tr>
          </thead>

          <tbody>
            <tr
              v-for="request in filteredRequests"
              :key="request.id"
            >
              <td class="request-id">{{ request.id }}</td>

              <td>
                <strong>{{ request.name }}</strong>
                <small>{{ request.email }}</small>
              </td>

              <td>{{ request.requestType }}</td>
              <td>{{ request.dateSubmitted }}</td>

              <td>
                <span
                  class="status-chip"
                  :class="statusClass(request.status)"
                >
                  {{ request.status }}
                </span>
              </td>

              <td>
                <AppButton
                  variant="secondary"
                  size="small"
                  @click="openDetails(request.id)"
                >
                  View Details
                </AppButton>
              </td>
            </tr>

            <tr v-if="filteredRequests.length === 0">
              <td colspan="6" class="empty-state">
                No access requests found.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <div
      v-if="selectedRequest"
      class="modal-backdrop"
      @click.self="closeDetails"
    >
      <section class="details-modal">
        <div class="modal-heading">
          <div>
            <h2>Request Details</h2>
            <p>{{ selectedRequest.id }}</p>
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

        <div class="detail-grid">
          <div>
            <span>USER</span>
            <strong>{{ selectedRequest.name }}</strong>
          </div>

          <div>
            <span>EMAIL</span>
            <strong>{{ selectedRequest.email }}</strong>
          </div>

          <div>
            <span>REQUEST TYPE</span>
            <strong>{{ selectedRequest.requestType }}</strong>
          </div>

          <div>
            <span>DATE SUBMITTED</span>
            <strong>{{ selectedRequest.dateSubmitted }}</strong>
          </div>

          <div>
            <span>PREVIOUS ACCOUNT STATUS</span>
            <strong>{{ selectedRequest.previousStatus }}</strong>
          </div>

          <div>
            <span>REQUEST STATUS</span>
            <strong>{{ selectedRequest.status }}</strong>
          </div>
        </div>

        <div class="reason-box">
          <span>USER'S REASON</span>
          <p>{{ selectedRequest.reason }}</p>
        </div>

        <div
          v-if="selectedRequest.adminNote"
          class="reason-box"
        >
          <span>EXISTING ADMIN NOTE</span>
          <p>{{ selectedRequest.adminNote }}</p>
        </div>

        <div class="note-section">
          <label for="admin-note">Admin Note</label>

          <textarea
            id="admin-note"
            v-model="adminNote"
            rows="3"
            placeholder="Add a review note..."
          />

          <AppButton
            variant="secondary"
            size="small"
            @click="saveNote"
          >
            Save Note
          </AppButton>
        </div>

        <div
          v-if="selectedRequest.status === 'Pending'"
          class="modal-actions"
        >
          <AppButton
            variant="danger"
            @click="reviewRequest('Rejected')"
          >
            Reject Request
          </AppButton>

          <AppButton
            variant="primary"
            @click="reviewRequest('Approved')"
          >
            Approve Request
          </AppButton>
        </div>

        <p v-else class="reviewed-notice">
          This request has already been reviewed.
        </p>
      </section>
    </div>
  </div>
</template>

<style scoped>
.admin-page {
  font-family: inherit;
  color: #19352e;
}

.page-heading {
  margin-bottom: 22px;
}

.page-heading h1 {
  margin: 0 0 6px;
  font-size: 26px;
  font-weight: 800;
}

.page-heading p,
.section-heading p {
  margin: 0;
  color: #7c8981;
  font-size: 12px;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 15px;
  margin-bottom: 22px;
}

.content-card {
  padding: 20px;
  border: 1px solid #e5ebe7;
  border-radius: 12px;
  background: #fff;
}

.section-heading {
  margin-bottom: 18px;
}

.section-heading h2,
.modal-heading h2 {
  margin: 0 0 5px;
  font-size: 16px;
}

.toolbar {
  display: flex;
  gap: 10px;
  margin-bottom: 16px;
}

.toolbar input,
.toolbar select,
textarea {
  border: 1px solid #dce5df;
  border-radius: 8px;
  padding: 10px 12px;
  font: inherit;
  font-size: 12px;
  background: #fff;
  color: #19352e;
}

.toolbar input {
  flex: 1;
  min-width: 180px;
}

.toolbar select {
  min-width: 140px;
}

.table-wrap {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
}

th {
  padding: 12px 10px;
  color: #819087;
  font-size: 10px;
  letter-spacing: .04em;
  border-bottom: 1px solid #e8eeea;
  white-space: nowrap;
}

td {
  padding: 14px 10px;
  border-bottom: 1px solid #edf1ee;
  font-size: 12px;
  color: #53635a;
}

td strong,
td small {
  display: block;
}

td strong {
  color: #294238;
  font-size: 12px;
}

td small {
  margin-top: 4px;
  color: #8b978f;
  font-size: 11px;
}

.request-id {
  font-weight: 700;
  color: #315b48;
}

.status-chip {
  display: inline-block;
  padding: 5px 9px;
  border-radius: 20px;
  font-size: 10px;
  font-weight: 700;
}

.status-pending {
  color: #986500;
  background: #fff4d8;
}

.status-approved {
  color: #237448;
  background: #e8f5ed;
}

.status-rejected {
  color: #b42318;
  background: #fceeed;
}

.empty-state {
  padding: 30px;
  text-align: center;
  color: #8b978f;
}

.feedback {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  margin-bottom: 16px;
  border-radius: 8px;
  font-size: 12px;
}

.feedback-success {
  background: #e8f5ed;
  color: #237448;
}

.feedback-error {
  background: #fceeed;
  color: #b42318;
}

.modal-backdrop {
  position: fixed;
  inset: var(--admin-header-height, 76px) 0 0;
  z-index: 50;
  display: grid;
  place-items: center;
  padding: 12px;
  background: #10251e88;
}

.details-modal {
  width: min(640px, 100%);
  max-height: calc(100dvh - var(--admin-header-height, 76px) - 24px);
  overflow-y: auto;
  padding: 22px;
  background: #fff;
  border-radius: 14px;
  box-shadow: 0 20px 60px #0002;
}

.modal-heading {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 20px;
}

.modal-heading p {
  margin: 0;
  color: #8b978f;
  font-size: 11px;
}

.detail-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.detail-grid span,
.reason-box span {
  display: block;
  margin-bottom: 6px;
  color: #89958d;
  font-size: 10px;
  font-weight: 700;
}

.detail-grid strong {
  font-size: 12px;
}

.reason-box {
  margin-top: 18px;
  padding: 14px;
  background: #f6f8f6;
  border-radius: 8px;
}

.reason-box p {
  margin: 0;
  color: #53635a;
  font-size: 12px;
  line-height: 1.6;
}

.note-section {
  display: grid;
  gap: 9px;
  margin-top: 18px;
}

.note-section label {
  font-size: 12px;
  font-weight: 700;
}

.note-section textarea {
  resize: vertical;
}

.note-section :deep(.app-button) {
  justify-self: start;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid #edf1ee;
}

.reviewed-notice {
  margin: 18px 0 0;
  padding: 12px;
  border-radius: 8px;
  background: #f5f7f5;
  color: #718078;
  font-size: 12px;
}

@media (max-width: 900px) {
  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 600px) {
  .summary-grid {
    grid-template-columns: 1fr 1fr;
    gap: 9px;
  }

  .content-card {
    padding: 14px;
  }

  .toolbar {
    flex-direction: column;
  }

  .detail-grid {
    grid-template-columns: 1fr;
  }

  .modal-actions {
    flex-wrap: wrap;
  }
}
</style>
