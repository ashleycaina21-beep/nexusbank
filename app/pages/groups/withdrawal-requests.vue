
<script setup lang="ts">
import GroupNavigation from '~/components/groups/GroupNavigation.vue'
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useGroupWorkspace } from '~/composables/useGroupWorkspace'
import { useTransactionSecurity } from '~/composables/useTransactionSecurity'
import { useGroups } from '~/composables/useGroups'
import { useAuth } from '~/composables/useAuth'
import {
  getGroupWithdrawalPolicy,
  hasGroupWithdrawalQuorum
} from '~/utils/groupWithdrawalPolicy'

const { groups, selectedGroupId } = useGroups()
const { currentUser } = useAuth()
const route = useRoute()

const {
  requests,
  transactions,
  getGroupRequests,
  getGroupReservedWithdrawalAmount,
  getGroupAvailableBalance
} = useGroupWorkspace()

const { recordAudit } = useTransactionSecurity()

// --------------------------------------------------
// GROUP SELECTION
// --------------------------------------------------

watch(
  () => Number(route.query.groupId),
  id => {
    if (
      Number.isFinite(id) &&
      groups.value.some(group => group.id === id)
    ) {
      selectedGroupId.value = id
    }
  },
  { immediate: true }
)

const group = computed(() =>
  groups.value.find(item => item.id === selectedGroupId.value) ??
  groups.value[0] ??
  null
)

const newRequestPolicy = computed(() => {
  if (!group.value || !currentUser.value) return null

  return getGroupWithdrawalPolicy({
    ownerId: group.value.ownerId,
    memberIds: group.value.memberIds,
    adminIds: group.value.adminIds,
    requesterId: currentUser.value.id
  })
})

// Only display groups where the current user is a member.
const availableGroups = computed(() => {
  if (!currentUser.value) return []

  return groups.value.filter(item =>
    item.status !== 'Closed' &&
    (
      item.ownerId === currentUser.value?.id ||
      item.memberIds.includes(currentUser.value?.id ?? -1)
    )
  )
})

// Use actual membership IDs rather than relying on a potentially stale count.
const membersCount = computed(() => {
  if (!group.value) return 0

  return new Set([
    group.value.ownerId,
    ...group.value.memberIds
  ]).size
})

// IMPORTANT:
// Completed transactions are the source of truth.
// Pending requests reserve funds until approved, rejected, or cancelled.
const reservedAmount = computed(() =>
  group.value ? getGroupReservedWithdrawalAmount(group.value.id) : 0
)

const availableBalance = computed(() =>
  group.value ? getGroupAvailableBalance(group.value.id) : 0
)

const groupRequests = computed(() =>
  group.value
    ? getGroupRequests(group.value.id)
    : []
)

// --------------------------------------------------
// FORM
// --------------------------------------------------

const amount = ref<number | null>(null)
const purpose = ref('')
const feedback = ref('')
const feedbackType = ref<'success' | 'error'>('success')

// --------------------------------------------------
// SIMULATED APPROVAL OTP
// --------------------------------------------------

type WithdrawalRequest = (typeof requests.value)[number]

const targetRequest = ref<WithdrawalRequest | null>(null)
const otpModalOpen = ref(false)
const generatedOtp = ref('')
const otpInput = ref('')
const otpExpiresAt = ref(0)
const otpFeedback = ref('')
const otpFeedbackType = ref<'success' | 'error'>('error')
const isProcessing = ref(false)

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const money = (value: number) =>
  new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP'
  }).format(value)

function notify(
  message: string,
  type: 'success' | 'error' = 'success'
) {
  feedback.value = message
  feedbackType.value = type
}

function isGroupMember(groupId: number, userId: number) {
  const currentGroup = groups.value.find(
    item => item.id === groupId
  )

  if (!currentGroup) return false

  return (
    currentGroup.ownerId === userId ||
    currentGroup.memberIds.includes(userId)
  )
}

function approvalProgress(count: number, requiredCount: number) {
  return requiredCount === 0
    ? 100
    : Math.min(100, count / requiredCount * 100)
}

function closeOtpModal() {
  otpModalOpen.value = false
  targetRequest.value = null
  generatedOtp.value = ''
  otpInput.value = ''
  otpExpiresAt.value = 0
  otpFeedback.value = ''
}

function statusClass(status: string) {
  return status.toLowerCase()
}

// --------------------------------------------------
// SIMULATED OTP VERIFICATION
// --------------------------------------------------

function requestApprovalOtp(request: WithdrawalRequest) {
  if (!currentUser.value) {
    notify('Please log in first.', 'error')
    return
  }

  targetRequest.value = request
  generatedOtp.value = String(Math.floor(100000 + Math.random() * 900000))
  otpInput.value = ''
  otpExpiresAt.value = Date.now() + 5 * 60 * 1000
  otpFeedback.value =
    'This simulated OTP is valid for 5 minutes and is for this approval only.'
  otpFeedbackType.value = 'success'
  otpModalOpen.value = true
}

// --------------------------------------------------
// SUBMIT WITHDRAWAL REQUEST
// --------------------------------------------------

