
<script setup lang="ts">
import GroupNavigation from '~/components/groups/GroupNavigation.vue'
import { useGroups } from '~/composables/useGroups'
import { useAuth } from '~/composables/useAuth'
import { useGroupWorkspace } from '~/composables/useGroupWorkspace'
import { useContributions } from '~/composables/useContributions'
import { computed, ref, watch } from 'vue'

const route = useRoute()

const { groups, selectedGroupId, isGroupMember } = useGroups()
const { currentUser } = useAuth()
const { transactions } = useGroupWorkspace()

const {
  contributionData,
  getOrCreateGroupData,
  getCurrentContributionPeriod,
  getMemberPaymentStatus
} = useContributions()

// GROUP SELECTION
const groupId = computed(() => {
  const rawId =
    route.params.id ??
    route.params.groupId ??
    route.query.groupId ??
    selectedGroupId.value

  const id = Number(rawId)

  return Number.isInteger(id) && id > 0 ? id : 0
})

const group = computed(() =>
  groups.value.find(item => item.id === groupId.value)
)

const hasAccess = computed(() =>
  Boolean(
    group.value &&
    currentUser.value &&
    isGroupMember(group.value, currentUser.value.id)
  )
)

const isGroupOwner = computed(() =>
  Boolean(
    group.value &&
    currentUser.value &&
    group.value.ownerId === currentUser.value.id
  )
)

// GROUP MEMBERS
const activeData = computed(() =>
  group.value
    ? contributionData.value[group.value.id] ?? null
    : null
)

const members = computed(() => activeData.value?.members ?? [])

const currentPeriod = computed(() => {
  if (!group.value) {
    return { key: '', dueDate: '', valid: false }
  }

  return getCurrentContributionPeriod(group.value)
})

// DATE HELPERS
function getToday() {
  const now = new Date()

  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function isValidDateOnly(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false

  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, month - 1, day)

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  )
}

// TRANSACTION LEDGER
const groupTransactions = computed(() =>
  transactions.value.filter(item =>
    item.groupId === groupId.value &&
    item.status === 'Completed'
  )
)

const contributionTransactions = computed(() =>
  groupTransactions.value.filter(
    item => item.type === 'Contribution'
  )
)

const withdrawalTransactions = computed(() =>
  groupTransactions.value.filter(
    item => item.type === 'Withdrawal'
  )
)

const totalContributions = computed(() =>
  contributionTransactions.value.reduce(
    (sum, item) => sum + Math.abs(Number(item.amount) || 0),
    0
  )
)

const totalWithdrawals = computed(() =>
  withdrawalTransactions.value.reduce(
    (sum, item) => sum + Math.abs(Number(item.amount) || 0),
    0
  )
)

const availableBalance = computed(() =>
  Math.max(
    0,
    Number(group.value?.openingBalance ?? 0) +
    totalContributions.value -
    totalWithdrawals.value
  )
)

// CURRENT PERIOD PAYMENTS
const currentPeriodTransactions = computed(() =>
  contributionTransactions.value.filter(transaction =>
    currentPeriod.value.valid &&
    transaction.periodKey === currentPeriod.value.key
  )
)

const currentPeriodCollected = computed(() =>
  currentPeriodTransactions.value.reduce(
    (sum, transaction) =>
      sum + Math.abs(Number(transaction.amount) || 0),
    0
  )
)

const paidCount = computed(() =>
  members.value.filter(member => member.status === 'Paid').length
)

const unpaidCount = computed(() =>
  members.value.filter(member => member.status === 'Unpaid').length
)

const overdueCount = computed(() =>
  members.value.filter(member => member.status === 'Overdue').length
)

const collectionProgress = computed(() =>
  members.value.length
    ? Math.round((paidCount.value / members.value.length) * 100)
    : 0
)

const expectedCollection = computed(() =>
  Number(group.value?.contributionAmount ?? 0) *
  members.value.length
)

const remainingCollection = computed(() =>
  Math.max(
    0,
    Number(group.value?.targetAmount ?? 0) -
    totalContributions.value
  )
)

// OWNER SETTINGS
const contributionTitle = ref('')
const contributionAmount = ref(0)
const dueDate = ref('')

const searchQuery = ref('')
const filterStatus = ref('All')

const isSaving = ref(false)
const message = ref('')
const messageType = ref<'success' | 'error'>('success')
const additionalContributionAmount = ref<number | null>(null)
const additionalContributionNote = ref('')
const showAdditionalConfirmation = ref(false)

const isValidAdditionalContribution = computed(() => {
  const amount = Number(additionalContributionAmount.value)
  return Number.isFinite(amount) && amount > 0 && amount <= 50000
})

// MESSAGE HANDLER
function showMessage(
  text: string,
  type: 'success' | 'error'
) {
  message.value = text
  messageType.value = type
}

