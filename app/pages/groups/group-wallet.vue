
<script setup lang="ts">
import { computed } from 'vue'
import GroupNavigation from '~/components/groups/GroupNavigation.vue'
import { useGroups } from '~/composables/useGroups'
import { useAuth } from '~/composables/useAuth'
import { useContributions } from '~/composables/useContributions'
import { useGroupWorkspace } from '~/composables/useGroupWorkspace'

const route = useRoute()
const router = useRouter()

const {
  groups,
  selectedGroupId,
  getUserGroupsIncludingClosed
} = useGroups()

const { currentUser } = useAuth()

const {
  getMemberPaymentStatus,
  getCurrentContributionPeriod
} = useContributions()

const {
  transactions,
  totalContributions,
  totalWithdrawals,
  getGroupBalance
} = useGroupWorkspace()

// Only groups where the current user is an owner or approved member.
const accessibleGroups = computed(() => {
  if (!currentUser.value) return []

  return getUserGroupsIncludingClosed(currentUser.value.id)
})

// Never use the unrestricted selectedGroup fallback.
const currentGroup = computed(() => {
  const available = accessibleGroups.value

  if (!available.length) return null

  const requestedGroupId = Number(route.query.groupId)
  const requestedGroup = Number.isInteger(requestedGroupId)
    ? available.find(group => group.id === requestedGroupId)
    : undefined

  return requestedGroup
    ?? available.find(group => group.id === selectedGroupId.value)
    ?? available[0]
    ?? null
})

// Change group only when it belongs to the current user.
function handleGroupChange(event: Event) {
  const target = event.target as HTMLSelectElement
  const groupId = Number(target.value)

  const authorized = accessibleGroups.value.find(
    group => group.id === groupId
  )

  if (!authorized) return

  selectedGroupId.value = authorized.id
  router.replace({ query: { ...route.query, groupId: String(authorized.id) } })
}

const availableBalance = computed(() =>
  currentGroup.value
    ? getGroupBalance(currentGroup.value.id)
    : 0
)

const groupTransactions = computed(() => {
  if (!currentGroup.value) return []

  return transactions.value
    .filter(
      item => item.groupId === currentGroup.value!.id
    )
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date))
})

const collectedAmount = computed(() => {
  if (!currentGroup.value) return 0

  return groupTransactions.value
    .filter(
      item =>
        item.type === 'Contribution' &&
        item.status === 'Completed'
    )
    .reduce(
      (sum, item) =>
        sum + Math.abs(Number(item.amount) || 0),
      0
    )
})

const contributionTotal = computed(() =>
  currentGroup.value
    ? totalContributions(currentGroup.value.id)
    : 0
)

const withdrawalTotal = computed(() =>
  currentGroup.value
    ? totalWithdrawals(currentGroup.value.id)
    : 0
)

const netTransactionTotal = computed(
  () => contributionTotal.value - withdrawalTotal.value
)

const progressPercentage = computed(() => {
  const group = currentGroup.value

  if (!group || group.targetAmount <= 0) return 0

  return Math.min(
    100,
    Math.max(
      0,
      (collectedAmount.value / group.targetAmount) * 100
    )
  )
})

const remainingContribution = computed(() => {
  if (!currentGroup.value) return 0

  return Math.max(
    0,
    currentGroup.value.targetAmount - collectedAmount.value
  )
})


const currentPeriod = computed(() => {
  if (!currentGroup.value) return null

  return getCurrentContributionPeriod(currentGroup.value)
})

const isOverdue = computed(() => {
  if (!currentGroup.value || !currentUser.value) {
    return false
  }

  return getMemberPaymentStatus(
    currentGroup.value,
    currentUser.value.id
  ) === 'Overdue'
})

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 2
  }).format(Number.isFinite(value) ? value : 0)
}