function validateRequest() {
  if (!currentUser.value) {
    notify('Please log in before requesting a withdrawal.', 'error')
    return false
  }

  if (!group.value) {
    notify('Please select a valid group.', 'error')
    return false
  }

  if (!isGroupMember(group.value.id, currentUser.value.id)) {
    notify(
      'You must be a member of this group to submit a request.',
      'error'
    )
    return false
  }

  if (group.value.status === 'Closed') {
    notify('This group is closed.', 'error')
    return false
  }

  if (membersCount.value < 3) {
    notify(
      'This group needs at least 3 members before withdrawals are enabled.',
      'error'
    )
    return false
  }

  if (!newRequestPolicy.value) {
    notify('This group needs an active administrator to request a withdrawal.', 'error')
    return false
  }

  if (
    !amount.value ||
    !Number.isFinite(amount.value) ||
    amount.value <= 0
  ) {
    notify('Enter a valid withdrawal amount.', 'error')
    return false
  }

  // Always validate against the transaction ledger.
  if (amount.value > availableBalance.value) {
    notify(
      `Insufficient available balance after pending reservations. Available to request: ${money(availableBalance.value)}.`,
      'error'
    )
    return false
  }

  if (!purpose.value.trim()) {
    notify('Please provide the withdrawal purpose.', 'error')
    return false
  }

  if (purpose.value.trim().length < 5) {
    notify(
      'Please provide a more descriptive withdrawal purpose.',
      'error'
    )
    return false
  }

  return true
}

function submitRequest() {
  if (!validateRequest()) return
  executeSubmitRequest()
}

function executeSubmitRequest() {
  if (
    !validateRequest() ||
    !group.value ||
    !currentUser.value ||
    !newRequestPolicy.value
  ) {
    return
  }

  // Prevent duplicate pending requests from the same submission.
  const duplicate = requests.value.some(request =>
    request.groupId === group.value!.id &&
    request.requestedById === currentUser.value!.id &&
    request.status === 'Pending' &&
    request.amount === Number(amount.value) &&
    request.purpose === purpose.value.trim()
  )

  if (duplicate) {
    notify('An identical pending request already exists.', 'error')
    return
  }

  requests.value.unshift({
    id: Date.now(),
    groupId: group.value.id,
    amount: Number(amount.value),
    purpose: purpose.value.trim(),
    requestedById: currentUser.value.id,
    requestedBy: currentUser.value.name,
    date: new Date().toLocaleDateString('en-PH', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    }),
    status: 'Pending',
    approvedBy: [],
    adminApprovedBy: [],
    rejectedBy: [],
    adminCount: newRequestPolicy.value.adminCount,
    requiredAdminApprovals: newRequestPolicy.value.requiredAdminApprovals,
    eligibleMemberCount: newRequestPolicy.value.eligibleMemberCount,
    memberApprovalPercent: newRequestPolicy.value.memberApprovalPercent,
    requiredMemberApprovals: newRequestPolicy.value.requiredMemberApprovals
  })

  recordAudit(
    currentUser.value.id,
    currentUser.value.name,
    'Withdrawal Request',
    `Requested ${money(Number(amount.value))} from ${group.value.name}.`,
    'Success'
  )

  amount.value = null
  purpose.value = ''

  notify('Withdrawal request submitted successfully.')
}

// --------------------------------------------------
// APPROVAL WORKFLOW
// --------------------------------------------------

function approve(request: WithdrawalRequest) {
  if (!currentUser.value) return

  if (request.status !== 'Pending') {
    notify('This request is no longer pending.', 'error')
    return
  }

  if (request.requestedById === currentUser.value.id) {
    notify(
      'You cannot approve your own withdrawal request.',
      'error'
    )
    return
  }

  if (!isGroupMember(request.groupId, currentUser.value.id)) {
    notify(
      'Only members of this group can approve this request.',
      'error'
    )
    return
  }

  if (
    request.approvedBy.includes(currentUser.value.id) ||
    request.rejectedBy.includes(currentUser.value.id)
  ) {
    notify('You have already submitted a decision.', 'error')
    return
  }

  requestApprovalOtp(request)
}

function executeApproval() {
  const request = targetRequest.value

  if (!request || !currentUser.value) return

  if (request.status !== 'Pending') {
    notify('This request is no longer pending.', 'error')
    return
  }

  const approverId = currentUser.value.id

  if (
    request.requestedById === approverId ||
    !isGroupMember(request.groupId, approverId)
  ) {
    notify('You are not authorized to approve this request.', 'error')
    return
  }

  if (
    request.approvedBy.includes(approverId) ||
    request.rejectedBy.includes(approverId)
  ) {
    notify('You have already submitted a decision.', 'error')
    return
  }

  const currentGroup = groups.value.find(
    item => item.id === request.groupId
  )

  if (!currentGroup || currentGroup.status === 'Closed') {
    notify('The group is unavailable or closed.', 'error')
    return
  }

  const actualMemberCount = new Set([
    currentGroup.ownerId,
    ...currentGroup.memberIds
  ]).size

  if (actualMemberCount < 3) {
    notify(
      'The group no longer meets the minimum membership requirement.',
      'error'
    )
    return
  }

  const approverIsAdmin =
    currentGroup.ownerId === approverId ||
    Boolean(currentGroup.adminIds?.includes(approverId))

  request.approvedBy.push(approverId)
  if (approverIsAdmin) request.adminApprovedBy.push(approverId)

  recordAudit(
    approverId,
    currentUser.value.name,
    'Withdrawal Approval',
    `Approved withdrawal request #${request.id}.`,
    'Success'
  )

  if (
    !hasGroupWithdrawalQuorum({
      memberApprovals: request.approvedBy.length,
      adminApprovals: request.adminApprovedBy.length,
      requiredMemberApprovals: request.requiredMemberApprovals,
      requiredAdminApprovals: request.requiredAdminApprovals
    })
  ) {
    notify(
      `${request.approvedBy.length} of ${request.requiredMemberApprovals} eligible-member approvals and ${request.adminApprovedBy.length} of ${request.requiredAdminApprovals} admin approvals recorded.`
    )
    return
  }

  // Stable transaction ID prevents duplicate withdrawal recording.
  const transactionId = `GRP-WD-${request.id}`

  const alreadyRecorded = transactions.value.some(
    transaction => transaction.id === transactionId
  )

  if (alreadyRecorded) {
    request.status = 'Approved'
    notify('This withdrawal was already recorded.')
    return
  }

  // Recalculate the actual balance immediately before recording.
  // Exclude this request's own reservation, but preserve every other
  // pending request's reservation before committing the withdrawal.
  const currentAvailableBalance = getGroupAvailableBalance(
    request.groupId,
    request.id
  )

  if (request.amount > currentAvailableBalance) {
    request.status = 'Rejected'

    recordAudit(
      approverId,
      currentUser.value.name,
      'Withdrawal Rejected',
      `Request #${request.id} rejected because the available balance was insufficient.`,
      'Failed'
    )

    notify(
      'Insufficient available balance. Withdrawal was rejected.',
      'error'
    )

    return
  }

  // Record the completed withdrawal exactly once.
  transactions.value.unshift({
    id: transactionId,
    groupId: request.groupId,
    type: 'Withdrawal',
    memberId: request.requestedById,
    memberName: request.requestedBy,
    amount: request.amount,
    date: new Date().toISOString().slice(0, 10),
    description: request.purpose,
    status: 'Completed'
  })

  request.status = 'Approved'

  recordAudit(
    approverId,
    currentUser.value.name,
    'Withdrawal Completed',
    `Withdrawal ${money(request.amount)} recorded for request #${request.id}.`,
    'Success'
  )

  notify(
    'Approval threshold reached. Withdrawal successfully recorded.'
  )
}