// RECONCILE PAYMENT STATUSES
function reconcileMemberPayments() {
  if (!group.value) return

  const data = getOrCreateGroupData(group.value)

  for (const member of data.members) {
    member.status = getMemberPaymentStatus(
      group.value,
      member.id
    )
  }

  // Synchronize financial summaries with the ledger.
  group.value.collectedAmount = totalContributions.value
  group.value.balance = availableBalance.value
}

// INITIALIZE GROUP DATA
watch(
  group,
  selected => {
    if (!selected) return

    const data = getOrCreateGroupData(selected)

    contributionTitle.value = data.title
    contributionAmount.value = selected.contributionAmount
    dueDate.value = selected.dueDate

    reconcileMemberPayments()
    message.value = ''
  },
  { immediate: true }
)

// UPDATE WHEN TRANSACTIONS CHANGE
watch(
  () => transactions.value.map(item =>
    [
      item.id,
      item.groupId,
      item.type,
      item.memberId,
      item.amount,
      item.date,
      item.status,
      item.periodKey
    ].join(':')
  ).join('|'),
  () => reconcileMemberPayments()
)

// SEARCH AND FILTER
const filteredMembers = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()

  return members.value.filter(member => {
    const matchesSearch =
      !query ||
      member.name.toLowerCase().includes(query) ||
      String(member.id).includes(query)

    const matchesStatus =
      filterStatus.value === 'All' ||
      member.status === filterStatus.value

    return matchesSearch && matchesStatus
  })
})

// SAVE CONTRIBUTION SETTINGS
function saveSettings() {
  message.value = ''

  const selected = group.value

  if (!selected || !hasAccess.value || selected.status === 'Closed') {
    showMessage('Group not found or access denied.', 'error')
    return
  }

  if (!isGroupOwner.value) {
    showMessage(
      'Only the group owner can edit contribution settings.',
      'error'
    )
    return
  }

  const title = contributionTitle.value.trim()
  const amount = Number(contributionAmount.value)

  if (!title) {
    showMessage('Please enter a contribution title.', 'error')
    return
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    showMessage('Enter a valid contribution amount.', 'error')
    return
  }

  if (!isValidDateOnly(dueDate.value)) {
    showMessage('Please select a valid due date.', 'error')
    return
  }

  isSaving.value = true

  const data = getOrCreateGroupData(selected)

  data.title = title

  selected.contributionAmount = amount
  selected.dueDate = dueDate.value

  reconcileMemberPayments()

  isSaving.value = false

  showMessage(
    'Contribution settings saved successfully.',
    'success'
  )
}

// RESET SETTINGS
function cancelChanges() {
  if (!group.value) return

  const data = getOrCreateGroupData(group.value)

  contributionTitle.value = data.title
  contributionAmount.value = group.value.contributionAmount
  dueDate.value = group.value.dueDate

  message.value = ''
}

// RECORD OWN CONTRIBUTION
function payOwnContribution(memberId: number) {
  const selected = group.value
  const user = currentUser.value

  if (!selected || !user || !hasAccess.value || selected.status === 'Closed') {
    showMessage('Please log in and open a valid group.', 'error')
    return
  }

  if (memberId !== user.id) {
    showMessage(
      'You can only record your own contribution.',
      'error'
    )
    return
  }

  const member = members.value.find(item => item.id === memberId)

  if (!member) {
    showMessage('Member record not found.', 'error')
    return
  }

  if (member.status === 'Paid') {
    showMessage(
      'Your contribution for this period is already recorded.',
      'error'
    )
    return
  }

  const amount = Number(selected.contributionAmount)

  if (!Number.isFinite(amount) || amount <= 0) {
    showMessage(
      'The group owner has not set a valid contribution amount.',
      'error'
    )
    return
  }

  const period = getCurrentContributionPeriod(selected)

  if (!period.valid) {
    showMessage(
      'Please configure a valid contribution due date.',
      'error'
    )
    return
  }

  // PREVENT DUPLICATE PAYMENTS
  const alreadyRecorded = contributionTransactions.value.some(
    transaction => {
      if (transaction.memberId !== memberId) return false
      if (transaction.contributionKind === 'additional') return false

      if (selected.frequency === 'One-time') {
        return true
      }

      return transaction.periodKey === period.key
    }
  )

  if (alreadyRecorded) {
    reconcileMemberPayments()

    showMessage(
      'A payment for this contribution period already exists.',
      'error'
    )
    return
  }

  const paymentId = [
    'CONTRIB',
    selected.id,
    memberId,
    period.key
  ].join('-')

  if (transactions.value.some(item => item.id === paymentId)) {
    showMessage(
      'Duplicate payment detected. Please refresh the page.',
      'error'
    )
    return
  }

  // DEMO PAYMENT RECORD
  transactions.value.unshift({
    id: paymentId,
    groupId: selected.id,
    type: 'Contribution',
    memberId,
    memberName: user.name,
    amount,
    date: getToday(),
    description: contributionTitle.value.trim() ||
      'Group contribution',
    status: 'Completed',
    periodKey: period.key,
    contributionKind: 'scheduled'
  })

  member.status = 'Paid'
  member.reminderSent = false

  reconcileMemberPayments()

  showMessage(
    'Your demo contribution has been recorded successfully.',
    'success'
  )
}

