
<script setup lang="ts">
import { useGroups } from '~/composables/useGroups'
import { useAuth } from '~/composables/useAuth'
import { useGroupWorkspace } from '~/composables/useGroupWorkspace'
import { computed } from 'vue'
import GroupNavigation from '~/components/groups/GroupNavigation.vue'

const route = useRoute()

const { currentUser } = useAuth()
const { getUserGroupsIncludingClosed } = useGroups()
const { getGroupTransactions } = useGroupWorkspace()

const groupId = computed(() => Number(route.params.id))

// Only allow access to groups belonging to the logged-in user.
const userGroups = computed(() => {
  if (!currentUser.value) return []
  return getUserGroupsIncludingClosed(currentUser.value.id)
})

const group = computed(() =>
  userGroups.value.find(item => item.id === groupId.value)
)

// Read the shared transaction records for this group.
const groupTransactions = computed(() => {
  if (!group.value) return []
  return getGroupTransactions(group.value.id)
})

// Only completed transactions affect financial totals.
const completedTransactions = computed(() =>
  groupTransactions.value.filter(
    item => item.status === 'Completed'
  )
)

const totalContributions = computed(() =>
  completedTransactions.value
    .filter(item => item.type === 'Contribution')
    .reduce((total, item) => total + Math.abs(item.amount), 0)
)

const totalWithdrawals = computed(() =>
  completedTransactions.value
    .filter(item => item.type === 'Withdrawal')
    .reduce((total, item) => total + Math.abs(item.amount), 0)
)

// Available balance is derived from the transaction ledger.
const availableBalance = computed(() =>
  Math.max(
    0,
    Number(group.value?.openingBalance ?? 0) +
    totalContributions.value -
    totalWithdrawals.value
  )
)

const progress = computed(() => {
  if (!group.value || group.value.targetAmount <= 0) return 0

  return Math.min(
    100,
    Math.round(
      (totalContributions.value / group.value.targetAmount) * 100
    )
  )
})

const remainingAmount = computed(() => {
  if (!group.value) return 0

  return Math.max(
    0,
    group.value.targetAmount - totalContributions.value
  )
})

const recentTransactions = computed(() =>
  [...groupTransactions.value]
    .sort((a, b) =>
      new Date(`${b.date}T00:00:00`).getTime() -
      new Date(`${a.date}T00:00:00`).getTime()
    )
    .slice(0, 5)
)

const isGroupOwner = computed(() => {
  if (!group.value || !currentUser.value) return false

  return group.value.ownerId === currentUser.value.id
})

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(Number.isFinite(amount) ? amount : 0)
}

function formatDate(date: string) {
  if (!date) return 'Not scheduled'

  const parsed = new Date(`${date}T00:00:00`)

  if (Number.isNaN(parsed.getTime())) return date

  return parsed.toLocaleDateString('en-PH', {
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  })
}

function formatShortDate(date: string) {
  if (!date) return 'Not available'

  const parsed = new Date(`${date}T00:00:00`)

  if (Number.isNaN(parsed.getTime())) return date

  return parsed.toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  })
}

function getTransactionAmount(type: string, amount: number) {
  return type === 'Withdrawal'
    ? -Math.abs(amount)
    : Math.abs(amount)
}

function getTransactionStatusClass(status: string) {
  return status.toLowerCase().replace(/\s+/g, '-')
}
</script>