// --------------------------------------------------
// REJECTION
// --------------------------------------------------

function reject(request: WithdrawalRequest) {
  if (!currentUser.value) return

  if (request.status !== 'Pending') {
    notify('This request is no longer pending.', 'error')
    return
  }

  if (request.requestedById === currentUser.value.id) {
    notify('You cannot reject your own withdrawal request.', 'error')
    return
  }

  if (!isGroupMember(request.groupId, currentUser.value.id)) {
    notify('Only group members can reject this request.', 'error')
    return
  }

  if (
    request.approvedBy.includes(currentUser.value.id) ||
    request.rejectedBy.includes(currentUser.value.id)
  ) {
    notify('You have already submitted a decision.', 'error')
    return
  }

  if (!confirm('Are you sure you want to reject this withdrawal request?')) {
    return
  }

  request.rejectedBy.push(currentUser.value.id)
  request.status = 'Rejected'

  recordAudit(
    currentUser.value.id,
    currentUser.value.name,
    'Withdrawal Rejected',
    `Rejected withdrawal request #${request.id}.`,
    'Success'
  )

  notify('Withdrawal request rejected.')
}

// --------------------------------------------------
// CANCEL REQUEST
// --------------------------------------------------

function cancel(request: WithdrawalRequest) {
  if (!currentUser.value) return

  if (
    request.requestedById !== currentUser.value.id ||
    request.status !== 'Pending'
  ) {
    return
  }

  if (!confirm('Cancel your pending withdrawal request?')) {
    return
  }

  request.status = 'Cancelled'

  recordAudit(
    currentUser.value.id,
    currentUser.value.name,
    'Withdrawal Cancelled',
    `Cancelled withdrawal request #${request.id}.`,
    'Success'
  )

  notify('Your withdrawal request was cancelled.')
}

// --------------------------------------------------
// SIMULATED OTP CONFIRMATION
// --------------------------------------------------

function confirmApprovalOtp() {
  if (!currentUser.value || isProcessing.value) return
  if (!targetRequest.value) return

  if (targetRequest.value.status !== 'Pending') {
    otpFeedback.value = 'This request is no longer pending.'
    otpFeedbackType.value = 'error'
    closeOtpModal()
    return
  }

  if (!generatedOtp.value) {
    otpFeedback.value = 'This simulated OTP is no longer valid.'
    otpFeedbackType.value = 'error'
    return
  }

  if (Date.now() > otpExpiresAt.value) {
    generatedOtp.value = ''
    otpInput.value = ''
    otpFeedback.value = 'This simulated OTP has expired. Request remains pending.'
    otpFeedbackType.value = 'error'
    return
  }

  if (otpInput.value.trim() !== generatedOtp.value) {
    otpFeedback.value = 'Invalid simulated OTP. Request remains pending.'
    otpFeedbackType.value = 'error'
    otpInput.value = ''
    return
  }

  // Consume the code before approval logic; it cannot be reused.
  generatedOtp.value = ''
  otpExpiresAt.value = 0
  isProcessing.value = true

  try {
    executeApproval()
  } finally {
    closeOtpModal()
    isProcessing.value = false
  }
}
</script>