function confirmAdditionalContribution() {
  const selected = group.value
  const user = currentUser.value
  const amount = Number(additionalContributionAmount.value)

  if (!selected || !user || !hasAccess.value || selected.status === 'Closed') {
    showMessage('Please log in and open a valid group.', 'error')
    return
  }

  if (!isValidAdditionalContribution.value) {
    showMessage('Enter an additional contribution between ₱0.01 and ₱50,000.00.', 'error')
    return
  }

  const transactionId = `ADDITIONAL-${selected.id}-${user.id}-${Date.now()}`
  if (transactions.value.some(item => item.id === transactionId)) {
    showMessage('This contribution was already recorded. Please try again.', 'error')
    return
  }

  transactions.value.unshift({
    id: transactionId,
    groupId: selected.id,
    type: 'Contribution',
    memberId: user.id,
    memberName: user.name,
    amount,
    date: getToday(),
    description: additionalContributionNote.value.trim() || 'Additional group contribution',
    status: 'Completed',
    contributionKind: 'additional'
  })

  showAdditionalConfirmation.value = false
  additionalContributionAmount.value = null
  additionalContributionNote.value = ''
  reconcileMemberPayments()
  showMessage('Your additional demo contribution has been recorded in the group ledger.', 'success')
}

// DEMO REMINDER
function sendReminder(memberId: number) {
  if (!isGroupOwner.value || group.value?.status === 'Closed') {
    showMessage(
      'Reminders are unavailable for this account or closed group.',
      'error'
    )
    return
  }

  const member = members.value.find(item => item.id === memberId)

  if (!member || member.status === 'Paid') return

  member.reminderSent = true

  showMessage(
    `Demo reminder marked as sent for ${member.name}.`,
    'success'
  )
}

// FORMATTING
function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(Number.isFinite(amount) ? amount : 0)
}

function formatDate(date: string) {
  if (!date) return 'Not set'

  if (!isValidDateOnly(date)) return date

  const [year, month, day] = date.split('-').map(Number)
  const parsed = new Date(year, month - 1, day)

  return parsed.toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase() ?? '')
    .join('')
}
</script>

