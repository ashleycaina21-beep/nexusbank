
<script setup lang="ts">
import { ref, computed, onBeforeUnmount, onMounted } from 'vue'
import type { Group, ContributionFrequency } from '~/composables/useGroups'
import { useGroups } from '~/composables/useGroups'
import { useAuth } from '~/composables/useAuth'
import { useGroupWorkspace } from '~/composables/useGroupWorkspace'
import { useContributions } from '~/composables/useContributions'

const route = useRoute()
const {
  groups,
  getUserGroupsIncludingClosed,
  isGroupOwner,
  isGroupMember,
  createGroup: createGroupRecord,
  joinGroup: joinGroupRecord,
  getMyJoinRequests,
  cancelJoinRequest
} = useGroups()

const { currentUser } = useAuth()

const {
  transactions,
  getGroupBalance
} = useGroupWorkspace()

const {
  getMemberPaymentStatus,
  getCurrentContributionPeriod
} = useContributions()
const searchQuery = ref('')
const selectedFilter = ref('All')
const activeModal = ref('')
const selectedGroup = ref<Group | null>(null)

const groupName = ref('')
const contributionAmount = ref<number | ''>('')
const contributionFrequency = ref<ContributionFrequency>('Monthly')
const targetAmount = ref<number | ''>('')
const contributionDueDate = ref('')
const joinCode = ref('')
const formError = ref('')
const scannerMessage = ref('')
const successMessage = ref('')

const videoElement = ref<HTMLVideoElement | null>(null)
let cameraStream: MediaStream | null = null
let animationFrame = 0

onMounted(() => {
  const rawCode = route.query.invitationCode ?? route.query.code
  const invitationCode = Array.isArray(rawCode) ? rawCode[0] : rawCode

  if (typeof invitationCode !== 'string' || !invitationCode.trim()) {
    return
  }

  joinCode.value = invitationCode.trim().toUpperCase()
  formError.value = ''
  activeModal.value = 'join'
})

const myGroups = computed(() => {
  if (!currentUser.value) return []
  return getUserGroupsIncludingClosed(currentUser.value.id)
})

// Applicant's membership request history
const myJoinRequests = computed(() => {
  if (!currentUser.value) return []
  return getMyJoinRequests(currentUser.value.id)
})

const pendingMyRequests = computed(() =>
  myJoinRequests.value.filter(
    request => request.status === 'Pending'
  )
)

const reviewedMyRequests = computed(() =>
  myJoinRequests.value
    .filter(request => request.status !== 'Pending')
    .slice()
    .reverse()
)

function getGroupName(groupId: number) {
  return groups.value.find(group => group.id === groupId)?.name
    ?? 'Unknown Group'
}

function getGroupTransactions(groupId: number) {
  return transactions.value.filter(
    item => item.groupId === groupId
  )
}

function getContributions(groupId: number) {
  return getGroupTransactions(groupId)
    .filter(item =>
      item.type === 'Contribution' &&
      item.status === 'Completed'
    )
    .reduce(
      (total, item) => total + Math.abs(Number(item.amount) || 0),
      0
    )
}

function getWithdrawals(groupId: number) {
  return getGroupTransactions(groupId)
    .filter(item =>
      item.type === 'Withdrawal' &&
      item.status === 'Completed'
    )
    .reduce(
      (total, item) => total + Math.abs(Number(item.amount) || 0),
      0
    )
}

function getWalletBalance(groupId: number) {
  return getGroupBalance(groupId)
}

function getRemainingCollection(group: Group) {
  return Math.max(
    0,
    group.targetAmount - getContributions(group.id)
  )
}

function getCurrency(amount: number) {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 2
  }).format(Number.isFinite(amount) ? amount : 0)
}

function formatDate(date: string) {
  if (!date) return 'Not scheduled'

  const parsed = new Date(`${date}T00:00:00`)

  if (Number.isNaN(parsed.getTime())) return date

  return parsed.toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  })
}

function getGroupPosition(group: Group) {
  if (!currentUser.value) return 'Group Member'

  return isGroupOwner(group, currentUser.value.id)
    ? 'Group Owner'
    : 'Group Member'
}


function getPaymentState(group: Group) {
  if (!currentUser.value) return 'Pending'

  const status = getMemberPaymentStatus(
    group,
    currentUser.value.id
  )

  if (status === 'Paid') return 'Paid'
  if (status === 'Overdue') return 'Overdue'

  const period = getCurrentContributionPeriod(group)

  if (!period.valid) return 'Pending'

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const dueDate = new Date(`${period.dueDate}T00:00:00`)

  const days = Math.ceil(
    (dueDate.getTime() - today.getTime()) / 86400000
  )

  return days <= 7 ? 'Due soon' : 'Pending'
}

function getDaysRemaining(group: Group) {
  const period = getCurrentContributionPeriod(group)

  if (!period.valid) return 0

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const dueDate = new Date(`${period.dueDate}T00:00:00`)

  return Math.ceil(
    (dueDate.getTime() - today.getTime()) / 86400000
  )
}

function getProgress(group: Group) {
  if (group.targetAmount <= 0) return 0

  return Math.min(
    100,
    Math.round(
      getContributions(group.id) /
      group.targetAmount * 100
    )
  )
}

const totalBalance = computed(() =>
  myGroups.value.reduce(
    (total, group) => total + getWalletBalance(group.id),
    0
  )
)

const paidGroups = computed(() =>
  myGroups.value.filter(
    group => getPaymentState(group) === 'Paid'
  ).length
)