<template>
  <main class="withdrawal-page">
    <div v-if="group" class="breadcrumb">
      <NuxtLink to="/groups">My Groups</NuxtLink>
      <span>/</span>
      <NuxtLink :to="`/groups/${group.id}`">{{ group.name }}</NuxtLink>
      <span>/</span>
      <span>Withdrawal Requests</span>
    </div>

    <!-- PAGE HEADER -->

    <header class="page-heading">
      <div>
        <h1>Withdrawal Requests</h1>
        <p v-if="group">
          Manage withdrawal requests for
          <strong>{{ group.name }}</strong>.
        </p>
        <p v-else>
          Select a group to view its withdrawal requests.
        </p>
      </div>
      <div v-if="group" class="page-heading-actions">
        <NuxtLink
          class="workspace-return"
          :to="`/groups/${group.id}`"
        >
          ← Back to {{ group.name }} workspace
        </NuxtLink>
      </div>
    </header>

    <GroupNavigation v-if="group" :group-id="group.id" active-tab="withdrawals" />

    <!-- REQUEST STATUS SUMMARY -->
    <section v-if="group" class="request-summary-grid" aria-label="Withdrawal request summary">
      <article class="request-summary-card">
        <span>Total requests</span>
        <strong>{{ groupRequests.length }}</strong>
        <small>All requests for this group</small>
      </article>
      <article class="request-summary-card pending">
        <span>Pending</span>
        <strong>{{ groupRequests.filter(item => item.status === 'Pending').length }}</strong>
        <small>Awaiting member decisions</small>
      </article>
      <article class="request-summary-card approved">
        <span>Approved</span>
        <strong>{{ groupRequests.filter(item => item.status === 'Approved').length }}</strong>
        <small>Approved requests</small>
      </article>
      <article class="request-summary-card rejected">
        <span>Rejected</span>
        <strong>{{ groupRequests.filter(item => item.status === 'Rejected').length }}</strong>
        <small>Declined requests</small>
      </article>
    </section>

    <!-- APPROVAL POLICY -->

    <section class="approval-notice">
      <div class="notice-icon">✓</div>

      <div>
        <strong>Group withdrawal approval policy</strong>

        <p>
          Both the required group-admin approvals and member quorum must be met.
          The owner counts as an admin and may promote other members to admin.
          Requesters cannot approve their own request.
        </p>

        <ul class="approval-rules">
          <li>1 admin: regular requester needs 1 admin + 60%; the sole admin needs 80% of eligible members.</li>
          <li>2 admins: regular requester needs 2 admins + 60%; an admin requester needs 1 peer admin + 80%.</li>
          <li>3 admins: any requester needs 2 admins + 60%.</li>
          <li>4+ admins: any requester needs 3 admins + 60%.</li>
        </ul>

        <p>
          Percentages use eligible members excluding the requester and round up.
          Admin votes also count toward the member quorum.
        </p>
      </div>
    </section>

    <!-- MAIN CONTENT -->

    <div class="withdrawal-grid">

      <!-- NEW REQUEST -->

      <section class="request-card">

        <span class="eyebrow">NEW REQUEST</span>

        <h2>Request a Withdrawal</h2>

        <label for="request-group">Select Group</label>

        <select
          id="request-group"
          v-model.number="selectedGroupId"
        >
          <option
            v-for="item in availableGroups"
            :key="item.id"
            :value="item.id"
          >
            {{ item.name }}
          </option>
        </select>

        <div class="available-balance">
          <div>
            <span>Available Group Balance</span>
            <strong>{{ money(availableBalance) }}</strong>
          </div>

          <span class="balance-icon">₱</span>
        </div>

        <div class="member-requirement">
          <span>Group membership</span>
          <strong>{{ membersCount }} members</strong>
        </div>

        <div
          v-if="newRequestPolicy"
          class="request-policy-preview"
          aria-live="polite"
        >
          <strong>Approval threshold for your request</strong>
          <span>
            {{ newRequestPolicy.adminCount }} group admin{{ newRequestPolicy.adminCount === 1 ? '' : 's' }}
            (owner included)
          </span>
          <span>
            {{ newRequestPolicy.requiredAdminApprovals }}
            admin approval{{ newRequestPolicy.requiredAdminApprovals === 1 ? '' : 's' }}
            required
          </span>
          <span>
            {{ newRequestPolicy.requiredMemberApprovals }}
            of {{ newRequestPolicy.eligibleMemberCount }} eligible members
            ({{ newRequestPolicy.memberApprovalPercent }}%; requester excluded)
          </span>
        </div>

        <form @submit.prevent="submitRequest">

          <label for="request-amount">Withdrawal Amount (₱)</label>

          <input
            id="request-amount"
            v-model.number="amount"
            type="number"
            min="0.01"
            :max="availableBalance"
            step="0.01"
            placeholder="Enter amount"
            required
          >

          <small class="field-hint">
            Maximum available: {{ money(availableBalance) }}
          </small>

          <label for="request-purpose">Purpose of Withdrawal</label>

          <textarea
            id="request-purpose"
            v-model="purpose"
            maxlength="250"
            placeholder="Explain what the group funds will be used for..."
            required
          />

          <p
            v-if="feedback"
            class="feedback"
            :class="feedbackType"
            role="status"
          >
            {{ feedback }}
          </p>

          <button
            class="primary-button"
            type="submit"
            :disabled="
              !group ||
              !currentUser ||
              !newRequestPolicy ||
              membersCount < 3 ||
              group.status === 'Closed' ||
              availableBalance <= 0
            "
          >
            Submit Withdrawal Request
            <span>→</span>
          </button>

          <small
            v-if="!currentUser"
            class="warning-hint"
          >
            Log in before requesting a group withdrawal.
          </small>

          <small
            v-else-if="group && !isGroupMember(group.id, currentUser.id)"
            class="warning-hint"
          >
            You must be a member of this group to request a withdrawal.
          </small>

          <small
            v-else-if="membersCount < 3"
            class="warning-hint"
          >
            At least three group members are required.
          </small>

          <small
            v-else-if="availableBalance <= 0"
            class="warning-hint"
          >
            There are currently no available funds to withdraw.
          </small>

          <small
            v-else-if="!newRequestPolicy"
            class="warning-hint"
          >
            This group needs an active administrator to request a withdrawal.
          </small>

          <small class="security-hint">
            No OTP or PIN is required to submit.
          </small>

        </form>
      </section>

      <!-- REQUEST TRACKING -->

      <section class="tracking-section request-card">

        <div class="tracking-heading">
          <div>
            <span class="eyebrow">REQUEST MANAGEMENT</span>
            <h2>Withdrawal History</h2>
          </div>

          <span class="request-count">
            {{ groupRequests.length }} requests
          </span>
        </div>

        <!-- REQUEST LIST -->

        <article
          v-for="request in groupRequests"
          :key="request.id"
          class="withdrawal-item"
        >

          <div class="request-top">

            <div>
              <span class="request-label">WITHDRAWAL REQUEST</span>

              <h3>{{ money(request.amount) }}</h3>

              <p>{{ request.purpose }}</p>
            </div>

            <span
              class="status-badge"
              :class="statusClass(request.status)"
            >
              {{ request.status }}
            </span>

          </div>

          <div class="request-meta">
            <span>
              Requested by <strong>{{ request.requestedBy }}</strong>
            </span>

            <span>{{ request.date }}</span>
          </div>

          <!-- APPROVAL PROGRESS -->

          <div class="approval-progress">

            <div class="progress-label">
              <strong>
                Member quorum · {{ request.memberApprovalPercent }}% of
                {{ request.eligibleMemberCount }} eligible
              </strong>

              <span>
                {{ request.approvedBy.length }}
                / {{ request.requiredMemberApprovals }} required
              </span>
            </div>

            <div class="progress-track">
              <div
                class="progress-fill"
                :style="{
                  width: `${approvalProgress(
                    request.approvedBy.length,
                    request.requiredMemberApprovals
                  )}%`
                }"
              />
            </div>

            <div class="progress-label admin-progress-label">
              <strong>Admin approvals · {{ request.adminCount }} in group</strong>
              <span>
                {{ request.requiredAdminApprovals === 0
                  ? 'Not required'
                  : `${request.adminApprovedBy.length} / ${request.requiredAdminApprovals} required` }}
              </span>
            </div>

            <div class="progress-track">
              <div
                class="progress-fill admin-progress-fill"
                :style="{
                  width: `${approvalProgress(
                    request.adminApprovedBy.length,
                    request.requiredAdminApprovals
                  )}%`
                }"
              />
            </div>

            <div class="approval-details">
              <span>
                ✓ {{ request.approvedBy.length }} eligible member votes
              </span>

              <span>
                {{ request.rejectedBy.length }} rejected
              </span>
            </div>

          </div>

          <!-- PENDING ACTIONS -->

          <div
            v-if="request.status === 'Pending'"
            class="request-actions"
          >

            <template
              v-if="request.requestedById === currentUser?.id"
            >
              <div>
                <strong>Your request</strong>

                <span class="action-note">
                  Waiting for eligible members to approve.
                </span>
              </div>

              <button
                class="cancel-button"
                type="button"
                @click="cancel(request)"
              >
                Cancel Request
              </button>
            </template>

            <template v-else>

              <div>
                <strong>Review this request</strong>

                <span class="action-note">
                  {{
                    request.approvedBy.includes(currentUser?.id ?? -1)
                      ? 'You have already approved this request.'
                      : request.rejectedBy.includes(currentUser?.id ?? -1)
                        ? 'You have already rejected this request.'
                        : 'Your decision is required.'
                  }}
                </span>
              </div>

              <div class="action-buttons">

                <button
                  class="approve-button"
                  type="button"
                  :disabled="
                    !currentUser ||
                    !isGroupMember(request.groupId, currentUser.id) ||
                    request.approvedBy.includes(currentUser.id) ||
                    request.rejectedBy.includes(currentUser.id)
                  "
                  @click="approve(request)"
                >
                  Approve
                </button>

                <button
                  class="reject-button"
                  type="button"
                  :disabled="
                    !currentUser ||
                    !isGroupMember(request.groupId, currentUser.id) ||
                    request.approvedBy.includes(currentUser.id) ||
                    request.rejectedBy.includes(currentUser.id)
                  "
                  @click="reject(request)"
                >
                  Reject
                </button>

              </div>

            </template>

          </div>

          <!-- COMPLETED -->

          <div
            v-if="request.status === 'Approved'"
            class="completed-notice"
          >
            <span>✓</span>

            <div>
              <strong>Withdrawal Approved</strong>

              <p>
                Required approvals received. The withdrawal
                has been recorded in the group transaction ledger.
              </p>
            </div>
          </div>

          <div
            v-else-if="request.status === 'Rejected'"
            class="rejected-notice"
          >
            <strong>Request Rejected</strong>

            <p>This withdrawal request was not approved.</p>
          </div>

          <div
            v-else-if="request.status === 'Cancelled'"
            class="cancelled-notice"
          >
            <strong>Request Cancelled</strong>

            <p>The requester cancelled this withdrawal.</p>
          </div>

        </article>

        <!-- EMPTY STATE -->

        <div
          v-if="!groupRequests.length"
          class="empty-requests"
        >
          <div class="empty-icon">₱</div>

          <h3>No Withdrawal Requests Yet</h3>

          <p>
            New withdrawal requests for this group
            will appear here.
          </p>
        </div>

      </section>

    </div>

    <!-- SIMULATED APPROVAL OTP MODAL -->

    <div
      v-if="otpModalOpen"
      class="modal-overlay"
      @click.self="closeOtpModal"
    >

      <section
        class="security-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="security-title"
      >

        <button
          class="modal-close"
          type="button"
          aria-label="Close"
          @click="closeOtpModal"
        >
          ×
        </button>

        <div class="security-icon">🔐</div>

        <span class="eyebrow">SIMULATED OTP — DEMONSTRATION ONLY</span>

        <h2 id="security-title">
          Approve Withdrawal
        </h2>

        <p class="modal-description">
          Enter the displayed simulated OTP to approve this member's request.
        </p>

        <form @submit.prevent="confirmApprovalOtp">

          <label for="approval-simulated-otp">
            Your simulated OTP
          </label>
          <div class="simulated-otp-code" aria-live="polite">
            {{ generatedOtp }}
          </div>

          <label for="approval-otp-input">Enter 6-digit OTP</label>
          <input
            id="approval-otp-input"
            v-model="otpInput"
            type="text"
            inputmode="numeric"
            maxlength="6"
            pattern="[0-9]{6}"
            autocomplete="off"
            placeholder="Enter the displayed OTP"
            required
          >

          <p
            v-if="otpFeedback"
            class="security-feedback"
            :class="otpFeedbackType"
            role="status"
          >
            {{ otpFeedback }}
          </p>

          <button
            class="security-submit"
            type="submit"
            :disabled="isProcessing"
          >
            Validate OTP and Approve
          </button>

          <button
            class="security-cancel"
            type="button"
            @click="closeOtpModal"
          >
            Cancel
          </button>

        </form>

        <p class="security-disclaimer">
          Academic demonstration only. This is a simulated OTP; no OTP was
          delivered and this code is not suitable for real authentication.
        </p>

      </section>

    </div>

  </main>