<template>
  <main v-if="group && hasAccess" class="contributions-page">

    <!-- BREADCRUMB -->
    <div class="breadcrumb">
      <NuxtLink to="/groups">My Groups</NuxtLink>
      <span>/</span>
      <NuxtLink :to="`/groups/${group.id}`">
        {{ group.name }}
      </NuxtLink>
      <span>/</span>
      <span>Contributions</span>
    </div>
    <!-- PAGE HEADER -->
    <section class="page-header">
      <div>
        <h1>Group Contributions</h1>
        <p>
          Manage payment schedules and track member contributions
          for {{ group.name }}.
        </p>
      </div>

      <span class="role-badge">
        {{ isGroupOwner ? 'Group Owner' : 'Group Member' }}
      </span>
    </section>

    
    <GroupNavigation v-if="group" :group-id="group.id" active-tab="contributions" />

    <!-- FINANCIAL SUMMARY -->
    <section class="summary-grid">

      <article class="summary-card balance-card">
        <span>Available Group Balance</span>
        <strong>{{ formatCurrency(availableBalance) }}</strong>
        <small>Completed contributions less withdrawals</small>
      </article>

      <article class="summary-card">
        <span>Total Contributions</span>
        <strong>{{ formatCurrency(totalContributions) }}</strong>
        <small>Recorded completed contributions</small>
      </article>

      <article class="summary-card">
        <span>Members Paid</span>
        <strong>{{ paidCount }} / {{ members.length }}</strong>
        <small>Paid for the current contribution period</small>
      </article>

      <article class="summary-card">
        <span>Remaining Collection</span>
        <strong>{{ formatCurrency(remainingCollection) }}</strong>
        <small>Based on the configured collection target</small>
      </article>

    </section>

    <!-- PAYMENT PROGRESS -->
    <section class="content-card progress-card">
      <div class="section-heading">
        <div>
          <span class="eyebrow">COLLECTION OVERVIEW</span>
          <h2>Payment Progress</h2>
          <p>Track the number of members who have paid.</p>
        </div>

        <strong class="progress-number">
          {{ collectionProgress }}%
        </strong>
      </div>

      <div class="progress-track">
        <div
          class="progress-fill"
          :style="{ width: `${collectionProgress}%` }"
        ></div>
      </div>

      <div class="progress-labels">
        <span>{{ paidCount }} paid</span>
        <span>{{ unpaidCount }} unpaid</span>
        <span>{{ overdueCount }} overdue</span>
      </div>
    </section>

    <!-- CURRENT PAYMENT PERIOD -->
    <section class="period-card">
      <div>
        <span class="eyebrow">CURRENT PAYMENT PERIOD</span>
        <h2>{{ group.frequency }} Contribution</h2>
        <p>
          Due date:
          <strong>{{ formatDate(currentPeriod.dueDate) }}</strong>
        </p>
      </div>

      <div class="period-amount">
        <span>Amount per member</span>
        <strong>{{ formatCurrency(group.contributionAmount) }}</strong>
      </div>
    </section>

    <section v-if="currentUser && group.status !== 'Closed'" class="content-card additional-contribution-card">
      <div class="section-heading">
        <div>
          <h2>Make an Additional Contribution</h2>
          <p>Record an optional contribution outside the scheduled payment.</p>
        </div>
      </div>

      <form class="additional-contribution-form" @submit.prevent="showAdditionalConfirmation = true">
        <div class="form-group">
          <label for="additional-amount">Amount (₱)</label>
          <input
            id="additional-amount"
            v-model.number="additionalContributionAmount"
            type="number"
            min="0.01"
            max="50000"
            step="0.01"
            placeholder="0.00"
            required
          />
        </div>

        <div class="form-group">
          <label for="additional-note">Note <span>(optional)</span></label>
          <input
            id="additional-note"
            v-model="additionalContributionNote"
            type="text"
            maxlength="120"
            placeholder="What is this contribution for?"
          />
        </div>

        <button
          type="submit"
          class="primary-button"
          :disabled="!isValidAdditionalContribution"
        >
          Review Additional Contribution
        </button>
      </form>

      <p class="additional-contribution-note">
        This demo updates the group ledger only. It does not debit your personal wallet or change scheduled payment status.
      </p>
    </section>

    <!-- MAIN CONTENT -->
    <section class="main-grid">

      <!-- SETTINGS -->
      <article class="content-card settings-card">
        <div class="section-heading">
          <div>
            <span class="eyebrow">
              {{ isGroupOwner ? 'OWNER CONTROLS' : 'GROUP INFORMATION' }}
            </span>

            <h2>
              {{ isGroupOwner
                ? 'Contribution Settings'
                : 'Contribution Details'
              }}
            </h2>

            <p>
              {{ isGroupOwner
                ? 'Manage the contribution amount and schedule.'
                : 'View the contribution details set by your owner.'
              }}
            </p>
          </div>
        </div>

        <form v-if="isGroupOwner && group.status !== 'Closed'" @submit.prevent="saveSettings">

          <div class="form-group">
            <label for="title">Contribution Title</label>
            <input
              id="title"
              v-model="contributionTitle"
              type="text"
              maxlength="80"
              placeholder="Example: Project Materials Fund"
              required
            />
          </div>

          <div class="form-group">
            <label for="amount">Amount per Member (₱)</label>
            <input
              id="amount"
              v-model.number="contributionAmount"
              type="number"
              min="0.01"
              step="0.01"
              required
            />
          </div>

          <div class="form-group">
            <label>Contribution Frequency</label>
            <input :value="group.frequency" readonly />
            <small>Frequency is configured when the group is created.</small>
          </div>

          <div class="form-group">
            <label for="dueDate">First Contribution Due Date</label>
            <input
              id="dueDate"
              v-model="dueDate"
              type="date"
              required
            />
          </div>

          <div v-if="message" class="feedback" :class="messageType">
            {{ message }}
          </div>

          <div class="form-actions">
            <button
              type="button"
              class="secondary-button"
              @click="cancelChanges"
            >
              Reset
            </button>

            <button
              type="submit"
              class="primary-button"
              :disabled="isSaving"
            >
              {{ isSaving ? 'Saving...' : 'Save Settings' }}
            </button>
          </div>

        </form>

        <!-- MEMBER VIEW -->
        <div v-else class="readonly-details">

          <div>
            <span>Contribution Title</span>
            <strong>
              {{ activeData?.title || 'Untitled contribution' }}
            </strong>
          </div>

          <div>
            <span>Amount per Member</span>
            <strong>{{ formatCurrency(group.contributionAmount) }}</strong>
          </div>

          <div>
            <span>Frequency</span>
            <strong>{{ group.frequency }}</strong>
          </div>

          <div>
            <span>Current Due Date</span>
            <strong>{{ formatDate(currentPeriod.dueDate) }}</strong>
          </div>

          <p>
            Contribution settings are managed by the group owner.
          </p>

        </div>
      </article>

      <!-- MEMBER PAYMENTS -->
      <article class="content-card members-card">

        <div class="section-heading">
          <div>
            <span class="eyebrow">PAYMENT TRACKING</span>
            <h2>Member Contributions</h2>
            <p>Review each member's payment status.</p>
          </div>
        </div>

        <div class="toolbar">
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Search member..."
            aria-label="Search members"
          />

          <select
            v-model="filterStatus"
            aria-label="Filter payment status"
          >
            <option value="All">All Statuses</option>
            <option value="Paid">Paid</option>
            <option value="Unpaid">Unpaid</option>
            <option value="Overdue">Overdue</option>
          </select>
        </div>

        <div v-if="filteredMembers.length" class="member-list">

          <div
            v-for="member in filteredMembers"
            :key="member.id"
            class="member-row"
          >

            <div class="member-avatar">
              {{ getInitials(member.name) }}
            </div>

            <div class="member-info">
              <strong>{{ member.name }}</strong>

              <small>
                {{ member.id === group.ownerId
                  ? 'Group Owner'
                  : 'Group Member'
                }}

                <span v-if="member.id === currentUser?.id">
                  · You
                </span>
              </small>
            </div>

            <div class="member-payment">
              <strong>
                {{ formatCurrency(group.contributionAmount) }}
              </strong>

              <span
                class="status"
                :class="member.status.toLowerCase()"
              >
                {{ member.status }}
              </span>
            </div>

            <div class="member-actions">

              <button
                v-if="
                  member.id === currentUser?.id &&
                  member.status !== 'Paid' &&
                  group.status !== 'Closed'
                "
                type="button"
                class="pay-button"
                @click="payOwnContribution(member.id)"
              >
                Record Payment
              </button>

              <button
                v-else-if="
                  isGroupOwner &&
                  member.status !== 'Paid' &&
                  group.status !== 'Closed'
                "
                type="button"
                class="reminder-button"
                :disabled="member.reminderSent"
                @click="sendReminder(member.id)"
              >
                {{
                  member.reminderSent
                    ? 'Reminder Sent'
                    : 'Send Reminder'
                }}
              </button>

              <span v-else class="no-action">—</span>

            </div>
          </div>

        </div>

        <div v-else class="empty-state">
          <h3>No members found</h3>
          <p>Try changing your search or payment filter.</p>
        </div>

        <div
          v-if="message && !isGroupOwner"
          class="feedback"
          :class="messageType"
        >
          {{ message }}
        </div>

      </article>
    </section>

    <!-- TRANSACTION HISTORY -->
    <section class="content-card transaction-card">

      <div class="section-heading">
        <div>
          <h2>Contribution Transaction History</h2>
          <p>Completed contribution transactions for this group.</p>
        </div>

        <NuxtLink
          :to="`/groups/${group.id}/transactions`"
          class="view-link"
        >
          View Transactions →
        </NuxtLink>
      </div>

      <div
        v-if="contributionTransactions.length"
        class="transaction-list"
      >

        <div
          v-for="transaction in [...contributionTransactions].sort(
            (a, b) => b.date.localeCompare(a.date)
          )"
          :key="transaction.id"
          class="transaction-row"
        >

          <div>
            <strong>{{ transaction.memberName }}</strong>
            <small>{{ transaction.description }}</small>
            <small>{{ formatDate(transaction.date) }}</small>

            <small v-if="transaction.contributionKind === 'additional'">
              Additional contribution · does not change scheduled dues
            </small>
            <small v-else-if="transaction.periodKey">
              Payment period: {{ transaction.periodKey }}
            </small>
          </div>

          <strong class="transaction-amount">
            +{{ formatCurrency(transaction.amount) }}
          </strong>

        </div>

      </div>

      <div v-else class="empty-state">
        <h3>No contribution transactions yet</h3>
        <p>Completed contributions will appear here.</p>
      </div>

    </section>

    <p class="disclaimer">
      Academic demonstration only. Recording a contribution updates
      frontend mock records; it does not transfer real money or verify
      an actual bank payment. Reminder actions are also demonstrations.
    </p>

    <div
      v-if="showAdditionalConfirmation"
      class="additional-modal-overlay"
      @click.self="showAdditionalConfirmation = false"
    >
      <section
        class="additional-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="additional-confirmation-title"
      >
        <h2 id="additional-confirmation-title">Confirm Additional Contribution</h2>
        <p>Review this mock contribution before adding it to the group ledger.</p>
        <dl>
          <div>
            <dt>Group</dt>
            <dd>{{ group.name }}</dd>
          </div>
          <div>
            <dt>Amount</dt>
            <dd>{{ formatCurrency(Number(additionalContributionAmount)) }}</dd>
          </div>
          <div v-if="additionalContributionNote.trim()">
            <dt>Note</dt>
            <dd>{{ additionalContributionNote.trim() }}</dd>
          </div>
        </dl>
        <p class="additional-modal-notice">
          This will not withdraw funds from your personal wallet, and it will not mark scheduled dues as paid.
        </p>
        <div class="additional-modal-actions">
          <button
            type="button"
            class="secondary-button"
            @click="showAdditionalConfirmation = false"
          >
            Go Back
          </button>
          <button
            type="button"
            class="primary-button"
            @click="confirmAdditionalContribution"
          >
            Confirm Contribution
          </button>
        </div>
      </section>
    </div>

  </main>

  <!-- GROUP NOT AVAILABLE -->
  <main v-else class="not-found">
    <h1>Group Not Available</h1>

    <p>
      This group does not exist, is closed, or you are not a member.
    </p>

    <NuxtLink to="/groups" class="primary-button">
      Return to My Groups
    </NuxtLink>
  </main>