const pendingGroups = computed(() =>
  myGroups.value.filter(group =>
    ['Pending', 'Due soon'].includes(getPaymentState(group))
  ).length
)

const overdueGroups = computed(() =>
  myGroups.value.filter(
    group => getPaymentState(group) === 'Overdue'
  ).length
)

const closedGroups = computed(() => {
  const query = searchQuery.value.toLowerCase().trim()
  return myGroups.value.filter(group =>
    group.status === 'Closed' &&
    (!query || group.name.toLowerCase().includes(query) || group.owner.toLowerCase().includes(query))
  )
})

const filteredGroups = computed(() => {
  const query = searchQuery.value.toLowerCase().trim()

  return myGroups.value.filter(group => {
    if (group.status === 'Closed') return false
    const matchesSearch =
      group.name.toLowerCase().includes(query) ||
      group.owner.toLowerCase().includes(query)

    const state = getPaymentState(group)

    const matchesFilter =
      selectedFilter.value === 'All' ||
      selectedFilter.value === state

    return matchesSearch && matchesFilter
  })
})

function clearFilters() {
  searchQuery.value = ''
  selectedFilter.value = 'All'
}

function showMessage(message: string) {
  successMessage.value = message
}

function closeModal() {
  stopScanner()
  activeModal.value = ''
  selectedGroup.value = null
  formError.value = ''
  scannerMessage.value = ''
}

function openCreateModal() {
  groupName.value = ''
  contributionAmount.value = ''
  contributionFrequency.value = 'Monthly'
  targetAmount.value = ''
  contributionDueDate.value = ''
  formError.value = ''
  activeModal.value = 'create'
}

function openJoinModal() {
  joinCode.value = ''
  formError.value = ''
  scannerMessage.value = ''
  activeModal.value = 'join'
}

function openGroup(group: Group) {
  navigateTo(`/groups/${group.id}`)
}

// ALL APPROVED MEMBERS CAN VIEW THE INVITATION CODE.
function showInvitationCode(group: Group) {
  if (!currentUser.value) return

  if (!isGroupMember(group, currentUser.value.id)) {
    return
  }

  selectedGroup.value = group
  activeModal.value = 'details'
  formError.value = ''
}

async function copyInvitationCode() {
  const code = selectedGroup.value?.invitationCode

  if (!code) {
    formError.value = 'No invitation code is available.'
    return
  }

  try {
    await navigator.clipboard.writeText(code)
    formError.value = 'Invitation code copied successfully!'
  } catch {
    formError.value =
      'Unable to copy automatically. Please copy the code manually.'
  }
}

function createGroup() {
  if (!currentUser.value) {
    formError.value = 'Please log in before creating a group.'
    return
  }

  if (
    contributionAmount.value === '' ||
    targetAmount.value === ''
  ) {
    formError.value = 'Please enter both the contribution amount and collection target.'
    return
  }

  const result = createGroupRecord(
    groupName.value,
    currentUser.value.id,
    currentUser.value.name,
    {
      contributionAmount: Number(contributionAmount.value),
      frequency: contributionFrequency.value,
      targetAmount: Number(targetAmount.value),
      dueDate: contributionDueDate.value
    }
  )

  if (!result.success) {
    formError.value = result.message
    return
  }

  closeModal()
  showMessage(
    `Group "${result.group.name}" created successfully! Your invitation code is ${result.group.invitationCode}.`
  )

  selectedGroup.value = result.group
  activeModal.value = 'details'
}

function joinGroup() {
  if (!currentUser.value) {
    formError.value = 'Please log in before joining a group.'
    return
  }

  const user = currentUser.value as any

  const result = joinGroupRecord(
    joinCode.value,
    currentUser.value.id,
    user.name ?? `User ${currentUser.value.id}`,
    user.email ?? ''
  )

  if (!result.success) {
    formError.value = result.message
    return
  }

  const groupName = result.group.name

  closeModal()

  showMessage(
    `Your request to join "${groupName}" has been submitted. Wait for the Group Owner to approve your request.`
  )
}

// NEW: CANCEL YOUR OWN PENDING JOIN REQUEST
function cancelMyJoinRequest(requestId: number) {
  if (!currentUser.value) {
    showMessage('Please log in first.')
    return
  }

  const confirmed = window.confirm(
    'Are you sure you want to cancel this join request?'
  )

  if (!confirmed) return

  const result = cancelJoinRequest(
    requestId,
    currentUser.value.id
  )

  if (!result.success) {
    showMessage(result.message)
    return
  }

  showMessage(result.message)
}

// QR CODE EXTRACTION
function extractInvitationCode(value: string) {
  const raw = value.trim()

  if (!raw) return ''

  try {
    const url = new URL(raw)

    return (
      url.searchParams.get('code') ||
      url.searchParams.get('invite') ||
      url.searchParams.get('invitationCode') ||
      ''
    ).trim().toUpperCase()
  } catch {
    return /^[A-Z0-9-]{4,30}$/i.test(raw)
      ? raw.toUpperCase()
      : ''
  }
}