</template>

<style scoped>
.withdrawal-page {
  width: 100%;
  max-width: 1500px;
  margin: 0 auto;
  color: #243b31;
}

.breadcrumb {
  display: flex;
  flex-wrap: wrap;
  gap: 9px;
  margin-bottom: 20px;
  color: #89958e;
  font-size: 11px;
}

.breadcrumb a {
  color: #60766a;
  text-decoration: none;
}

.page-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18px;
  margin-bottom: 22px;
}

.page-heading-actions {
  flex-shrink: 0;
  padding-top: 6px;
}

.eyebrow {
  color: #438d75;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 1.2px;
}

.page-heading h1 {
  margin: 8px 0;
  color: #1b352c;
  font-size: 27px;
  font-weight: 750;
}

.page-heading p {
  color: #7b8981;
  font-size: 13px;
  line-height: 1.6;
}

.workspace-return {
  display: inline-flex;
  color: #34765e;
  font-size: 12px;
  font-weight: 650;
  text-decoration: none;
}

.workspace-return:hover {
  text-decoration: underline;
}

.approval-notice {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 17px 19px;
  margin-bottom: 20px;
  border: 1px solid #d5e9de;
  border-radius: 13px;
  background: #f0f8f3;
}

.notice-icon {
  display: grid;
  width: 34px;
  height: 34px;
  flex-shrink: 0;
  place-items: center;
  border-radius: 10px;
  background: #dff1e5;
  color: #347b56;
  font-weight: 800;
}