</template>

<style scoped>
.contributions-page {
  width: 100%;
  color: #263a33;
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

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
  margin-bottom: 20px;
}

.page-header h1 {
  margin: 6px 0;
  color: #203b33;
  font-size: 23px;
}

.page-header p {
  margin: 0;
  color: #829087;
  font-size: 11px;
  line-height: 1.5;
}

.eyebrow {
  color: #428d75;
  font-size: 9px;
  font-weight: 750;
  letter-spacing: 1px;
}

.role-badge {
  padding: 7px 11px;
  border-radius: 20px;
  background: #e3f5e9;
  color: #28774e;
  font-size: 10px;
  font-weight: 700;
  white-space: nowrap;
}

.group-nav {
  display: flex;
  gap: 5px;
  overflow-x: auto;
  margin-bottom: 18px;
  padding: 5px;
  border: 1px solid #e3eae6;
  border-radius: 9px;
  background: white;
}

.group-nav a {
  padding: 9px 12px;
  border-radius: 7px;
  color: #718078;
  font-size: 10px;
  font-weight: 650;
  text-decoration: none;
  white-space: nowrap;
}

.group-nav a:hover {
  background: #f2f7f3;
  color: #285a43;
}

.group-nav a.active {
  background: #193b30;
  color: white;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.summary-card {
  min-width: 0;
  padding: 16px;
  border: 1px solid #e3eae6;
  border-radius: 10px;
  background: white;
}

.summary-card span {
  display: block;
  color: #78877f;
  font-size: 10px;
}

.summary-card strong {
  display: block;
  margin: 10px 0 5px;
  color: #203a32;
  font-size: 19px;
  overflow-wrap: anywhere;
}

.summary-card small {
  color: #89958e;
  font-size: 9px;
  line-height: 1.5;
}

.balance-card {
  background: #193b30;
  border-color: #193b30;
}

.balance-card span,
.balance-card small {
  color: #c2d8cc;
}

.balance-card strong {
  color: white;
}

.content-card {
  min-width: 0;
  padding: 18px;
  border: 1px solid #e3eae6;
  border-radius: 11px;
  background: white;
}

.progress-card {
  margin-top: 15px;
}

.section-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.section-heading h2 {
  margin: 5px 0;
  color: #263a33;
  font-size: 15px;
}

.section-heading p {
  margin: 0;
  color: #89958e;
  font-size: 10px;
  line-height: 1.5;
}

.progress-number {
  color: #28774e;
  font-size: 21px;
}

.progress-track {
  height: 10px;
  overflow: hidden;
  border-radius: 20px;
  background: #e8eeea;
}

.progress-fill {
  height: 100%;
  border-radius: 20px;
  background: #49977f;
  transition: width .3s ease;
}

.progress-labels {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 10px;
  margin-top: 10px;
  color: #89958e;
  font-size: 10px;
}

.period-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
  margin-top: 15px;
  padding: 19px;
  border: 1px solid #dcebe2;
  border-radius: 11px;
  background: #f0f7f2;
}