async function startScanner() {
  stopScanner()
  scannerMessage.value = 'Starting camera...'

  const browser = window as Window & {
    BarcodeDetector?: new (options?: {
      formats: string[]
    }) => {
      detect: (
        source: HTMLVideoElement
      ) => Promise<Array<{ rawValue: string }>>
    }
  }

  if (!browser.BarcodeDetector) {
    scannerMessage.value =
      'Automatic QR scanning is not supported by this browser. Enter the invitation code manually.'
    return
  }

  if (!navigator.mediaDevices?.getUserMedia) {
    scannerMessage.value =
      'Camera access is unavailable. Use HTTPS or localhost.'
    return
  }

  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' } },
      audio: false
    })

    if (activeModal.value !== 'scan') {
      stopScanner()
      return
    }

    if (!videoElement.value) {
      stopScanner()
      return
    }

    videoElement.value.srcObject = cameraStream
    await videoElement.value.play()

    const detector = new browser.BarcodeDetector({
      formats: ['qr_code']
    })

    scannerMessage.value =
      'Point your camera at the group invitation QR code.'

    const scan = async () => {
      if (
        !videoElement.value ||
        !cameraStream ||
        activeModal.value !== 'scan'
      ) return

      try {
        const results = await detector.detect(videoElement.value)

        if (results.length > 0) {
          const code = extractInvitationCode(
            results[0].rawValue
          )

          if (code) {
            joinCode.value = code
            stopScanner()
            activeModal.value = 'join'
            scannerMessage.value =
              'QR code detected. Review the invitation code and continue.'
            return
          }

          scannerMessage.value =
            'Invalid group QR code. Please try another one.'
        }
      } catch {
        scannerMessage.value =
          'Unable to read the QR code. Keep it steady and try again.'
      }

      if (cameraStream && activeModal.value === 'scan') {
        animationFrame = requestAnimationFrame(scan)
      }
    }

    animationFrame = requestAnimationFrame(scan)
  } catch (error) {
    console.error('QR scanner error:', error)

    scannerMessage.value =
      'Camera permission was denied or the camera is unavailable. Enter the invitation code manually.'

    stopScanner()
  }
}

function stopScanner() {
  if (animationFrame) {
    cancelAnimationFrame(animationFrame)
    animationFrame = 0
  }

  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop())
    cameraStream = null
  }

  if (videoElement.value) {
    videoElement.value.pause()
    videoElement.value.srcObject = null
  }
}

function openScanner() {
  activeModal.value = 'scan'
  scannerMessage.value = 'Starting camera...'
  startScanner()
}

onBeforeUnmount(stopScanner)
</script>