.approval-notice strong {
  color: #285b45;
  font-size: 13px;
}

.approval-notice p {
  margin: 5px 0 0;
  color: #7b8981;
  font-size: 12px;
  line-height: 1.6;
}

.approval-rules {
  display: grid;
  gap: 4px;
  margin: 9px 0;
  padding-left: 18px;
  color: #53675b;
  font-size: 11px;
  line-height: 1.5;
}

.approval-rules strong {
  color: #285b45;
}

.withdrawal-grid {
  display: grid;
  grid-template-columns: minmax(260px, .75fr) minmax(0, 1.3fr);
  gap: 20px;
  align-items: start;
}

.request-card,
.withdrawal-item {
  padding: 21px;
  border: 1px solid #e3eae5;
  border-radius: 14px;
  background: white;
  box-shadow: 0 3px 14px rgba(24, 55, 42, .025);
}

.request-card h2,
.tracking-heading h2 {
  margin: 7px 0 18px;
  color: #243b31;
  font-size: 18px;
}

.request-card label {
  display: block;
  margin: 15px 0 7px;
  color: #405349;
  font-size: 12px;
  font-weight: 700;
}

.request-card input,
.request-card select,
.request-card textarea {
  box-sizing: border-box;
  width: 100%;
  padding: 12px;
  border: 1px solid #dce6df;
  border-radius: 9px;
  outline: none;
  background: white;
  color: #273b31;
  font: inherit;
  font-size: 12px;
  transition: border-color .2s, box-shadow .2s;
}

.request-card input:focus,
.request-card select:focus,
.request-card textarea:focus {
  border-color: #438d75;
  box-shadow: 0 0 0 3px rgba(67, 141, 117, .1);
}

.request-card textarea {
  min-height: 105px;
  resize: vertical;
}

.available-balance {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  padding: 16px;
  margin: 17px 0 12px;
  border-radius: 11px;
  background: #19382e;
  color: white;
}

.available-balance div {
  display: grid;
  gap: 7px;
}

.available-balance span {
  color: #b6d2c4;
  font-size: 11px;
}

.available-balance strong {
  font-size: 22px;
}

.available-balance .balance-icon {
  display: grid;
  width: 39px;
  height: 39px;
  place-items: center;
  border-radius: 10px;
  background: rgba(255,255,255,.12);
  color: white;
  font-size: 18px;
  font-weight: 800;
}

.member-requirement {
  display: flex;
  justify-content: space-between;
  padding: 10px 0;
  color: #7b8981;
  font-size: 11px;
}