function formatDate(value: string) {
  if (!value) return 'Not available'

  const date = new Date(`${value}T00:00:00`)

  if (Number.isNaN(date.getTime())) return value

  return new Intl.DateTimeFormat('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }).format(date)
}

const dueDateLabel = computed(() =>
  currentPeriod.value?.valid
    ? formatDate(currentPeriod.value.dueDate)
    : 'Not set'
)

</script>

<template>
  <main class="group-wallet-page">

    <!-- NO LOGIN -->
    <section v-if="!currentUser" class="empty-state">
      <h2>Login Required</h2>
      <p>Please log in to access your group wallet.</p>
      <NuxtLink to="/login" class="primary-button">
        Log In
      </NuxtLink>
    </section>

    <!-- NO APPROVED MEMBERSHIP -->
    <section
      v-else-if="accessibleGroups.length === 0"
      class="empty-state"
    >
      <div class="empty-icon">♧</div>
      <h2>No Group Wallet Available</h2>
      <p>
        You are not currently an approved member of any group.
        Join a group and wait for the Group Owner to approve
        your membership request.
      </p>
      <NuxtLink to="/groups" class="primary-button">
        Go to My Groups
      </NuxtLink>
    </section>

    <!-- AUTHORIZED GROUP WALLET -->
    <template v-else-if="currentGroup">

      <div class="breadcrumb group-wallet-breadcrumb">
        <NuxtLink to="/groups">My Groups</NuxtLink>
        <span>/</span>
        <span>{{ currentGroup.name }}</span>
        <span>/</span>
        <span>Wallet</span>
      </div>

      <section class="page-heading">
        <div>
          <span class="eyebrow">NEXUSBANK / GROUP FUNDS</span>
          <h1>Group Wallet</h1>
          <p>
            Monitor your group's available funds, contributions,
            withdrawals, and financial activity.
          </p>
        </div>

        <NuxtLink to="/groups" class="back-link">
          ← Back to My Groups
        </NuxtLink>
      </section>

      <GroupNavigation :group-id="currentGroup.id" active-tab="wallet" />
      <div v-if="currentGroup.status === 'Closed'" class="closed-wallet-notice">
        <strong>Closed group · Read-only access</strong>
        <span>Historical wallet information is available for review.</span>
      </div>

      <!-- GROUP SELECTOR -->
      <section class="group-selector-card">
        <div class="group-identity">
          <div class="group-avatar">
            {{ currentGroup.initial }}
          </div>

          <div>
            <span class="section-label">CURRENT GROUP</span>
            <h2>{{ currentGroup.name }}</h2>
            <p>Owned by {{ currentGroup.owner }}</p>
          </div>
        </div>

        <div class="selector-control">
          <label for="group-selector">Switch group</label>

          <select
            id="group-selector"
            :value="currentGroup.id"
            @change="handleGroupChange"
          >
            <option
              v-for="group in accessibleGroups"
              :key="group.id"
              :value="group.id"
            >
              {{ group.name }}
            </option>
          </select>
        </div>
      </section>

      <!-- MAIN BALANCE -->
      <section class="balance-card">
        <div class="balance-top">
          <div>
            <span class="balance-label">
              AVAILABLE GROUP BALANCE
            </span>

            <h2>{{ formatCurrency(availableBalance) }}</h2>

            <p>
              Current available funds in your group's wallet.
            </p>
          </div>

          <div class="balance-icon">₱</div>
        </div>

        <div class="balance-footer">
          <span>
            <span class="footer-dot"></span>
            {{ currentGroup.members }} group members
          </span>

          <span>
            {{ currentGroup.frequency }} contributions
          </span>

          <span :class="{ overdue: isOverdue }">
            Due: {{ dueDateLabel }}
          </span>
        </div>
      </section>

      <!-- FINANCIAL SUMMARY -->
      <section class="overview-grid">

        <article class="overview-card">
          <div class="metric-icon green">↓</div>
          <span class="overview-label">TOTAL CONTRIBUTIONS</span>
          <strong>{{ formatCurrency(contributionTotal) }}</strong>
          <p>Recorded contribution transactions.</p>
        </article>

        <article class="overview-card">
          <div class="metric-icon red">↑</div>
          <span class="overview-label">TOTAL WITHDRAWALS</span>
          <strong>{{ formatCurrency(withdrawalTotal) }}</strong>
          <p>Recorded completed withdrawals.</p>
        </article>

        <article class="overview-card">
          <div class="metric-icon purple">₱</div>
          <span class="overview-label">NET TRANSACTION TOTAL</span>
          <strong>{{ formatCurrency(netTransactionTotal) }}</strong>
          <p>Contributions minus withdrawals.</p>
        </article>

        <article class="overview-card">
          <div class="metric-icon orange">◎</div>
          <span class="overview-label">REMAINING COLLECTION</span>
          <strong>{{ formatCurrency(remainingContribution) }}</strong>
          <p>Amount needed to reach the target.</p>
        </article>

      </section>

      <!-- COLLECTION PROGRESS -->
      <section class="content-card">
        <div class="section-heading">
          <div>
            <span class="section-label">FUND COLLECTION</span>
            <h2>Contribution Progress</h2>
            <p>Track how much your group has collected.</p>
          </div>

          <span
            class="progress-badge"
            :class="{ completed: progressPercentage >= 100 }"
          >
            {{ Math.round(progressPercentage) }}%
          </span>
        </div>

        <div class="progress-values">
          <strong>{{ formatCurrency(collectedAmount) }}</strong>
          <span>
            of {{ formatCurrency(currentGroup.targetAmount) }}
          </span>
        </div>

        <div
          class="progress-track"
          role="progressbar"
          :aria-valuenow="Math.round(progressPercentage)"
          aria-valuemin="0"
          aria-valuemax="100"
        >
          <div
            class="progress-fill"
            :style="{ width: `${progressPercentage}%` }"
          ></div>
        </div>

        <div class="progress-footer">
          <span>{{ currentGroup.frequency }} contributions</span>
          <strong>
            {{ formatCurrency(currentGroup.contributionAmount) }}
            per member
          </strong>
        </div>
      </section>

      <!-- TRANSACTION HISTORY -->
      <section class="content-card">
        <div class="section-heading">
          <div>
            <span class="section-label">FINANCIAL ACTIVITY</span>
            <h2>Transaction History</h2>
            <p>
              View the financial activity of this group.
            </p>
          </div>

          <NuxtLink :to="`/groups/${currentGroup.id}/transactions`" class="view-link">
            View all →
          </NuxtLink>
        </div>

        <div
          v-if="groupTransactions.length"
          class="transaction-list"
        >
          <article
            v-for="transaction in groupTransactions"
            :key="transaction.id"
            class="transaction-row"
          >
            <div
              class="transaction-icon"
              :class="transaction.type.toLowerCase()"
            >
              {{ transaction.type === 'Contribution' ? '↓' : '↑' }}
            </div>

            <div class="transaction-main">
              <strong>{{ transaction.description }}</strong>

              <span>
                {{ transaction.memberName }}
                · {{ formatDate(transaction.date) }}
              </span>

              <small>{{ transaction.id }}</small>
            </div>

            <div
              class="transaction-amount"
              :class="transaction.type.toLowerCase()"
            >
              <strong>
                {{ transaction.type === 'Contribution' ? '+' : '−' }}
                {{ formatCurrency(transaction.amount) }}
              </strong>

              <span>{{ transaction.status || 'Recorded' }}</span>
            </div>
          </article>
        </div>

        <div v-else class="empty-transactions">
          <div class="empty-transaction-icon">▤</div>
          <h3>No Transactions Yet</h3>
          <p>
            Group contributions and completed withdrawals
            will appear here.
          </p>
        </div>
      </section>

      <!-- GROUP INFORMATION -->
      <section class="content-card">
        <div class="section-heading">
          <div>
            <span class="section-label">GROUP INFORMATION</span>
            <h2>Wallet Details</h2>
          </div>
        </div>

        <div class="details-grid">
          <div class="detail-item">
            <span>Group name</span>
            <strong>{{ currentGroup.name }}</strong>
          </div>

          <div class="detail-item">
            <span>Group owner</span>
            <strong>{{ currentGroup.owner }}</strong>
          </div>

          <div class="detail-item">
            <span>Total members</span>
            <strong>{{ currentGroup.members }} members</strong>
          </div>

          <div class="detail-item">
            <span>Contribution frequency</span>
            <strong>{{ currentGroup.frequency }}</strong>
          </div>

          <div class="detail-item">
            <span>Contribution amount</span>
            <strong>
              {{ formatCurrency(currentGroup.contributionAmount) }}
            </strong>
          </div>

          <div class="detail-item">
            <span>Contribution due date</span>
            <strong>{{ dueDateLabel }}</strong>
          </div>

          <div class="detail-item">
            <span>Group status</span>
            <strong
              class="status-pill"
              :class="(currentGroup.status || 'Active').toLowerCase()"
            >
              {{ currentGroup.status || 'Active' }}
            </strong>
          </div>
        </div>
      </section>

      <!-- QUICK ACTIONS -->
      <section v-if="currentGroup.status !== 'Closed'" class="quick-links">
        <div>
          <span class="section-label">QUICK ACTIONS</span>
          <h2>Manage Group Finances</h2>
          <p>
            Access your group's contribution and withdrawal features.
          </p>
        </div>

        <div class="quick-link-actions">
          <NuxtLink
            :to="`/groups/contributions?groupId=${currentGroup.id}`"
            class="secondary-button"
          >
            Contributions →
          </NuxtLink>

          <NuxtLink
            to="/groups/withdrawal-requests"
            class="primary-button"
          >
            Withdrawal Requests →
          </NuxtLink>
        </div>
      </section>
      <div v-if="currentGroup.status === 'Closed'" class="closed-wallet-notice">
        <strong>Read-only wallet</strong>
        <span>New group financial activities are disabled. Use the navigation above to review the group's history.</span>
      </div>

      <p class="demo-disclaimer">
        Financial activity shown here uses the project's
        current shared mock data. It is not a live bank balance.
      </p>

    </template>
  </main>
</template>

<style scoped>
.group-wallet-page .page-heading h1 { font-size: 28px; line-height: 1.2; letter-spacing: -0.6px; }

.group-wallet-breadcrumb {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 9px;
  margin: 0 0 14px;
  color: #87928b;
  font-size: 12px;
}
.group-wallet-breadcrumb a { color: #397a58; text-decoration: none; }

.group-wallet-page {
  width: 100%;
  max-width: 1500px;
  margin: 0 auto;
  color: #263a33;
}

.page-heading {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 16px;
  margin-bottom: 20px;
}

.eyebrow,
.section-label {
  color: #438d75;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 1px;
}

.page-heading h1 {
  margin: 7px 0;
  color: #203b33;
  font-size: 26px;
  font-weight: 800;
}

.page-heading p,
.section-heading p {
  margin: 0;
  color: #78877f;
  font-size: 12px;
  line-height: 1.6;
}

.back-link,
.view-link {
  color: #287454;
  font-size: 11px;
  font-weight: 750;
  text-decoration: none;
}

.group-selector-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 18px;
  margin-bottom: 16px;
  padding: 17px;
  border: 1px solid #e1e9e4;
  border-radius: 13px;
  background: #fff;
}

.group-identity {
  display: flex;
  align-items: center;
  gap: 12px;
}

.group-avatar {
  width: 46px;
  height: 46px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  border-radius: 12px;
  background: #e2f4eb;
  color: #245b46;
  font-size: 18px;
  font-weight: 800;
}

.group-identity h2 {
  margin: 5px 0;
  font-size: 15px;
}

.group-identity p {
  margin: 0;
  color: #829087;
  font-size: 11px;
}

.selector-control {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 220px;
}

.selector-control label {
  color: #78877f;
  font-size: 10px;
  font-weight: 700;
}

.selector-control select {
  width: 100%;
  height: 39px;
  padding: 0 11px;
  border: 1px solid #dce4df;
  border-radius: 8px;
  background: #fff;
  color: #34483e;
  font: inherit;
  font-size: 11px;
}

.balance-card {
  margin-bottom: 16px;
  padding: 25px;
  border-radius: 15px;
  background: linear-gradient(120deg, #19352e, #285747);
  color: #fff;
}

.balance-top {
  display: flex;
  justify-content: space-between;
  gap: 15px;
}

.balance-label {
  color: #a9d7c4;
  font-size: 10px;
  font-weight: 750;
  letter-spacing: 1px;
}

.balance-card h2 {
  margin: 12px 0 7px;
  font-size: 34px;
  font-weight: 850;
}

.balance-card p {
  margin: 0;
  color: #c2d3ca;
  font-size: 11px;
}

.balance-icon {
  width: 49px;
  height: 49px;
  display: grid;
  place-items: center;
  border: 1px solid #ffffff26;
  border-radius: 12px;
  font-size: 25px;
}

.balance-footer {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 22px;
  margin-top: 22px;
  padding-top: 14px;
  border-top: 1px solid #ffffff25;
  color: #d1e0d8;
  font-size: 10px;
}

.footer-dot {
  display: inline-block;
  width: 7px;
  height: 7px;
  margin-right: 6px;
  border-radius: 50%;
  background: #89d7b7;
}

.overdue {
  color: #ffd18a;
}

.overview-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}

.overview-card,
.content-card {
  min-width: 0;
  padding: 18px;
  border: 1px solid #e1e9e4;
  border-radius: 12px;
  background: #fff;
}

.metric-icon {
  width: 35px;
  height: 35px;
  display: grid;
  place-items: center;
  margin-bottom: 13px;
  border-radius: 9px;
  font-size: 17px;
  font-weight: 800;
}

.green { background: #e5f5eb; color: #27805b; }
.red { background: #fff0ed; color: #b85b43; }
.purple { background: #f0ebfa; color: #7c66aa; }
.orange { background: #fff2d9; color: #a76b19; }

.overview-label {
  display: block;
  color: #829087;
  font-size: 9px;
  font-weight: 750;
}

.overview-card > strong {
  display: block;
  margin: 9px 0 6px;
  color: #263f34;
  font-size: 19px;
}

.overview-card p {
  margin: 0;
  color: #87948d;
  font-size: 10px;
}

.content-card {
  margin-bottom: 16px;
}

.section-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.section-heading h2 {
  margin: 6px 0;
  color: #263a33;
  font-size: 16px;
}

.progress-badge {
  padding: 7px 11px;
  border-radius: 20px;
  background: #e5f5eb;
  color: #217849;
  font-size: 10px;
}

.progress-values {
  display: flex;
  align-items: baseline;
  gap: 7px;
  margin-top: 21px;
}

.progress-values strong {
  color: #26473b;
  font-size: 22px;
}

.progress-values span {
  color: #829087;
  font-size: 11px;
}

.progress-track {
  height: 10px;
  overflow: hidden;
  margin-top: 12px;
  border-radius: 20px;
  background: #e7ede9;
}

.progress-fill {
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #3d907b, #72b99a);
  transition: width .3s ease;
}

.progress-footer {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
  color: #829087;
  font-size: 10px;
}

.transaction-list {
  margin-top: 15px;
}

.transaction-row {
  display: flex;
  align-items: center;
  gap: 13px;
  padding: 14px 0;
  border-top: 1px solid #edf1ee;
}

.transaction-icon {
  width: 39px;
  height: 39px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  border-radius: 10px;
  font-size: 18px;
}

.transaction-icon.contribution {
  background: #e5f5eb;
  color: #27805b;
}

.transaction-icon.withdrawal {
  background: #fff0ed;
  color: #b85b43;
}

.transaction-main {
  display: flex;
  flex: 1;
  min-width: 0;
  flex-direction: column;
  gap: 4px;
}

.transaction-main strong {
  overflow: hidden;
  color: #34483d;
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.transaction-main span,
.transaction-main small {
  color: #849188;
  font-size: 9px;
}

.transaction-amount {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
  white-space: nowrap;
}

.transaction-amount strong {
  font-size: 11px;
}

.transaction-amount.contribution strong {
  color: #258052;
}

.transaction-amount.withdrawal strong {
  color: #b85b43;
}

.transaction-amount span {
  color: #87948d;
  font-size: 9px;
}

.empty-transactions,
.empty-state {
  padding: 42px 20px;
  border: 1px solid #e1e9e4;
  border-radius: 12px;
  background: #fff;
  text-align: center;
}

.empty-transactions h3,
.empty-state h2 {
  color: #263a33;
}

.empty-transactions p,
.empty-state p {
  color: #829087;
  font-size: 12px;
  line-height: 1.7;
}

.empty-icon {
  color: #438d75;
  font-size: 34px;
}

.details-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 24px;
  margin-top: 14px;
}

.detail-item {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 13px 0;
  border-bottom: 1px solid #edf1ee;
  font-size: 11px;
}

.detail-item span {
  color: #829087;
}

.detail-item strong {
  color: #34483e;
  text-align: right;
}

.status-pill {
  padding: 4px 9px;
  border-radius: 20px;
  background: #e5f5eb;
  color: #217849;
}

.status-pill.closed {
  background: #f1eeee;
  color: #7c6666;
}

.quick-links {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 19px;
  border: 1px solid #e1e9e4;
  border-radius: 12px;
  background: #fff;
}

.quick-links h2 {
  margin: 6px 0;
  font-size: 15px;
}

.quick-links p {
  margin: 0;
  color: #829087;
  font-size: 10px;
}

.quick-link-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.primary-button,
.secondary-button {
  min-height: 38px;
  display: inline-flex;
  justify-content: center;
  align-items: center;
  padding: 0 14px;
  border-radius: 8px;
  font-size: 10px;
  font-weight: 700;
  text-decoration: none;
}

.primary-button {
  border: 1px solid #19352e;
  background: #19352e;
  color: #fff;
}

.secondary-button {
  border: 1px solid #d6e0da;
  background: #fff;
  color: #30463b;
}

.demo-disclaimer {
  margin: 13px 0 0;
  color: #929d95;
  font-size: 9px;
}

@media (max-width: 1050px) {
  .overview-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 760px) {
  .quick-links {
    align-items: flex-start;
    flex-direction: column;
  }

  .quick-link-actions {
    width: 100%;
  }
}

@media (max-width: 600px) {
  .page-heading,
  .group-selector-card {
    align-items: flex-start;
    flex-direction: column;
  }

  .selector-control {
    width: 100%;
    min-width: 0;
  }

  .details-grid {
    grid-template-columns: 1fr;
  }

  .balance-card {
    padding: 19px;
  }

  .balance-card h2 {
    font-size: 27px;
  }

  .balance-footer {
    flex-direction: column;
    gap: 8px;
  }

  .quick-link-actions {
    flex-direction: column;
  }

  .quick-link-actions a {
    width: 100%;
  }
}

@media (max-width: 380px) {
  .overview-grid {
    grid-template-columns: 1fr;
  }
}
</style>

<style>
.closed-wallet-notice { display:flex; flex-direction:column; gap:4px; margin:14px 0; padding:12px 15px; border:1px solid #e7dfc9; border-radius:10px; background:#fff9ec; color:#765b2b; font-size:11px; }
.closed-wallet-notice span { color:#8a7650; }
</style>

<style>
.balance-card h2 { color:#ffffff !important; text-shadow:0 1px 1px rgba(0,0,0,.12); }
</style>