<template>
  <main v-if="group" class="workspace-page">

    <!-- BREADCRUMB -->
    <div class="breadcrumb">
      <NuxtLink to="/groups">My Groups</NuxtLink>
      <span>/</span>
      <span>{{ group.name }}</span>
    </div>

    <!-- GROUP HEADER -->
    <section class="workspace-heading">
      <div class="heading-main">
        <div class="heading-details">
          <div class="title-line">
            <h1>{{ group.name }}</h1>

            <span class="active-badge">
              Active Group
            </span>
          </div>

          <p>
            Owned by {{ group.owner }}
            <span class="separator">·</span>
            {{ group.members }} members
          </p>

          <span class="role-badge">
            {{ isGroupOwner ? 'Group Owner' : 'Group Member' }}
          </span>
        </div>
      </div>

      <NuxtLink to="/groups" class="back-button">
        ← Back to My Groups
      </NuxtLink>
    </section>

    <!-- GROUP NAVIGATION -->
    <GroupNavigation
      :group-id="group.id"
      active-tab="overview"
    />

    <div v-if="group.status === 'Closed'" class="closed-readonly-banner" role="status">
      <strong>Closed group · Read-only access</strong>
      <span>You can review historical information and financial records. New group activities are disabled.</span>
    </div>

    <!-- OVERVIEW INTRODUCTION -->
    <section class="overview-intro">
      <div>
        <h2>Group Dashboard</h2>
        <p>
          Monitor your group's available funds, contributions,
          and financial activity.
        </p>
      </div>

      <span class="demo-label">DEMO DATA</span>
    </section>

    <!-- FINANCIAL SUMMARY -->
    <section class="overview-grid">

      <article class="overview-card balance-highlight">
        <div class="card-top">
          <span class="card-label">Available Group Balance</span>
          <span class="card-icon">₱</span>
        </div>

        <strong class="card-value">
          {{ formatCurrency(availableBalance) }}
        </strong>

        <p>Completed contributions less completed withdrawals</p>
      </article>

      <article class="overview-card">
        <div class="card-top">
          <span class="card-label">Net Transaction Total</span>
          <span class="card-icon">₱</span>
        </div>

        <strong class="card-value">
          {{ formatCurrency(totalContributions - totalWithdrawals) }}
        </strong>

        <p>Contributions less withdrawals</p>
      </article>

      <article class="overview-card">
        <div class="card-top">
          <span class="card-label">Collected Contributions</span>
          <span class="card-icon">↗</span>
        </div>

        <strong class="card-value">
          {{ formatCurrency(totalContributions) }}
        </strong>

        <p>Successfully completed contributions</p>
      </article>

      <article class="overview-card">
        <div class="card-top">
          <span class="card-label">Total Withdrawals</span>
          <span class="card-icon">↘</span>
        </div>

        <strong class="card-value">
          {{ formatCurrency(totalWithdrawals) }}
        </strong>

        <p>Successfully completed withdrawals</p>
      </article>

      <article class="overview-card">
        <div class="card-top">
          <span class="card-label">Remaining Collection</span>
          <span class="card-icon">◎</span>
        </div>

        <strong class="card-value">
          {{ formatCurrency(remainingAmount) }}
        </strong>

        <p>Amount left to reach the collection target</p>
      </article>

    </section>

    <!-- CONTRIBUTION COLLECTION -->
    <section class="content-card collection-card">

      <div class="section-heading">
        <div>
          <h2>Contribution Collection</h2>
          <p>
            Progress toward the group's current contribution target.
          </p>
        </div>

        <strong class="progress-percentage">
          {{ progress }}%
        </strong>
      </div>

      <div
        class="large-progress-track"
        role="progressbar"
        :aria-valuenow="progress"
        aria-valuemin="0"
        aria-valuemax="100"
        :aria-label="`${group.name} contribution collection progress`"
      >
        <div
          class="large-progress-fill"
          :style="{ width: `${progress}%` }"
        ></div>
      </div>

      <div class="collection-amounts">
        <div>
          <span>Collected</span>
          <strong>
            {{ formatCurrency(totalContributions) }}
          </strong>
        </div>

        <div class="amount-right">
          <span>Target Amount</span>
          <strong>
            {{ formatCurrency(group.targetAmount) }}
          </strong>
        </div>
      </div>

      <div class="remaining-box">
        <div>
          <span>Remaining to reach target</span>
          <strong>
            {{ formatCurrency(remainingAmount) }}
          </strong>
        </div>

        <span
          class="target-status"
          :class="{ 'target-complete': progress >= 100 }"
        >
          {{ progress >= 100 ? 'Target reached' : 'In progress' }}
        </span>
      </div>

    </section>

    <!-- GROUP INFORMATION AND ACTIVITY -->
    <section class="information-grid">

      <!-- GROUP INFORMATION -->
      <article class="content-card">

        <div class="section-heading">
          <div>
            <h2>Group Information</h2>
            <p>Basic details about this group.</p>
          </div>
        </div>

        <div class="information-list">

          <div class="information-row">
            <span>Group Name</span>
            <strong>{{ group.name }}</strong>
          </div>

          <div class="information-row">
            <span>Group Owner</span>
            <strong>{{ group.owner }}</strong>
          </div>

          <div class="information-row">
            <span>Your Position</span>
            <strong>
              {{ isGroupOwner ? 'Group Owner' : 'Group Member' }}
            </strong>
          </div>

          <div class="information-row">
            <span>Total Members</span>
            <strong>{{ group.members }}</strong>
          </div>

          <div class="information-row">
            <span>Contribution Amount</span>
            <strong>
              {{ formatCurrency(group.contributionAmount) }}
            </strong>
          </div>

          <div class="information-row">
            <span>Contribution Frequency</span>
            <strong>{{ group.frequency }}</strong>
          </div>

          <div class="information-row">
            <span>Contribution Due Date</span>
            <strong>{{ formatDate(group.dueDate) }}</strong>
          </div>

          <div class="information-row">
            <span>Invitation Code</span>
            <strong>{{ group.invitationCode }}</strong>
          </div>

        </div>
      </article>

      <!-- CONTRIBUTION PLAN: useful context without duplicating the navigation -->
      <article class="content-card contribution-plan-card">
        <div class="section-heading">
          <div>
            <h2>Contribution Plan</h2>
            <p>Key details for your group's shared savings plan.</p>
          </div>
        </div>
        <div class="information-list">
          <div class="information-row"><span>Contribution per member</span><strong>{{ formatCurrency(group.contributionAmount) }}</strong></div>
          <div class="information-row"><span>Frequency</span><strong>{{ group.frequency }}</strong></div>
          <div class="information-row"><span>Next due date</span><strong>{{ formatDate(group.dueDate) }}</strong></div>
          <div class="information-row"><span>Collection target</span><strong>{{ formatCurrency(group.targetAmount) }}</strong></div>
        </div>
        <p class="plan-note">Use the group navigation above to open members, wallet, contributions, withdrawals, transactions, or settings.</p>
      </article>
    </section>

    <!-- RECENT TRANSACTIONS -->
    <section class="content-card recent-section">

      <div class="section-heading">
        <div>
          <h2>Recent Group Transactions</h2>
          <p>
            Latest financial activity recorded in this group's wallet.
          </p>
        </div>

        <NuxtLink
          :to="`/groups/${group.id}/transactions`"
          class="view-all-link"
        >
          View all →
        </NuxtLink>
      </div>

      <div v-if="recentTransactions.length" class="transaction-list">

        <div
          v-for="transaction in recentTransactions"
          :key="transaction.id"
          class="transaction-row"
        >
          <div class="transaction-icon">
            {{ transaction.type === 'Withdrawal' ? '↗' : '₱' }}
          </div>

          <div class="transaction-details">
            <strong>{{ transaction.description }}</strong>
            <span>
              {{ transaction.memberName }}
              · {{ formatShortDate(transaction.date) }}
            </span>
          </div>

          <div class="transaction-right">
            <strong
              :class="transaction.type === 'Withdrawal'
                ? 'withdrawal-amount'
                : 'contribution-amount'"
            >
              {{ transaction.type === 'Withdrawal' ? '-' : '+' }}
              {{ formatCurrency(Math.abs(transaction.amount)) }}
            </strong>

            <span
              class="transaction-status"
              :class="'status-' + getTransactionStatusClass(transaction.status)"
            >
              {{ transaction.status }}
            </span>
          </div>
        </div>

      </div>

      <div v-else class="empty-activity">
        <span class="empty-activity-icon">↔</span>
        <h3>No transactions yet</h3>
        <p>
          Group contributions and withdrawals will appear here
          once recorded.
        </p>
      </div>

    </section>

    <p class="demo-disclaimer">
      Demonstration only. This application currently uses frontend
      mock data. Displayed financial records are not real bank
      balances or verified financial transactions.
    </p>

  </main>

  <!-- GROUP NOT FOUND -->
  <main v-else class="not-found">
    <div class="not-found-icon">?</div>

    <h1>Group Not Found</h1>

    <p>
      This group does not exist or you do not have access to it.
    </p>

    <NuxtLink to="/groups" class="back-button">
      Return to My Groups
    </NuxtLink>
  </main>