.member-requirement strong {
  color: #315c47;
}

.request-policy-preview {
  display: grid;
  gap: 5px;
  padding: 11px 12px;
  margin: 4px 0 14px;
  border: 1px solid #dcebe1;
  border-radius: 9px;
  background: #f5faf6;
  color: #718078;
  font-size: 10px;
  line-height: 1.45;
}

.request-policy-preview strong {
  color: #315c47;
  font-size: 11px;
}

.field-hint {
  display: block;
  margin-top: 6px;
  color: #87938b;
  font-size: 10px;
}

.primary-button,
.approve-button,
.reject-button,
.cancel-button {
  border: 0;
  border-radius: 8px;
  padding: 11px 14px;
  font-size: 11px;
  font-weight: 750;
  cursor: pointer;
  transition: .2s ease;
}

.primary-button {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 9px;
  width: 100%;
  margin-top: 17px;
  background: #19382e;
  color: white;
}

.primary-button:hover:not(:disabled) {
  background: #285a45;
}

.primary-button:disabled {
  opacity: .45;
  cursor: not-allowed;
}

.warning-hint {
  display: block;
  margin-top: 10px;
  color: #ad6d2d;
  font-size: 10px;
}

.security-hint {
  display: block;
  margin-top: 13px;
  color: #43836b;
  font-size: 10px;
}

.feedback {
  padding: 10px;
  border-radius: 8px;
  font-size: 11px;
  line-height: 1.5;
}

.feedback.success {
  background: #e8f6ed;
  color: #24734b;
}

.feedback.error {
  background: #fce9e7;
  color: #b04444;
}

.tracking-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 15px;
}

.tracking-heading h2 {
  margin-bottom: 0;
}

.request-count {
  padding: 7px 11px;
  border-radius: 20px;
  background: #edf5ef;
  color: #34765e;
  font-size: 10px;
  font-weight: 700;
}

.withdrawal-item {
  margin-bottom: 13px;
}

.request-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}

.request-label {
  color: #8b978f;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 1px;
}

.request-top h3 {
  margin: 7px 0;
  color: #19382e;
  font-size: 21px;
}

.request-top p {
  margin: 5px 0;
  color: #78867e;
  font-size: 12px;
  line-height: 1.5;
}

.status-badge {
  flex-shrink: 0;
  height: max-content;
  padding: 6px 10px;
  border-radius: 20px;
  background: #fff3d9;
  color: #976a20;
  font-size: 10px;
  font-weight: 750;
}

.status-badge.approved {
  background: #e5f5eb;
  color: #26724a;
}

.status-badge.rejected,
.status-badge.cancelled {
  background: #fce9e7;
  color: #ae4943;
}

.request-meta {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 0;
  margin-top: 10px;
  border-top: 1px solid #edf1ed;
  color: #8a958e;
  font-size: 10px;
}

.request-meta strong {
  color: #4d6256;
}

.approval-progress {
  margin-top: 8px;
}

.progress-label {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  color: #58695f;
  font-size: 10px;
}

.admin-progress-label {
  margin-top: 12px;
}

.progress-track {
  height: 7px;
  margin-top: 9px;
  border-radius: 20px;
  background: #e9efeb;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  border-radius: 20px;
  background: #4a9479;
  transition: width .3s ease;
}

.admin-progress-fill {
  background: #6a83a0;
}

.approval-details {
  display: flex;
  justify-content: space-between;
  margin-top: 8px;
  color: #849087;
  font-size: 10px;
}

.request-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-top: 15px;
  padding-top: 13px;
  border-top: 1px solid #edf1ed;
}

.request-actions > div:first-child {
  display: grid;
  gap: 5px;
}

.request-actions strong {
  color: #405349;
  font-size: 11px;
}

.action-note {
  color: #87938b;
  font-size: 10px;
}

.action-buttons {
  display: flex;
  gap: 8px;
}

.approve-button {
  background: #e3f4e9;
  color: #26724a;
}

.approve-button:hover:not(:disabled) {
  background: #cdebd8;
}

.reject-button,
.cancel-button {
  background: #fbe9e7;
  color: #ae4943;
}

.reject-button:hover:not(:disabled),
.cancel-button:hover {
  background: #f6d9d5;
}

.approve-button:disabled,
.reject-button:disabled {
  opacity: .4;
  cursor: not-allowed;
}

.completed-notice,
.rejected-notice,
.cancelled-notice {
  display: flex;
  gap: 10px;
  padding: 12px;
  margin-top: 14px;
  border-radius: 9px;
  font-size: 11px;
}

.completed-notice {
  background: #e8f6ed;
  color: #26724a;
}

.completed-notice > span {
  font-size: 18px;
  font-weight: 800;
}

.completed-notice p,
.rejected-notice p,
.cancelled-notice p {
  margin: 5px 0 0;
  line-height: 1.5;
}

.rejected-notice {
  display: block;
  background: #fce9e7;
  color: #ae4943;
}

.cancelled-notice {
  display: block;
  background: #f0f2f0;
  color: #68756d;
}

.empty-requests {
  padding: 45px 20px;
  text-align: center;
  border: 1px dashed #dce6df;
  border-radius: 13px;
  background: white;
  color: #7c8981;
}

.empty-icon {
  display: grid;
  width: 48px;
  height: 48px;
  margin: 0 auto 14px;
  place-items: center;
  border-radius: 14px;
  background: #e8f5ed;
  color: #34765e;
  font-size: 22px;
  font-weight: 800;
}

.empty-requests h3 {
  color: #344a3d;
  font-size: 15px;
}