<template>
  <div class="groups-page">

    <!-- SUCCESS MESSAGE -->
    <div
      v-if="successMessage"
      class="success-banner"
      role="status"
    >
      <span>{{ successMessage }}</span>
      <button @click="successMessage = ''">×</button>
    </div>

    <!-- PAGE HEADER -->
    <LayoutAppPageHeader
      title="My Groups"
      description="Manage your group wallets, contributions, and memberships."
    >
      <template #actions>
        <button class="btn btn-secondary" @click="openJoinModal">
          + Join a Group
        </button>
        <button class="btn btn-primary" @click="openCreateModal">
          + Create a Group
        </button>
      </template>
    </LayoutAppPageHeader>

    <!-- SUMMARY -->
    <section class="summary-grid">
      <article class="summary-card">
        <span>MY GROUPS</span>
        <strong>{{ myGroups.filter(group => group.status !== 'Closed').length }}</strong>
        <small>Active group memberships</small>
      </article>

      <article class="summary-card">
        <span>COMBINED GROUP BALANCES</span>
        <strong>{{ getCurrency(totalBalance) }}</strong>
        <small>Calculated from completed transactions</small>
      </article>

      <article class="summary-card">
        <span>PAID CONTRIBUTIONS</span>
        <strong>{{ paidGroups }}</strong>
        <small>Groups where your current dues are paid</small>
      </article>

      <article class="summary-card">
        <span>DUE / OVERDUE</span>
        <strong>{{ pendingGroups + overdueGroups }}</strong>
        <small>
          {{ pendingGroups }} pending · {{ overdueGroups }} overdue
        </small>
      </article>
    </section>

    <!-- MY PENDING REQUESTS -->
    <section
      v-if="pendingMyRequests.length"
      class="requests-section"
    >
      <div class="section-heading">
        <div>
          <span class="eyebrow">MEMBERSHIP APPLICATIONS</span>
          <h2>Pending Join Requests</h2>
          <p>These groups have not approved your membership yet.</p>
        </div>

        <span class="request-count">
          {{ pendingMyRequests.length }} Pending
        </span>
      </div>

      <div class="request-grid">
        <article
          v-for="request in pendingMyRequests"
          :key="request.id"
          class="request-card"
        >
          <div class="request-card-heading">
            <div class="request-icon">⌛</div>
            <span class="request-status pending">Pending</span>
          </div>

          <h3>{{ getGroupName(request.groupId) }}</h3>

          <p>
            Submitted:
            {{ new Date(request.requestedAt).toLocaleString('en-PH') }}
          </p>

          <small>
            Waiting for the Group Owner to review your application.
          </small>

          <!-- NEW CANCEL REQUEST BUTTON -->
          <button
            type="button"
            class="cancel-request-button"
            @click="cancelMyJoinRequest(request.id)"
          >
            Cancel Request
          </button>
        </article>
      </div>
    </section>

    <!-- REQUEST HISTORY -->
    <section
      v-if="reviewedMyRequests.length"
      class="requests-section"
    >
      <div class="section-heading">
        <div>
          <span class="eyebrow">REQUEST HISTORY</span>
          <h2>Previous Join Requests</h2>
          <p>Check the results of your previous membership applications.</p>
        </div>
      </div>

      <div class="history-list">
        <article
          v-for="request in reviewedMyRequests"
          :key="request.id"
          class="history-item"
        >
          <div>
            <strong>{{ getGroupName(request.groupId) }}</strong>
            <small>
              {{
                request.reviewedAt
                  ? new Date(request.reviewedAt).toLocaleString('en-PH')
                  : request.cancelledAt
                    ? new Date(request.cancelledAt).toLocaleString('en-PH')
                    : new Date(request.requestedAt).toLocaleString('en-PH')
              }}
            </small>
          </div>

          <span
            class="request-status"
            :class="request.status.toLowerCase()"
          >
            {{ request.status }}
          </span>
        </article>
      </div>
    </section>

    <!-- GROUP DIRECTORY -->
    <section class="group-section">
      <div class="section-heading">
        <div>
          <span class="eyebrow">YOUR WORKSPACE</span>
          <h2>Your Groups</h2>
          <p>View your approved memberships and financial activity.</p>
        </div>
      </div>

      <div class="group-toolbar">
        <input
          v-model="searchQuery"
          type="search"
          placeholder="Search groups or owners..."
          aria-label="Search groups"
        />

        <select v-model="selectedFilter">
          <option value="All">All statuses</option>
          <option value="Paid">Paid</option>
          <option value="Pending">Pending</option>
          <option value="Due soon">Due soon</option>
          <option value="Overdue">Overdue</option>
        </select>
      </div>

      <div v-if="filteredGroups.length" class="groups-grid">
        <article
          v-for="group in filteredGroups"
          :key="group.id"
          class="group-card"
        >
          <div class="card-header">
            <div class="group-avatar">{{ group.initial }}</div>

            <span
              class="payment-status"
              :class="'status-' + getPaymentState(group).toLowerCase().replace(' ', '-')"
            >
              {{ getPaymentState(group) }}
            </span>
          </div>

          <div class="group-details">
            <h3>{{ group.name }}</h3>
            <p>Owned by {{ group.owner }}</p>

            <span class="position-label">
              {{ getGroupPosition(group) }}
            </span>
          </div>

          <div class="balance-details">
            <span>Available group wallet balance</span>
            <strong>{{ getCurrency(getWalletBalance(group.id)) }}</strong>
          </div>

          <div class="group-statistics">
            <span>{{ group.members }} members</span>
            <span>
              {{ getCurrency(group.contributionAmount) }} / member
            </span>
          </div>

          <!-- INVITATION CODE AVAILABLE TO ALL APPROVED MEMBERS -->
          <button
            v-if="group.status !== 'Closed' && currentUser && isGroupMember(group, currentUser.id)"
            type="button"
            class="invite-code-button"
            @click="showInvitationCode(group)"
          >
            View / Share Group Invitation Code
          </button>

          <div class="personal-contribution">
            <div class="contribution-heading">
              <span>Your contribution schedule</span>
              <strong>{{ getCurrency(group.contributionAmount) }}</strong>
            </div>

            <div class="due-information">
              <span>Frequency</span>
              <strong>{{ group.frequency }}</strong>
            </div>

            <div class="due-information">
              <span>Due date</span>
              <strong>{{ formatDate(group.dueDate) }}</strong>
            </div>

            <p
              v-if="getPaymentState(group) === 'Due soon'"
              class="due-message warning-text"
            >
              Due in {{ getDaysRemaining(group) }} day(s).
            </p>

            <p
              v-else-if="getPaymentState(group) === 'Overdue'"
              class="due-message danger-text"
            >
              Your contribution is overdue.
            </p>

            <p
              v-else-if="getPaymentState(group) === 'Pending'"
              class="due-message"
            >
              Your contribution is not yet paid.
            </p>

            <p v-else class="due-message success-text">
              Your contribution is paid for this schedule.
            </p>
          </div>

          <div class="progress-section">
            <div class="progress-heading">
              <span>Group collection progress</span>
              <strong>{{ getProgress(group) }}%</strong>
            </div>

            <div class="progress-track">
              <div
                class="progress-fill"
                :style="{ width: `${getProgress(group)}%` }"
              />
            </div>

            <p>
              {{ getCurrency(getContributions(group.id)) }}
              collected of
              {{ getCurrency(group.targetAmount) }}
            </p>

            <small>
              {{ getCurrency(getRemainingCollection(group)) }} remaining
            </small>
          </div>

          <button
            class="open-group-button"
            @click="openGroup(group)"
          >
            View Group Details →
          </button>
        </article>
      </div>

      <!-- CLOSED GROUPS: historical access remains available -->
      <section v-if="closedGroups.length" class="closed-groups-section">
        <div class="section-heading">
          <div>
            <h2>Closed Groups</h2>
            <p>View past group details and financial records. Closed groups are read-only.</p>
          </div>
          <span class="closed-count">{{ closedGroups.length }} closed</span>
        </div>

        <div class="closed-groups-grid">
          <article v-for="group in closedGroups" :key="group.id" class="closed-group-card">
            <div class="closed-group-title">
              <span class="group-avatar">{{ group.initial }}</span>
              <div><h3>{{ group.name }}</h3><small>{{ getGroupPosition(group) }}</small></div>
              <span class="closed-status">Closed</span>
            </div>
            <div class="closed-group-balance">
              <span>Historical wallet balance</span>
              <strong>{{ getCurrency(getWalletBalance(group.id)) }}</strong>
            </div>
            <p>Previous transactions, contributions, members and reports remain available for review.</p>
            <button class="open-group-button" @click="openGroup(group)">View Group History →</button>
          </article>
        </div>
      </section>

      <!-- EMPTY GROUPS -->
      <section v-if="!filteredGroups.length && !closedGroups.length" class="empty-state">
        <h3>
          {{ myGroups.length ? 'No active groups match your filters' : 'Your group workspace is ready to begin' }}
        </h3>

        <p>
          {{
            myGroups.length
              ? 'There are no active groups matching your current search. Clear the filters to see all active memberships.'
              : 'Create your first group or join an existing group. Your approved memberships and archived groups will appear here.'
          }}
        </p>

        <div v-if="!myGroups.length" class="empty-actions">
          <button class="btn btn-secondary" @click="openJoinModal">
            Join a Group
          </button>

          <button class="btn btn-primary" @click="openCreateModal">
            Create a Group
          </button>
        </div>

        <button
          v-else
          class="btn btn-secondary"
          @click="clearFilters"
        >
          Clear filters
        </button>
      </section>
    </section>

    <!-- MODALS -->
    <div
      v-if="activeModal"
      class="modal-overlay"
      @click.self="closeModal"
    >
      <section class="modal-card" role="dialog" aria-modal="true">

        <button class="modal-close" @click="closeModal">
          ×
        </button>

        <!-- CREATE GROUP -->
        <template v-if="activeModal === 'create'">
          <h2>Create a Group</h2>

          <p>
            Create a shared wallet for your team or project.
            You automatically become its Group Owner.
          </p>

          <form @submit.prevent="createGroup">
            <label for="group-name">Group Name</label>

            <input
              id="group-name"
              v-model="groupName"
              maxlength="60"
              placeholder="Enter group name"
              required
            />

            <div class="form-field">
              <label for="contribution-amount">Contribution Amount (₱)</label>
              <input
                id="contribution-amount"
                v-model.number="contributionAmount"
                type="number"
                min="0.01"
                step="0.01"
                inputmode="decimal"
                placeholder="e.g. 500"
                required
              />
              <small>Amount each member is expected to contribute.</small>
            </div>

            <div class="form-field">
              <label for="contribution-frequency">Contribution Frequency</label>
              <select
                id="contribution-frequency"
                v-model="contributionFrequency"
                required
              >
                <option value="Weekly">Weekly</option>
                <option value="Monthly">Monthly</option>
                <option value="One-time">One-time</option>
              </select>
            </div>

            <div class="form-field">
              <label for="target-amount">Group Collection Target (₱)</label>
              <input
                id="target-amount"
                v-model.number="targetAmount"
                type="number"
                min="0.01"
                step="0.01"
                inputmode="decimal"
                placeholder="e.g. 10000"
                required
              />
              <small>Total amount the group aims to collect.</small>
            </div>

            <div class="form-field">
              <label for="contribution-due-date">First Contribution Due Date</label>
              <input
                id="contribution-due-date"
                v-model="contributionDueDate"
                type="date"
                required
              />
            </div>

            <p v-if="formError" class="form-error">
              {{ formError }}
            </p>

            <div class="modal-actions">
              <button
                type="button"
                class="btn btn-secondary"
                @click="closeModal"
              >
                Cancel
              </button>

              <button type="submit" class="btn btn-primary">
                Create Group
              </button>
            </div>
          </form>
        </template>

        <!-- JOIN GROUP -->
        <template v-else-if="activeModal === 'join'">
          <h2>Join a Group</h2>

          <p>
            Enter an invitation code or scan the group's QR code.
            The Group Owner must approve your request.
          </p>

          <form @submit.prevent="joinGroup">
            <label for="join-code">Invitation Code</label>

            <input
              id="join-code"
              v-model="joinCode"
              placeholder="Enter invitation code"
              required
            />

            <button
              type="button"
              class="scan-button"
              @click="openScanner"
            >
              ▦ Scan QR Code with Camera
            </button>

            <p v-if="formError" class="form-error">
              {{ formError }}
            </p>

            <div class="modal-actions">
              <button
                type="button"
                class="btn btn-secondary"
                @click="closeModal"
              >
                Cancel
              </button>

              <button type="submit" class="btn btn-primary">
                Submit Join Request
              </button>
            </div>
          </form>

          <p class="demo-notice">
            Submitting a code does not automatically add you.
            Membership is granted only after owner approval.
          </p>
        </template>

        <!-- QR SCANNER -->
        <template v-else-if="activeModal === 'scan'">
          <h2>Scan Group QR Code</h2>

          <p>
            Position the group's invitation QR code in front of your camera.
          </p>

          <video
            ref="videoElement"
            class="scanner-video"
            autoplay
            muted
            playsinline
          />

          <p class="scanner-message">
            {{ scannerMessage }}
          </p>

          <div class="modal-actions">
            <button
              class="btn btn-secondary"
              @click="stopScanner(); activeModal = 'join'"
            >
              Enter Code Instead
            </button>

            <button class="btn btn-primary" @click="closeModal">
              Cancel
            </button>
          </div>
        </template>

        <!-- GROUP INVITATION DETAILS -->
        <template v-else-if="activeModal === 'details' && selectedGroup">
          <span class="eyebrow">GROUP INVITATION</span>

          <h2>{{ selectedGroup.name }}</h2>

          <p>Owned by {{ selectedGroup.owner }}</p>

          <div class="modal-details">
            <div>
              <span>Your position</span>
              <strong>{{ getGroupPosition(selectedGroup) }}</strong>
            </div>

            <div>
              <span>Available balance</span>
              <strong>
                {{ getCurrency(getWalletBalance(selectedGroup.id)) }}
              </strong>
            </div>

            <div>
              <span>Members</span>
              <strong>{{ selectedGroup.members }}</strong>
            </div>

            <div>
              <span>Invitation code</span>
              <strong class="invitation-code">
                {{ selectedGroup.invitationCode || 'No code available' }}
              </strong>
            </div>
          </div>

          <p v-if="formError" class="form-error">
            {{ formError }}
          </p>

          <!-- ALL APPROVED MEMBERS CAN COPY -->
          <button
            type="button"
            class="copy-code-button"
            @click="copyInvitationCode"
          >
            Copy Invitation Code
          </button>

          <p class="demo-notice">
            Share this code with someone you want to invite.
            The Group Owner will review their request before they can join.
          </p>

          <button
            class="btn btn-primary full-width"
            @click="closeModal"
          >
            Done
          </button>
        </template>

      </section>
    </div>

  </div>