</template>

<style scoped>
.workspace-page {
  width: 100%;
  color: #263a33;
}

.breadcrumb {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-bottom: 19px;
  color: #89958e;
  font-size: 11px;
}

.breadcrumb a {
  color: #60766a;
  text-decoration: none;
}

.breadcrumb a:hover {
  color: #19352e;
}

.workspace-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  margin-bottom: 21px;
}

.heading-main {
  display: flex;
  align-items: center;
  min-width: 0;
}

.heading-details {
  min-width: 0;
}

.title-line {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.title-line h1 {
  margin: 0;
  color: #203b33;
  font-size: 23px;
  font-weight: 750;
  overflow-wrap: anywhere;
}

.heading-main p {
  margin: 6px 0;
  color: #78877f;
  font-size: 11px;
}

.separator {
  margin: 0 5px;
}

.active-badge {
  padding: 5px 9px;
  border-radius: 20px;
  background: #e3f5e9;
  color: #28774e;
  font-size: 9px;
  font-weight: 700;
}

.role-badge {
  display: inline-block;
  padding: 4px 8px;
  border-radius: 5px;
  background: #edf5f0;
  color: #35644e;
  font-size: 9px;
  font-weight: 700;
}

.back-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 36px;
  padding: 0 12px;
  border: 1px solid #d8e2dc;
  border-radius: 8px;
  background: white;
  color: #344a40;
  font-size: 10px;
  font-weight: 650;
  text-decoration: none;
  white-space: nowrap;
}