.period-card h2 {
  margin: 6px 0;
  color: #203b33;
  font-size: 17px;
}

.period-card p,
.period-amount span {
  color: #78877f;
  font-size: 11px;
}

.period-card p {
  margin: 0;
}

.period-card p strong {
  color: #285a43;
}

.period-amount {
  display: flex;
  flex-direction: column;
  gap: 7px;
  text-align: right;
}

.period-amount strong {
  color: #193b30;
  font-size: 20px;
}

.main-grid {
  display: grid;
  grid-template-columns: minmax(260px, .75fr) minmax(0, 1.25fr);
  grid-auto-rows: minmax(0, 1fr);
  align-items: stretch;
  gap: 15px;
  margin-top: 15px;
}

.members-card {
  display: flex;
  min-height: 0;
  flex-direction: column;
}

.members-card .section-heading,
.members-card .toolbar {
  flex-shrink: 0;
}

.form-group {
  margin-bottom: 14px;
}

.form-group label {
  display: block;
  margin-bottom: 6px;
  color: #344a40;
  font-size: 10px;
  font-weight: 650;
}

.form-group input {
  width: 100%;
  min-height: 39px;
  padding: 0 10px;
  border: 1px solid #dfe7e1;
  border-radius: 7px;
  outline: none;
  background: white;
  color: #344a40;
  font: inherit;
  font-size: 11px;
}

.form-group input:focus {
  border-color: #49977f;
  box-shadow: 0 0 0 3px #e8f4ed;
}

.form-group input[readonly] {
  background: #f4f7f5;
  color: #89958e;
}