</template>

<style scoped>
.groups-page {
  width: 100%;
  color: #263a33;
}

.groups-page :deep(.app-page-title) {
  font-size: 22px;
  font-weight: 750;
  line-height: 1.25;
  letter-spacing: -0.7px;
}

.groups-page :deep(.app-page-description) {
  margin: 7px 0 0;
  font-size: 12px;
  line-height: 1.7;
}

.groups-page .section-heading h2,
.groups-page .closed-groups-section h2 {
  margin: 0;
  color: #203b33;
  font-family: var(--font-display);
  font-size: 18px;
  font-weight: 600;
  letter-spacing: -0.3px;
  line-height: 1.35;
}

.groups-page .closed-groups-section .section-heading p {
  margin: 6px 0 0;
  color: #78877f;
  font-size: 12px;
  line-height: 1.6;
}

.success-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 13px 15px;
  margin-bottom: 17px;
  border: 1px solid #cde8d7;
  border-radius: 9px;
  background: #eaf7ef;
  color: #28774e;
  font-size: 11px;
  line-height: 1.5;
}

.success-banner button {
  border: 0;
  background: transparent;
  color: inherit;
  font-size: 20px;
  cursor: pointer;
}

.page-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20px;
  margin-bottom: 22px;
}

.eyebrow {
  color: #438d75;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 1px;
}