.empty-requests p {
  font-size: 11px;
}

/* SECURITY MODAL */

.modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 18px;
  background: rgba(13, 35, 27, .65);
  backdrop-filter: blur(5px);
}

.security-modal {
  position: relative;
  width: 100%;
  max-width: 420px;
  padding: 30px;
  border: 1px solid #e0e9e3;
  border-radius: 18px;
  background: white;
  box-shadow: 0 20px 70px rgba(0, 0, 0, .2);
  text-align: center;
}

.modal-close {
  position: absolute;
  top: 12px;
  right: 16px;
  width: 30px;
  height: 30px;
  border: 0;
  border-radius: 50%;
  background: #f0f4f1;
  color: #53665a;
  font-size: 22px;
  cursor: pointer;
}

.security-icon {
  display: grid;
  width: 58px;
  height: 58px;
  margin: 0 auto 16px;
  place-items: center;
  border-radius: 17px;
  background: #e7f5ed;
  font-size: 27px;
}

.security-modal h2 {
  margin: 9px 0;
  color: #19382e;
  font-size: 21px;
}

.modal-description {
  margin: 0 0 22px;
  color: #7b8981;
  font-size: 12px;
  line-height: 1.6;
}

.security-modal form {
  text-align: left;
}

.security-modal label {
  display: block;
  margin: 13px 0 7px;
  color: #405349;
  font-size: 11px;
  font-weight: 700;
}

.security-modal input {
  box-sizing: border-box;
  width: 100%;
  padding: 13px;
  border: 1px solid #dce6df;
  border-radius: 9px;
  background: #fbfdfb;
  color: #19382e;
  font-size: 16px;
  letter-spacing: 5px;
  text-align: center;
  outline: none;
}

.security-modal input:focus {
  border-color: #438d75;
  box-shadow: 0 0 0 3px rgba(67, 141, 117, .12);
}

.simulated-otp-code {
  margin: -10px 0 4px;
  padding: 14px;
  border: 1px dashed #7f9f8f;
  border-radius: 10px;
  background: #edf5f0;
  color: #183a2a;
  text-align: center;
  font-size: 26px;
  font-weight: 800;
  letter-spacing: 8px;
}

.security-submit {
  width: 100%;
  padding: 13px;
  margin-top: 18px;
  border: 0;
  border-radius: 9px;
  background: #19382e;
  color: white;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}

.security-submit:disabled {
  opacity: .5;
  cursor: not-allowed;
}

.security-cancel {
  width: 100%;
  padding: 11px;
  margin-top: 8px;
  border: 0;
  background: transparent;
  color: #77857d;
  font-size: 11px;
  cursor: pointer;
}

.security-feedback {
  padding: 10px;
  border-radius: 8px;
  font-size: 11px;
  line-height: 1.5;
}

.security-feedback.success {
  background: #e8f6ed;
  color: #26724a;
}

.security-feedback.error {
  background: #fce9e7;
  color: #ae4943;
}

.security-disclaimer {
  margin: 18px 0 0;
  color: #9aa49e;
  font-size: 9px;
  line-height: 1.5;
}

/* RESPONSIVE */

@media(max-width: 650px) {
  .withdrawal-grid {
    grid-template-columns: 1fr;
  }

  .page-heading {
    flex-direction: column;
  }

  .page-heading-actions {
    padding-top: 0;
  }
}

@media(max-width: 520px) {
  .page-heading h1 {
    font-size: 22px;
  }

  .request-actions,
  .request-meta {
    align-items: flex-start;
    flex-direction: column;
  }

  .action-buttons {
    width: 100%;
  }

  .action-buttons button {
    flex: 1;
  }

  .security-modal {
    padding: 24px 19px;
  }

  .request-top {
    flex-wrap: wrap;
  }
}
</style>

<style>
.withdrawal-grid { align-items:stretch; }
.tracking-section.request-card { min-width:0; padding:21px; border:1px solid #e3eae5; border-radius:14px; background:#fff; box-shadow:0 3px 14px rgba(24,55,42,.025); }
.tracking-section .tracking-heading { display:flex; align-items:center; justify-content:space-between; gap:12px; padding-bottom:14px; margin-bottom:14px; border-bottom:1px solid #edf1ed; }
.tracking-section .tracking-heading h2 { margin:7px 0 0; }
</style>


<style scoped>
.request-summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  margin: 20px 0;
}
.request-summary-card {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 5px;
  padding: 17px 18px;
  border: 1px solid #e1e9e4;
  border-radius: 13px;
  background: #fff;
  box-shadow: 0 6px 20px rgba(25,53,46,.045);
}
.request-summary-card > span {
  color: #738279;
  font-size: 11px;
  font-weight: 650;
}
.request-summary-card strong {
  color: #19352e;
  font-size: 25px;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}
.request-summary-card small {
  color: #8a968f;
  font-size: 10px;
}
.request-summary-card.pending { border-top: 3px solid #d8a45d; }
.request-summary-card.approved { border-top: 3px solid #63a984; }
.request-summary-card.rejected { border-top: 3px solid #d17c75; }
.withdrawal-grid {
  align-items: start;
  gap: 20px;
}
.withdrawal-page .request-card {
  border: 1px solid #e1e9e4;
  border-radius: 14px;
  box-shadow: 0 7px 24px rgba(25,53,46,.05);
}
@media (max-width: 900px) {
  .request-summary-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 520px) {
  .request-summary-grid { gap: 9px; }
  .request-summary-card { padding: 13px; }
  .request-summary-card strong { font-size: 21px; }
}
</style>