.form-group small {
  display: block;
  margin-top: 5px;
  color: #89958e;
  font-size: 9px;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 17px;
}

.primary-button,
.secondary-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 37px;
  padding: 0 13px;
  border-radius: 7px;
  font-size: 10px;
  font-weight: 700;
  text-decoration: none;
  cursor: pointer;
}

.primary-button {
  border: 1px solid #193b30;
  background: #193b30;
  color: white;
}

.secondary-button {
  border: 1px solid #dfe7e1;
  background: white;
  color: #344a40;
}

.primary-button:disabled {
  opacity: .6;
  cursor: wait;
}

.readonly-details {
  display: flex;
  flex-direction: column;
  gap: 13px;
}

.readonly-details div {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding-bottom: 11px;
  border-bottom: 1px solid #edf0ee;
}

.readonly-details span {
  color: #89958e;
  font-size: 10px;
}

.readonly-details strong {
  color: #344a40;
  font-size: 12px;
}

.readonly-details p {
  padding: 11px;
  border-radius: 7px;
  background: #f2f7f3;
  color: #60766a;
  font-size: 10px;
  line-height: 1.6;
}

.feedback {
  margin-top: 12px;
  padding: 10px;
  border-radius: 7px;
  font-size: 10px;
  line-height: 1.5;
}

.feedback.success {
  background: #e5f5eb;
  color: #28774e;
}

.feedback.error {
  background: #fdebea;
  color: #b33c36;
}

.toolbar {
  display: flex;
  gap: 9px;
  margin-bottom: 14px;
}

.toolbar input,
.toolbar select {
  min-width: 0;
  min-height: 38px;
  padding: 0 10px;
  border: 1px solid #dfe7e1;
  border-radius: 7px;
  background: white;
  color: #344a40;
  font-size: 10px;
}

.toolbar input {
  flex: 1;
}

.toolbar select {
  width: 135px;
}

.member-list,
.transaction-list {
  display: flex;
  flex-direction: column;
}

.members-card .member-list {
  min-height: 0;
  max-height: 360px;
  flex: 1 1 auto;
  overflow-y: auto;
  scrollbar-width: none;
  -ms-overflow-style: none;
  -webkit-overflow-scrolling: touch;
}

.members-card .member-list::-webkit-scrollbar {
  display: none;
}

.member-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 0;
  border-bottom: 1px solid #edf0ee;
}

.member-row:last-child {
  border-bottom: none;
}

.member-avatar {
  width: 37px;
  height: 37px;
  display: grid;
  flex-shrink: 0;
  place-items: center;
  border-radius: 50%;
  background: #e3f5ed;
  color: #286047;
  font-size: 11px;
  font-weight: 750;
}

.member-info {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.member-info strong {
  color: #344a40;
  font-size: 10px;
}

.member-info small {
  color: #89958e;
  font-size: 9px;
}

.member-payment {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 5px;
}

.member-payment > strong {
  color: #344a40;
  font-size: 10px;
  white-space: nowrap;
}

.status {
  padding: 4px 8px;
  border-radius: 20px;
  font-size: 9px;
  font-weight: 700;
}

.status.paid {
  background: #e3f5e9;
  color: #28774e;
}

.status.unpaid {
  background: #fff2d9;
  color: #a66b0c;
}

.status.overdue {
  background: #fdebea;
  color: #b33c36;
}

.member-actions {
  min-width: 100px;
  text-align: right;
}

.pay-button,
.reminder-button {
  padding: 7px 9px;
  border: none;
  border-radius: 6px;
  background: #193b30;
  color: white;
  font-size: 9px;
  font-weight: 650;
  cursor: pointer;
}

.reminder-button {
  background: #eef5f0;
  color: #39745b;
}

.reminder-button:disabled {
  opacity: .55;
  cursor: default;
}

.no-action {
  color: #a0aaa4;
}

.empty-state {
  padding: 28px 10px;
  text-align: center;
}

.empty-state h3 {
  color: #344a40;
  font-size: 13px;
}

.empty-state p {
  color: #89958e;
  font-size: 10px;
}

.transaction-card {
  margin-top: 15px;
}

.view-link {
  color: #39745b;
  font-size: 10px;
  font-weight: 700;
  text-decoration: none;
  white-space: nowrap;
}

.transaction-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 13px 0;
  border-bottom: 1px solid #edf0ee;
}

.transaction-row:last-child {
  border-bottom: none;
}