.page-heading h1 {
  margin: 7px 0;
  font-size: 25px;
  color: #203b33;
}

.page-heading p,
.section-heading p {
  margin: 0;
  color: #78877f;
  font-size: 12px;
  line-height: 1.6;
}

.heading-actions {
  display: flex;
  gap: 9px;
}

.btn {
  min-height: 38px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0 14px;
  border-radius: 8px;
  font-size: 11px;
  font-weight: 650;
  cursor: pointer;
}

.btn-primary {
  border: 1px solid #19352e;
  background: #19352e;
  color: white;
}

.btn-primary:hover {
  background: #2b5948;
}

.btn-secondary {
  border: 1px solid #d8e2dc;
  background: white;
  color: #263a33;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 13px;
  margin-bottom: 28px;
}

.summary-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  padding: 17px;
  border: 1px solid #e3eae6;
  border-radius: 11px;
  background: white;
}

.summary-card span {
  color: #78877f;
  font-size: 10px;
  font-weight: 700;
}

.summary-card strong {
  color: #203a32;
  font-size: 19px;
  overflow-wrap: anywhere;
}

.summary-card small {
  color: #89958e;
  font-size: 9px;
}

.requests-section,
.group-section {
  margin-bottom: 28px;
}

.section-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 15px;
}

.section-heading h2 {
  margin: 5px 0;
  font-size: 17px;
  color: #203b33;
}

.request-count {
  padding: 7px 11px;
  border-radius: 20px;
  background: #fff1d8;
  color: #98660c;
  font-size: 10px;
  font-weight: 700;
}

.request-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.request-card,
.history-list {
  padding: 16px;
  border: 1px solid #e3eae6;
  border-radius: 11px;
  background: white;
}

.request-card-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.request-icon {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border-radius: 9px;
  background: #fff2d9;
  color: #a66b0c;
  font-size: 17px;
}

.request-card h3 {
  margin: 13px 0 6px;
  color: #263a33;
  font-size: 13px;
}

.request-card p,
.request-card small {
  display: block;
  margin: 6px 0;
  color: #89958e;
  font-size: 10px;
  line-height: 1.5;
}

.request-status {
  display: inline-block;
  padding: 6px 10px;
  border-radius: 20px;
  font-size: 9px;
  font-weight: 750;
}

.request-status.pending {
  background: #fff2d9;
  color: #a66b0c;
}

.request-status.approved {
  background: #e3f5e9;
  color: #28774e;
}

.request-status.rejected {
  background: #fde8e7;
  color: #b33c36;
}

.request-status.cancelled {
  background: #edf0f2;
  color: #65727b;
}

/* NEW CANCEL REQUEST BUTTON */
.cancel-request-button {
  width: 100%;
  min-height: 36px;
  margin-top: 14px;
  border: 1px solid #f0d8d5;
  border-radius: 8px;
  background: #fff2f0;
  color: #ad493e;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
  transition: 0.2s ease;
}

.cancel-request-button:hover {
  background: #ad493e;
  color: white;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.history-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid #edf0ee;
}

.history-item:last-child {
  border-bottom: 0;
}

.history-item strong,
.history-item small {
  display: block;
}

.history-item strong {
  color: #344a40;
  font-size: 11px;
}

.history-item small {
  margin-top: 5px;
  color: #89958e;
  font-size: 9px;
}

.group-toolbar {
  display: flex;
  gap: 10px;
  margin-bottom: 16px;
}

.group-toolbar input,
.group-toolbar select {
  height: 39px;
  padding: 0 12px;
  border: 1px solid #e2e9e5;
  border-radius: 8px;
  background: white;
  color: #263a33;
  font-size: 11px;
}

.group-toolbar input {
  width: 300px;
}

.group-toolbar select {
  min-width: 150px;
}