.back-button:hover {
  background: #f1f6f3;
}

.eyebrow {
  color: #438d75;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 1px;
}

.overview-intro {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
  margin: 25px 0 15px;
}

.overview-intro h2 {
  margin: 5px 0;
  color: #203b33;
  font-size: 17px;
}

.overview-intro p {
  margin: 0;
  color: #78877f;
  font-size: 11px;
}

.demo-label {
  padding: 6px 9px;
  border: 1px solid #e4eae6;
  border-radius: 6px;
  color: #78877f;
  font-size: 9px;
  font-weight: 700;
  letter-spacing: .5px;
}

.overview-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 13px;
}

.overview-card,
.content-card {
  min-width: 0;
  padding: 17px;
  border: 1px solid #e3eae6;
  border-radius: 11px;
  background: white;
}

.card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 13px;
}

.card-label {
  color: #78877f;
  font-size: 10px;
  font-weight: 600;
}

.card-icon {
  width: 29px;
  height: 29px;
  display: grid;
  place-items: center;
  border-radius: 8px;
  background: #edf5f0;
  color: #39745b;
  font-size: 14px;
  font-weight: 700;
}

.card-value {
  display: block;
  color: #203a32;
  font-size: 19px;
  font-weight: 750;
  overflow-wrap: anywhere;
}

.overview-card p {
  margin: 7px 0 0;
  color: #89958e;
  font-size: 9px;
  line-height: 1.5;
}

.collection-card {
  margin-top: 16px;
}

.section-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 18px;
}

.section-heading h2 {
  margin: 0 0 5px;
  color: #263a33;
  font-size: 14px;
  font-weight: 700;
}

.section-heading p {
  margin: 0;
  color: #89958e;
  font-size: 10px;
  line-height: 1.5;
}

.progress-percentage {
  color: #28774e;
  font-size: 19px;
}

.large-progress-track {
  width: 100%;
  height: 10px;
  overflow: hidden;
  border-radius: 20px;
  background: #e8eeea;
}

.large-progress-fill {
  height: 100%;
  border-radius: 20px;
  background: #49977f;
  transition: width .3s ease;
}

.collection-amounts {
  display: flex;
  justify-content: space-between;
  gap: 15px;
  margin-top: 13px;
}

.collection-amounts div {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.collection-amounts span {
  color: #89958e;
  font-size: 10px;
}

.collection-amounts strong {
  color: #344a40;
  font-size: 12px;
}

.amount-right {
  text-align: right;
}

.remaining-box {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-top: 17px;
  padding: 12px;
  border-radius: 8px;
  background: #f4f8f5;
}

.remaining-box div {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.remaining-box div span {
  color: #78877f;
  font-size: 10px;
}

.remaining-box div strong {
  color: #203a32;
  font-size: 13px;
}

.target-status {
  color: #a66b0c;
  font-size: 10px;
  font-weight: 700;
}

.target-complete {
  color: #28774e;
}

.information-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 15px;
  margin-top: 16px;
}

.information-list,
.activity-list {
  display: flex;
  flex-direction: column;
}

.information-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid #edf0ee;
  font-size: 10px;
}