.transaction-row > div {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.transaction-row > div strong {
  color: #344a40;
  font-size: 11px;
}

.transaction-row small {
  color: #89958e;
  font-size: 9px;
}

.transaction-amount {
  color: #28774e;
  font-size: 11px;
  white-space: nowrap;
}

.disclaimer {
  margin-top: 16px;
  color: #89958e;
  font-size: 10px;
  line-height: 1.6;
}

.not-found {
  padding: 60px 20px;
  border: 1px solid #e3eae6;
  border-radius: 12px;
  background: white;
  text-align: center;
}

.not-found h1 {
  color: #203b33;
  font-size: 20px;
}

.not-found p {
  margin-bottom: 18px;
  color: #78877f;
  font-size: 11px;
}

.group-nav a:focus-visible,
.primary-button:focus-visible,
.secondary-button:focus-visible,
.pay-button:focus-visible,
.reminder-button:focus-visible,
.view-link:focus-visible {
  outline: 3px solid #8bc6ad;
  outline-offset: 3px;
}

@media (max-width: 1050px) {
  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .main-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 600px) {
  .page-header {
    align-items: flex-start;
    flex-direction: column;
  }

  .group-nav {
    gap: 2px;
  }

  .group-nav a {
    padding: 9px;
    font-size: 9px;
  }

  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  .summary-card {
    padding: 12px;
  }

  .summary-card strong {
    font-size: 16px;
  }

  .content-card {
    padding: 13px;
  }

  .period-card {
    align-items: flex-start;
    flex-direction: column;
  }

  .period-amount {
    text-align: left;
  }

  .member-row {
    flex-wrap: wrap;
  }

  .member-info {
    flex-basis: calc(100% - 55px);
  }

  .member-payment {
    margin-left: 47px;
  }

  .member-actions {
    margin-left: auto;
  }

  .toolbar {
    flex-direction: column;
  }

  .toolbar select {
    width: 100%;
  }

  .transaction-row {
    align-items: flex-start;
  }

  .transaction-amount {
    white-space: normal;
    text-align: right;
  }
}

@media (max-width: 380px) {
  .summary-grid {
    grid-template-columns: 1fr;
  }

  .form-actions {
    flex-direction: column-reverse;
  }

  .form-actions button {
    width: 100%;
  }

  .member-actions {
    min-width: 0;
  }
}

.breadcrumb {
  font-size: 13px;
}

.page-header h1 {
  font-size: 22px;
}

.page-header p,
.section-heading p,
.period-card p,
.period-amount span,
.summary-card small,
.readonly-details p,
.feedback,
.empty-state p,
.disclaimer,
.additional-contribution-note {
  font-size: 14px;
}

.eyebrow,
.role-badge,
.summary-card span,
.progress-labels,
.form-group small,
.readonly-details span,
.toolbar input,
.toolbar select,
.member-info small,
.member-actions button,
.empty-state h3,
.view-link,
.not-found p {
  font-size: 13px;
}

.group-nav a,
.form-group label,
.form-group input,
.primary-button,
.secondary-button,
.readonly-details strong,
.member-info strong,
.member-payment > strong,
.transaction-row > div strong,
.transaction-amount {
  font-size: 14px;
}

.summary-card strong,
.section-heading h2 {
  font-size: 18px;
}

.form-group input {
  min-height: 46px;
}

.primary-button,
.secondary-button {
  min-height: 44px;
}

.additional-contribution-card {
  margin-top: 15px;
}

.additional-contribution-form {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr) auto;
  align-items: end;
  gap: 12px;
}

.additional-contribution-form .form-group {
  margin-bottom: 0;
}

.additional-contribution-form label span {
  color: #78877f;
  font-weight: 400;
}

.additional-contribution-note {
  margin: 14px 0 0;
  color: #718078;
  line-height: 1.5;
}

.additional-modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 300;
  display: grid;
  place-items: center;
  padding: 20px;
  background: rgba(20, 42, 34, .5);
}

.additional-modal {
  width: min(100%, 480px);
  padding: 24px;
  border: 1px solid #e3eae6;
  border-radius: 14px;
  background: #fff;
  box-shadow: 0 15px 50px rgba(0, 0, 0, .15);
}

.additional-modal h2 {
  margin: 0 0 8px;
  color: #203b33;
  font-size: 22px;
}

.additional-modal > p,
.additional-modal dt,
.additional-modal dd {
  font-size: 14px;
  line-height: 1.5;
}

.additional-modal > p {
  color: #718078;
}

.additional-modal dl {
  margin: 18px 0;
  padding: 14px;
  border-radius: 9px;
  background: #f5f8f6;
}

.additional-modal dl div {
  display: flex;
  justify-content: space-between;
  gap: 14px;
  padding: 7px 0;
}

.additional-modal dt {
  color: #718078;
}

.additional-modal dd {
  margin: 0;
  color: #263a33;
  font-weight: 650;
  text-align: right;
  overflow-wrap: anywhere;
}

.additional-modal .additional-modal-notice {
  padding: 11px;
  border-radius: 7px;
  background: #f0f7f2;
}

.additional-modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 9px;
  margin-top: 18px;
}

@media (max-width: 700px) {
  .additional-contribution-form {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 480px) {
  .additional-modal-actions {
    flex-direction: column-reverse;
  }

  .additional-modal-actions button {
    width: 100%;
  }
}
</style>