.groups-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.group-card {
  min-width: 0;
  padding: 17px;
  border: 1px solid #e3eae6;
  border-radius: 12px;
  background: white;
  transition: .2s ease;
}

.group-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 7px 20px #1e3c300f;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
}

.group-avatar {
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border-radius: 9px;
  background: #e3f5ed;
  color: #245642;
  font-weight: 750;
}

.payment-status {
  padding: 5px 9px;
  border-radius: 20px;
  font-size: 9px;
  font-weight: 700;
}

.status-paid {
  background: #e3f5e9;
  color: #28774e;
}

.status-pending {
  background: #edf1f3;
  color: #5b6d76;
}

.status-due-soon {
  background: #fff0ce;
  color: #a66b0c;
}

.status-overdue {
  background: #fde8e7;
  color: #b33c36;
}

.group-details h3 {
  margin: 0 0 5px;
  font-size: 14px;
}

.group-details p {
  margin: 0;
  color: #819087;
  font-size: 10px;
}

.position-label {
  display: inline-block;
  margin-top: 8px;
  padding: 4px 8px;
  border-radius: 5px;
  background: #edf5f0;
  color: #35644e;
  font-size: 9px;
  font-weight: 700;
}

.balance-details {
  margin-top: 18px;
  padding-bottom: 14px;
  border-bottom: 1px solid #edf0ee;
}

.balance-details span {
  display: block;
  margin-bottom: 6px;
  color: #7d8c84;
  font-size: 10px;
}

.balance-details strong {
  color: #203a32;
  font-size: 20px;
}

.group-statistics {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin: 13px 0;
  color: #78877f;
  font-size: 9px;
}

.invite-code-button {
  width: 100%;
  min-height: 38px;
  margin: 0 0 13px;
  border: 1px solid #b9d9c9;
  border-radius: 8px;
  background: #edf7f1;
  color: #245642;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}

.invite-code-button:hover,
.copy-code-button:hover {
  background: #19352e;
  color: white;
}

.personal-contribution {
  padding: 12px;
  border-radius: 9px;
  background: #f6f9f7;
}

.contribution-heading,
.due-information {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 9px;
  font-size: 10px;
}

.contribution-heading span,
.due-information span {
  color: #78877f;
}

.contribution-heading strong,
.due-information strong {
  color: #344a40;
  text-align: right;
}

.due-message {
  margin: 9px 0 0;
  color: #687b70;
  font-size: 9px;
}

.success-text {
  color: #28774e;
}

.warning-text {
  color: #a66b0c;
}

.danger-text {
  color: #b33c36;
}

.progress-section {
  margin-top: 15px;
}

.progress-heading {
  display: flex;
  justify-content: space-between;
  margin-bottom: 7px;
  color: #78877f;
  font-size: 9px;
}

.progress-heading strong {
  color: #28774e;
}

.progress-track {
  width: 100%;
  height: 6px;
  overflow: hidden;
  border-radius: 10px;
  background: #e8eeea;
}

.progress-fill {
  height: 100%;
  border-radius: 10px;
  background: #49977f;
  transition: width .3s ease;
}

.progress-section p,
.progress-section small {
  display: block;
  margin: 7px 0 0;
  color: #89958e;
  font-size: 9px;
}

.open-group-button {
  width: 100%;
  min-height: 38px;
  margin-top: 15px;
  border: 1px solid #d8e2dc;
  border-radius: 8px;
  background: white;
  color: #263a33;
  font-size: 10px;
  font-weight: 650;
  cursor: pointer;
}

.open-group-button:hover {
  background: #19352e;
  color: white;
}

.empty-state {
  padding: 45px 20px;
  border: 1px solid #e3eae6;
  border-radius: 12px;
  background: white;
  text-align: center;
}

.empty-state h3 {
  font-size: 16px;
}

.empty-state p {
  color: #7b8982;
  font-size: 11px;
}

.empty-actions {
  display: flex;
  justify-content: center;
  gap: 8px;
}

.modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 200;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: #132b2280;
}

.modal-card {
  position: relative;
  width: 100%;
  max-width: 420px;
  max-height: 90vh;
  overflow-y: auto;
  padding: 27px;
  border-radius: 14px;
  background: white;
  box-shadow: 0 15px 50px #00000026;
}

.modal-close {
  position: absolute;
  top: 12px;
  right: 15px;
  border: none;
  background: transparent;
  color: #718078;
  font-size: 24px;
  cursor: pointer;
}

.modal-card h2 {
  margin: 0 0 8px;
  color: #203b33;
  font-size: 19px;
}

.modal-card > p {
  color: #7b8982;
  font-size: 11px;
  line-height: 1.6;
}