.information-row:last-child {
  border-bottom: none;
}

.information-row span {
  color: #78877f;
}

.information-row strong {
  color: #344a40;
  text-align: right;
  overflow-wrap: anywhere;
}

.activity-item {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 12px 0;
  border-bottom: 1px solid #edf0ee;
  color: inherit;
  text-decoration: none;
}

.activity-item:last-child {
  border-bottom: none;
}

.activity-item:hover .activity-arrow {
  color: #28774e;
  transform: translateX(3px);
}

.activity-icon {
  width: 32px;
  height: 32px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border-radius: 8px;
  background: #edf5f0;
  color: #39745b;
  font-size: 13px;
}

.activity-text {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.activity-text strong {
  color: #344a40;
  font-size: 10px;
}

.activity-text small {
  color: #89958e;
  font-size: 9px;
  line-height: 1.4;
}

.activity-arrow {
  color: #89958e;
  transition: transform .2s ease;
}

.recent-section {
  margin-top: 16px;
}

.view-all-link {
  color: #39745b;
  font-size: 10px;
  font-weight: 700;
  text-decoration: none;
  white-space: nowrap;
}

.transaction-list {
  display: flex;
  flex-direction: column;
}

.transaction-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 13px 0;
  border-bottom: 1px solid #edf0ee;
}

.transaction-row:last-child {
  border-bottom: none;
}

.transaction-icon {
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border-radius: 9px;
  background: #edf5f0;
  color: #39745b;
  font-size: 15px;
  font-weight: 700;
}

.transaction-details {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.transaction-details strong {
  color: #344a40;
  font-size: 11px;
  overflow-wrap: anywhere;
}

.transaction-details span {
  color: #89958e;
  font-size: 9px;
}

.transaction-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 5px;
}

.transaction-right strong {
  font-size: 11px;
  white-space: nowrap;
}

.contribution-amount {
  color: #28774e;
}

.withdrawal-amount {
  color: #b33c36;
}

.transaction-status {
  padding: 4px 7px;
  border-radius: 15px;
  font-size: 8px;
  font-weight: 700;
}

.status-completed {
  background: #e3f5e9;
  color: #28774e;
}

.status-pending {
  background: #fff0ce;
  color: #a66b0c;
}

.status-rejected,
.status-failed,
.status-cancelled {
  background: #fde8e7;
  color: #b33c36;
}

.empty-activity {
  padding: 28px 15px;
  text-align: center;
}

.empty-activity-icon {
  color: #49977f;
  font-size: 27px;
}

.empty-activity h3 {
  margin: 8px 0;
  color: #344a40;
  font-size: 13px;
}

.empty-activity p {
  color: #89958e;
  font-size: 10px;
}

.demo-disclaimer {
  margin: 17px 0 0;
  color: #89958e;
  font-size: 10px;
  line-height: 1.6;
}

.not-found {
  padding: 65px 20px;
  border: 1px solid #e3eae6;
  border-radius: 12px;
  background: white;
  text-align: center;
}

.not-found-icon {
  color: #49977f;
  font-size: 35px;
  font-weight: 700;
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

@media (max-width: 1050px) {
  .overview-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 700px) {
  .workspace-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .information-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 480px) {
  .overview-grid {
    grid-template-columns: 1fr;
  }

  .title-line h1 {
    font-size: 19px;
  }

  .overview-intro {
    align-items: flex-start;
    flex-direction: column;
  }

  .collection-amounts {
    flex-direction: column;
  }

  .amount-right {
    text-align: left;
  }

  .information-row {
    align-items: flex-start;
  }

  .remaining-box {
    align-items: flex-start;
    flex-direction: column;
  }

  .transaction-row {
    align-items: flex-start;
  }
}
</style>

<style>
.closed-readonly-banner { display:flex; flex-direction:column; gap:4px; margin:14px 0; padding:13px 16px; border:1px solid #e7dfc9; border-radius:10px; background:#fff9ec; color:#765b2b; font-size:11px; }
.closed-readonly-banner span,.plan-note { color:#78877f; line-height:1.6; }
.plan-note { margin:15px 0 0; font-size:11px; }
</style>