.modal-card form {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.modal-card label {
  color: #35483f;
  font-size: 11px;
  font-weight: 700;
}

.modal-card input,
.modal-card select {
  width: 100%;
  height: 40px;
  padding: 0 11px;
  border: 1px solid #dce5df;
  border-radius: 7px;
  outline: none;
  background: white;
  color: #263a33;
  font-size: 11px;
}

.modal-card input:focus,
.modal-card select:focus {
  border-color: #49977f;
  box-shadow: 0 0 0 3px #49977f18;
}

.form-field {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.form-field small {
  color: #89958e;
  font-size: 9px;
  line-height: 1.4;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 15px;
}

.form-error {
  color: #b33c36;
  font-size: 10px;
}

.scan-button {
  min-height: 39px;
  border: 1px dashed #8da99a;
  border-radius: 8px;
  background: #f4f8f5;
  color: #245642;
  font-size: 11px;
  font-weight: 650;
  cursor: pointer;
}

.scanner-video {
  width: 100%;
  max-height: 260px;
  border-radius: 10px;
  background: #17251f;
  object-fit: cover;
}

.scanner-message {
  color: #687b70;
  font-size: 11px;
  line-height: 1.5;
}

.modal-details {
  display: flex;
  flex-direction: column;
  gap: 13px;
  padding: 14px;
  border-radius: 9px;
  background: #f5f8f6;
}

.modal-details div {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  font-size: 10px;
}

.modal-details span {
  color: #78877f;
}

.modal-details strong {
  text-align: right;
  color: #344a40;
}

.invitation-code {
  overflow-wrap: anywhere;
  letter-spacing: 1px;
  color: #245642 !important;
  font-size: 13px;
}

.copy-code-button {
  width: 100%;
  min-height: 40px;
  margin-top: 13px;
  border: 1px solid #b9d9c9;
  border-radius: 8px;
  background: #edf7f1;
  color: #245642;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}

.demo-notice {
  margin: 14px 0;
  color: #78877f;
  font-size: 10px;
  line-height: 1.6;
}

.full-width {
  width: 100%;
}

@media (max-width: 1100px) {
  .groups-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .request-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 650px) {
  .page-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .heading-actions {
    width: 100%;
  }

  .heading-actions .btn {
    flex: 1;
    padding: 0 8px;
  }

  .groups-grid,
  .request-grid {
    grid-template-columns: 1fr;
  }

  .group-toolbar {
    flex-direction: column;
  }

  .group-toolbar input,
  .group-toolbar select {
    width: 100%;
  }

  .empty-actions {
    flex-direction: column;
  }

  .section-heading {
    align-items: flex-start;
  }
}

@media (max-width: 380px) {
  .summary-grid {
    grid-template-columns: 1fr;
  }

  .heading-actions {
    flex-direction: column;
  }

  .group-statistics {
    flex-wrap: wrap;
  }

  .modal-card {
    padding: 22px 18px;
  }
}

.groups-page :deep(.app-page-header) {
  margin-bottom: 16px;
}

.groups-page :deep(.app-page-description) {
  font-size: 14px;
}

.summary-grid {
  gap: 10px;
  margin-bottom: 18px;
}

.summary-card {
  min-height: 112px;
  gap: 5px;
  padding: 14px;
}

.summary-card span {
  font-size: 13px;
}

.summary-card strong {
  font-size: 20px;
}

.summary-card small,
.section-heading p {
  font-size: 13px;
}

.requests-section,
.group-section {
  margin-bottom: 19px;
}

.group-section .section-heading {
  margin-bottom: 10px;
}

.group-section .section-heading h2 {
  font-size: 20px;
}

.groups-grid {
  gap: 12px;
}

.group-card {
  padding: 14px;
}

.card-header {
  margin-bottom: 9px;
}

.group-avatar {
  width: 32px;
  height: 32px;
  font-size: 15px;
}

.payment-status,
.position-label {
  font-size: 13px;
}

.group-details h3 {
  font-size: 16px;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.group-details p,
.balance-details span,
.group-statistics,
.contribution-heading,
.due-information,
.due-message,
.progress-heading,
.progress-section p,
.progress-section small,
.open-group-button,
.invite-code-button {
  font-size: 13px;
}

.balance-details {
  margin-top: 12px;
  padding-bottom: 10px;
}

.balance-details strong {
  font-size: 19px;
}

.group-statistics {
  margin: 9px 0;
}

.personal-contribution {
  padding: 10px;
}

.progress-section {
  margin-top: 11px;
}

.invite-code-button,
.open-group-button {
  min-height: 44px;
}

.open-group-button {
  margin-top: 11px;
}

.closed-groups-section {
  margin-top: 20px;
}

.closed-groups-grid {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 270px), 1fr));
  gap: 12px;
}

.closed-group-card {
  padding: 14px;
}

.closed-group-title h3 {
  font-size: 16px;
  overflow-wrap: anywhere;
}

.closed-group-title small,
.closed-status,
.closed-count,
.closed-group-balance,
.closed-group-card p {
  font-size: 13px;
}

.closed-group-balance {
  margin: 12px 0 8px;
}

</style>

<style>
.closed-groups-section { margin-top:30px; }
.closed-groups-section .section-heading { display:flex; align-items:center; justify-content:space-between; gap:14px; margin-bottom:14px; }
.closed-groups-section h2 { margin:5px 0; color:#203b33; font-size:20px; }
.closed-count,.closed-status { border-radius:20px; padding:6px 10px; background:#f0f2f0; color:#66736d; font-size:10px; font-weight:700; white-space:nowrap; }
.closed-groups-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(270px,1fr)); gap:14px; }
.closed-group-card { padding:18px; border:1px solid #e0e7e2; border-radius:13px; background:#fff; }
.closed-group-title { display:flex; align-items:center; gap:10px; }
.closed-group-title h3 { margin:0 0 4px; color:#243b31; font-size:14px; }
.closed-group-title small { color:#87938c; font-size:10px; }
.closed-group-title .closed-status { margin-left:auto; }
.closed-group-balance { display:flex; justify-content:space-between; gap:12px; margin:18px 0 10px; padding:12px; border-radius:9px; background:#f5f8f5; color:#64746a; font-size:11px; }
.closed-group-balance strong { color:#254c3c; }
.closed-group-card p { color:#78877f; font-size:11px; line-height:1.6; }
@media(max-width:600px) { .closed-groups-section .section-heading { align-items:flex-start; } }
</style>
