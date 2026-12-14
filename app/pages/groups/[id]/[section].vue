
<script setup lang="ts">
import { computed, ref } from 'vue'
import GroupNavigation from '~/components/groups/GroupNavigation.vue'
import { useGroupWorkspace } from '~/composables/useGroupWorkspace'
import { useGroups } from '~/composables/useGroups'
import { useAuth } from '~/composables/useAuth'

const route = useRoute()
const router = useRouter()

const { groups, selectedGroupId } = useGroups()
const { currentUser } = useAuth()
const requestUrl = useRequestURL()

const {
  getMembers,
  availableUsers,
  addMembers,
  leaveGroup,
  getGroupTransactions,
  getGroupRequests,
  totalContributions,
  totalWithdrawals
} = useGroupWorkspace()

const groupId = computed(() => Number(route.params.id))
const section = computed(() => String(route.params.section))

const group = computed(() =>
  groups.value.find(item => item.id === groupId.value)
)

const isOwner = computed(() =>
  !!group.value && group.value.ownerId === currentUser.value?.id
)

const members = computed(() =>
  group.value ? getMembers(group.value.id) : []
)

const memberSearch = ref('')
const query = ref('')
const selectedIds = ref<number[]>([])
const showAddModal = ref(false)
const feedback = ref('')

const filteredMembers = computed(() => {
  const term = memberSearch.value.trim().toLowerCase()

  if (!term) return members.value

  return members.value.filter(member =>
    member.name.toLowerCase().includes(term) ||
    member.email.toLowerCase().includes(term)
  )
})

const searchResults = computed(() =>
  group.value ? availableUsers(group.value.id, query.value) : []
)

const transactions = computed(() =>
  group.value ? getGroupTransactions(group.value.id) : []
)

const requests = computed(() =>
  group.value ? getGroupRequests(group.value.id) : []
)

const sectionTitles: Record<string, string> = {
  members: 'Group Members',
  wallet: 'Group Wallet',
  contributions: 'Contributions',
  withdrawals: 'Withdrawal Requests',
  transactions: 'Group Transactions',
  analytics: 'Group Analytics',
  settings: 'Group Settings'
}

const title = computed(() =>
  sectionTitles[section.value] || 'Group Workspace'
)

const contributionBarWidth = computed(() => {
  const a = group.value ? totalContributions(group.value.id) : 0
  const b = group.value ? totalWithdrawals(group.value.id) : 0

  return a + b ? Math.round(a / (a + b) * 100) : 0
})

const inviteQrUrl = computed(() => {
  if (!group.value) return ''

  const joinUrl = new URL('/groups', requestUrl.origin)
  joinUrl.searchParams.set(
    'invitationCode',
    group.value.invitationCode
  )

  return `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(joinUrl.toString())}`
})

const money = (n: number) =>
  new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP'
  }).format(n)

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part.charAt(0).toUpperCase())
    .join('')
}

function toggleUser(id: number) {
  selectedIds.value = selectedIds.value.includes(id)
    ? selectedIds.value.filter(x => x !== id)
    : [...selectedIds.value, id]
}

function openAddModal() {
  if (!isOwner.value) return

  selectedIds.value = []
  query.value = ''
  showAddModal.value = true
}

function closeAddModal() {
  showAddModal.value = false
  selectedIds.value = []
  query.value = ''
}

function submitMembers() {
  if (!group.value || !isOwner.value || group.value.status === 'Closed') return

  const count = selectedIds.value.length
  const added = addMembers(group.value.id, selectedIds.value)

  feedback.value = added
    ? `${count} selected member(s) added successfully.`
    : 'No members were added. Check permissions or selected users.'

  closeAddModal()
}

function copyInvitationCode() {
  if (!group.value) return

  if (import.meta.client && navigator.clipboard) {
    navigator.clipboard.writeText(group.value.invitationCode)
      .then(() => {
        feedback.value = 'Invitation code copied successfully.'
      })
      .catch(() => {
        feedback.value = 'Unable to copy. Please copy the code manually.'
      })
  }
}

function handleLeave() {
  if (
    !group.value ||
    !confirm(`Leave ${group.value.name}? You will lose access to this group.`)
  ) return

  if (leaveGroup(group.value.id)) {
    router.push('/groups')
  } else {
    feedback.value = 'Group owners must transfer ownership before leaving.'
  }
}

function closeGroup() {
  if (!group.value || !isOwner.value) return
  router.push(`/groups/${group.value.id}/termination`)
}
</script>

<template>
  <main v-if="group" class="section-page">

    <!-- BREADCRUMB -->
    <div class="breadcrumb">
      <NuxtLink to="/groups">My Groups</NuxtLink>
      <span>/</span>
      <NuxtLink :to="`/groups/${group.id}`">
        {{ group.name }}
      </NuxtLink>
      <span>/</span>
      <span>{{ title }}</span>
    </div>

    <!-- GROUP HEADER -->
    <header class="workspace-heading">
      <div class="group-avatar">{{ group.initial }}</div>

      <div class="heading-details">
        <h1>{{ group.name }}</h1>
        <p>
          {{ group.members }} members
          <span>·</span>
          {{ isOwner ? 'Group Owner' : 'Group Member' }}
        </p>
      </div>
    </header>

    <!-- GROUP NAVIGATION -->
    <GroupNavigation
      :group-id="group.id"
      :active-tab="section"
    />

    <div v-if="group.status === 'Closed'" class="closed-readonly-banner" role="status">
      <strong>Closed group · Read-only access</strong>
      <span>Historical information is available. New group activities and membership changes are disabled.</span>
    </div>

    <!-- FEEDBACK -->
    <div
      v-if="feedback"
      class="feedback"
      role="status"
      aria-live="polite"
    >
      <span>✓</span>
      {{ feedback }}
      <button
        type="button"
        aria-label="Dismiss message"
        @click="feedback = ''"
      >
        ×
      </button>
    </div>

    <!-- MEMBERS SECTION -->
    <template v-if="section === 'members'">

      <section class="members-hero">
        <div>
          <span class="eyebrow">GROUP MANAGEMENT</span>
          <h2>Manage your members</h2>
          <p>
            Keep your group organized by managing membership
            and sharing invitations.
          </p>
        </div>

        <button
          v-if="isOwner && group.status !== 'Closed'"
          class="primary-button add-person-button"
          type="button"
          @click="openAddModal"
        >
          <span>＋</span>
          Add a Person
        </button>
      </section>

      <!-- MEMBER SUMMARY -->
      <section class="member-stats">
        <article class="stat-card">
          <span class="stat-icon">♙</span>
          <div>
            <small>Total Members</small>
            <strong>{{ members.length }}</strong>
          </div>
        </article>

        <article class="stat-card">
          <span class="stat-icon">★</span>
          <div>
            <small>Group Owner</small>
            <strong>{{ group.owner }}</strong>
          </div>
        </article>

        <article class="stat-card">
          <span class="stat-icon">✓</span>
          <div>
            <small>Your Permission</small>
            <strong>{{ isOwner ? 'Owner' : 'Member' }}</strong>
          </div>
        </article>
      </section>

      <!-- INVITATION PANEL -->
      <section class="content-card invitation-panel">
        <div class="invitation-information">
          <span class="eyebrow">GROUP INVITATION</span>
          <h3>Invite people to your group</h3>

          <p>
            Share your invitation code with people who
            should join this group.
          </p>

          <div class="invitation-code">
            <div>
              <small>YOUR INVITATION CODE</small>
              <strong>{{ group.invitationCode }}</strong>
            </div>

            <button
              type="button"
              class="copy-button"
              @click="copyInvitationCode"
            >
              Copy code
            </button>
          </div>

          <p class="invitation-note">
            Members can use this code through the Join Group
            feature on My Groups.
          </p>
        </div>

        <div class="qr-container">
          <img
            :src="inviteQrUrl"
            :alt="`Invitation QR code for ${group.name}`"
            width="180"
            height="180"
            loading="lazy"
          />
          <small>Scan invitation QR</small>
        </div>
      </section>

      <!-- MEMBERS DIRECTORY -->
      <section class="content-card member-directory">

        <div class="directory-heading">
          <div>
            <span class="eyebrow">MEMBERS DIRECTORY</span>
            <h3>People in your group</h3>
            <p>View the people who currently belong to this group.</p>
          </div>

          <span class="member-count">
            {{ members.length }} members
          </span>
        </div>

        <!-- SEARCH -->
        <div class="member-search">
          <span>⌕</span>
          <input
            v-model="memberSearch"
            type="search"
            placeholder="Search members by name or email..."
            aria-label="Search group members"
          />
        </div>

        <!-- MEMBER LIST -->
        <div class="member-list">

          <article
            v-for="member in filteredMembers"
            :key="member.id"
            class="member-row"
          >
            <div class="member-avatar">
              {{ initials(member.name) }}
            </div>

            <div class="member-info">
              <strong>{{ member.name }}</strong>
              <small>{{ member.email }}</small>
            </div>

            <span
              class="role-chip"
              :class="{ owner: member.role === 'Owner' }"
            >
              {{ member.role }}
            </span>
          </article>

          <div
            v-if="filteredMembers.length === 0"
            class="empty-members"
          >
            <span>⌕</span>
            <strong>No members found</strong>
            <p>Try another name or email address.</p>
          </div>

        </div>
      </section>

      <!-- ADD MEMBER MODAL -->
      <Teleport to="body">
        <div
          v-if="showAddModal"
          class="modal-backdrop"
          @click.self="closeAddModal"
        >
          <section
            class="add-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-title"
          >

            <div class="modal-heading">
              <div class="modal-icon">♙</div>

              <button
                class="modal-close"
                type="button"
                aria-label="Close modal"
                @click="closeAddModal"
              >
                ×
              </button>
            </div>

            <span class="eyebrow">MEMBER MANAGEMENT</span>

            <h2 id="add-title">Add a Person</h2>

            <p class="modal-description">
              Search the registered NexusBank demo-user directory
              and select the people you want to add.
            </p>

            <div class="member-search modal-search">
              <span>⌕</span>
              <input
                v-model="query"
                type="search"
                placeholder="Search by name or email..."
                aria-label="Search available users"
              />
            </div>

            <div class="search-results">

              <label
                v-for="person in searchResults"
                :key="person.id"
                class="person-option"
                :class="{ selected: selectedIds.includes(person.id) }"
              >
                <div class="member-avatar">
                  {{ initials(person.name) }}
                </div>

                <div class="member-info">
                  <strong>{{ person.name }}</strong>
                  <small>{{ person.email }}</small>
                </div>

                <input
                  type="checkbox"
                  :checked="selectedIds.includes(person.id)"
                  @change="toggleUser(person.id)"
                />

              </label>

              <div
                v-if="searchResults.length === 0"
                class="empty-members"
              >
                <strong>No available people found</strong>
                <p>
                  This person may already belong to this group
                  or may not be registered in the demo directory.
                </p>
              </div>

            </div>

            <div class="modal-footer">
              <div class="selected-counter">
                <strong>{{ selectedIds.length }}</strong>
                <span>selected</span>
              </div>

              <div class="modal-actions">
                <button
                  class="secondary-button"
                  type="button"
                  @click="closeAddModal"
                >
                  Cancel
                </button>

                <button
                  class="primary-button"
                  type="button"
                  :disabled="selectedIds.length === 0"
                  @click="submitMembers"
                >
                  Add Members
                </button>
              </div>
            </div>

          </section>
        </div>
      </Teleport>

    </template>

    <!-- WALLET -->
    <section
      v-else-if="section === 'wallet'"
      class="content-card"
    >
      <div class="section-heading">
        <span class="eyebrow">FINANCIAL OVERVIEW</span>
        <h2>Group Wallet</h2>
      </div>

      <div class="wallet-highlight">
        <small>AVAILABLE GROUP BALANCE</small>
        <strong>{{ money(Math.max(0, totalContributions(group.id) - totalWithdrawals(group.id))) }}</strong>
        <span>{{ group.members }} group members · {{ group.status === 'Closed' ? 'Historical view' : 'Shared group funds' }}</span>
      </div>
      <div class="wallet-summary-grid">
        <div><span>Total contributions</span><strong>{{ money(totalContributions(group.id)) }}</strong></div>
        <div><span>Total withdrawals</span><strong>{{ money(totalWithdrawals(group.id)) }}</strong></div>
      </div>
      <p class="muted">The available balance is calculated from completed group transactions.</p>
      <NuxtLink :to="`/groups/${group.id}/transactions`" class="inline-link">View complete transaction history →</NuxtLink>
    </section>

    <!-- CONTRIBUTIONS -->
    <section
      v-else-if="section === 'contributions'"
      class="content-card"
    >
      <span class="eyebrow">GROUP FINANCES</span>
      <h2>Contributions</h2>

      <p class="muted">Completed contribution payments recorded for this group.</p>
      <div v-if="transactions.filter(item => item.type === 'Contribution').length" class="history-list">
        <div v-for="item in transactions.filter(item => item.type === 'Contribution').slice().reverse()" :key="item.id" class="history-row">
          <div><strong>{{ item.memberName }}</strong><small>{{ item.date }} · {{ item.description }}</small></div>
          <strong>{{ money(item.amount) }}</strong>
        </div>
      </div>
      <p v-else class="muted">No contribution transactions have been recorded yet.</p>
    </section>

    <!-- WITHDRAWALS -->
    <section
      v-else-if="section === 'withdrawals'"
      class="content-card"
    >
      <span class="eyebrow">GROUP FINANCES</span>
      <h2>Withdrawal Requests</h2>

      <p class="muted">Historical withdrawal requests for this group.</p>
      <div v-if="requests.length" class="history-list">
        <div v-for="request in requests" :key="request.id" class="history-row">
          <div><strong>{{ money(request.amount) }}</strong><small>{{ request.purpose }} · {{ request.date }} · {{ request.requestedBy }}</small></div>
          <span class="history-status">{{ request.status }}</span>
        </div>
      </div>
      <p v-else class="muted">No withdrawal requests have been recorded.</p>

      <NuxtLink
        to="/groups/withdrawal-requests"
        class="inline-link"
        @click="selectedGroupId = group.id"
      >
        Open Withdrawal Requests →
      </NuxtLink>

      <div class="mini-list">
        <div v-for="request in requests" :key="request.id">
          <strong>
            {{ money(request.amount) }} · {{ request.purpose }}
          </strong>
          <span>
            {{ request.status }} —
            {{ request.approvedBy.length }}/{{ request.requiredApprovals }}
            approvals
          </span>
        </div>
      </div>
    </section>

    <!-- TRANSACTIONS -->
    <section
      v-else-if="section === 'transactions'"
      class="content-card"
    >
      <span class="eyebrow">FINANCIAL RECORDS</span>
      <h2>Group Transactions</h2>

      <p class="muted">
        Only this group's contributions and approved withdrawals
        appear here. Personal wallet transactions remain separate.
      </p>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Reference</th>
              <th>Type</th>
              <th>Member</th>
              <th>Date</th>
              <th>Amount</th>
            </tr>
          </thead>

          <tbody>
            <tr v-for="item in transactions" :key="item.id">
              <td>{{ item.id }}</td>
              <td>
                <span
                  class="role-chip"
                  :class="{ owner: item.type === 'Contribution' }"
                >
                  {{ item.type }}
                </span>
              </td>
              <td>{{ item.memberName }}</td>
              <td>{{ item.date }}</td>
              <td>{{ money(item.amount) }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <p v-if="!transactions.length" class="empty-note">
        No group transactions recorded yet.
      </p>
    </section>

    <!-- ANALYTICS -->
    <section
      v-else-if="section === 'analytics'"
      class="content-card"
    >
      <span class="eyebrow">GROUP PERFORMANCE</span>
      <h2>Group Analytics</h2>

      <p class="muted">
        A group-level summary based on this group's recorded
        mock transactions.
      </p>

      <div class="analytics-grid">
        <article>
          <small>Current Balance</small>
          <strong>{{ money(group.balance) }}</strong>
        </article>

        <article>
          <small>Total Contributions Recorded</small>
          <strong>{{ money(totalContributions(group.id)) }}</strong>
        </article>

        <article>
          <small>Total Withdrawals Recorded</small>
          <strong>{{ money(totalWithdrawals(group.id)) }}</strong>
        </article>

        <article>
          <small>Members</small>
          <strong>{{ group.members }}</strong>
        </article>
      </div>

      <h3 class="subheading">Transaction Summary</h3>

      <div class="summary-bars">
        <div>
          <span>Contributions</span>
          <strong>{{ money(totalContributions(group.id)) }}</strong>
          <div class="chart-track">
            <i :style="{ width: `${contributionBarWidth}%` }"></i>
          </div>
        </div>

        <div>
          <span>Withdrawals</span>
          <strong>{{ money(totalWithdrawals(group.id)) }}</strong>
          <div class="chart-track">
            <i
              class="withdrawal-bar"
              :style="{ width: `${100 - contributionBarWidth}%` }"
            ></i>
          </div>
        </div>
      </div>

      <p class="fine-print">
        Analytics reflect available demonstration records only;
        they are not audited financial statements.
      </p>
    </section>

    <!-- SETTINGS -->
    <section
      v-else-if="section === 'settings'"
      class="content-card"
    >
      <span class="eyebrow">GROUP PREFERENCES</span>
      <h2>Group Settings</h2>

      <p class="muted">
        Group membership and lifecycle actions.
      </p>

      <div v-if="group.status !== 'Closed'" class="settings-row">
        <div>
          <strong>Leave this group</strong>
          <p>
            Remove your membership while keeping the group's
            records intact.
          </p>
        </div>

        <button
          class="danger-button"
          :disabled="isOwner || group.status === 'Closed'"
          @click="handleLeave"
        >
          Leave Group
        </button>
      </div>

      <p v-if="isOwner && group.status !== 'Closed'" class="fine-print">
        As the owner, transfer ownership before leaving the group.
      </p>

      <div v-if="isOwner && group.status !== 'Closed'" class="settings-row danger-zone">
        <div>
          <strong>Close Group</strong>
          <p>
            Terminate the group and stop new activity.
            Historical transactions remain available for review.
          </p>
        </div>

        <button class="danger-button" @click="closeGroup">
          Open Termination Page
        </button>
      </div>
    </section>

    <p class="demo-disclaimer">
      NexusBank demonstration only. Group membership and financial
      information use mock data.
    </p>

  </main>

  <main v-else class="content-card not-found">
    <h1>Group Not Found</h1>
    <NuxtLink to="/groups">Return to My Groups</NuxtLink>
  </main>
</template>

<style scoped>
.section-page {
  width: 100%;
  max-width: 1500px;
  margin: auto;
  color: var(--color-text, #26352f);
  font-family: var(--font-primary, 'DM Sans', sans-serif);
}

.breadcrumb {
  display: flex;
  flex-wrap: wrap;
  gap: 9px;
  margin-bottom: 20px;
  color: #89958e;
  font-size: 11px;
}

.breadcrumb a,
.inline-link {
  color: #34765e;
  text-decoration: none;
}

.breadcrumb a:hover,
.inline-link:hover {
  color: #19352e;
}

.workspace-heading {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 20px;
}

.group-avatar,
.member-avatar {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  border: 1px solid #d7eade;
  background: #e2f3e9;
  color: #285a43;
  font-weight: 800;
}

.group-avatar {
  width: 49px;
  height: 49px;
  border-radius: 12px;
  font-size: 20px;
}

.heading-details h1 {
  margin: 0;
  color: #1e392e;
  font-family: var(--font-heading, 'Source Serif 4', Georgia, serif);
  font-size: 25px;
}

.heading-details p {
  margin: 6px 0 0;
  color: #7b8981;
  font-size: 11px;
}

.heading-details p span {
  margin: 0 5px;
}

.eyebrow {
  display: block;
  margin-bottom: 7px;
  color: #438d75;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 1.2px;
}

.muted {
  color: #7b8981;
  font-size: 12px;
  line-height: 1.7;
}

.feedback {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 17px 0;
  padding: 13px 15px;
  border: 1px solid #d7eade;
  border-radius: 9px;
  background: #eff8f1;
  color: #28734d;
  font-size: 12px;
}

.feedback button {
  margin-left: auto;
  border: 0;
  background: transparent;
  color: inherit;
  font-size: 20px;
  cursor: pointer;
}

/* MEMBERS HERO */

.members-hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  margin: 25px 0 18px;
  padding: 24px;
  border: 1px solid #dfeae2;
  border-radius: 15px;
  background: linear-gradient(115deg, #fff, #edf6f0);
}

.members-hero h2 {
  margin: 0 0 7px;
  color: #203b33;
  font-family: var(--font-heading, 'Source Serif 4', Georgia, serif);
  font-size: 26px;
}

.members-hero p {
  max-width: 500px;
  margin: 0;
  color: #78877f;
  font-size: 12px;
  line-height: 1.7;
}

.primary-button,
.secondary-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 42px;
  padding: 0 16px;
  border-radius: 8px;
  font-family: inherit;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
  transition: .2s ease;
}

.primary-button {
  border: 1px solid #19382e;
  background: #19382e;
  color: white;
}

.primary-button:hover:not(:disabled) {
  background: #285747;
  transform: translateY(-1px);
}

.primary-button:disabled {
  opacity: .45;
  cursor: not-allowed;
}

.secondary-button {
  border: 1px solid #d8e2dc;
  background: white;
  color: #40564a;
}

.secondary-button:hover {
  background: #edf5f0;
}

.add-person-button {
  min-height: 46px;
  flex-shrink: 0;
}

.add-person-button span {
  font-size: 17px;
}

/* SUMMARY */

.member-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 18px;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 13px;
  min-width: 0;
  padding: 17px;
  border: 1px solid #e3eae6;
  border-radius: 12px;
  background: white;
  box-shadow: 0 3px 12px #19352e07;
}

.stat-icon {
  display: grid;
  width: 41px;
  height: 41px;
  flex-shrink: 0;
  place-items: center;
  border-radius: 11px;
  background: #e8f5ed;
  color: #39745b;
  font-size: 18px;
}

.stat-card div {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.stat-card small {
  color: #89958e;
  font-size: 10px;
}

.stat-card strong {
  color: #203a32;
  font-size: 14px;
  overflow-wrap: anywhere;
}

/* INVITATION */

.invitation-panel,
.content-card {
  padding: 22px;
  border: 1px solid #e3eae6;
  border-radius: 14px;
  background: white;
  box-shadow: 0 3px 13px #19352e07;
}

.invitation-panel {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 25px;
  margin-bottom: 18px;
  background: linear-gradient(110deg, #fff, #f7fbf8);
}

.invitation-information {
  flex: 1;
  min-width: 0;
}

.invitation-information h3,
.directory-heading h3 {
  margin: 0 0 7px;
  color: #263a33;
  font-family: var(--font-heading, Georgia, serif);
  font-size: 20px;
}

.invitation-information > p {
  color: #78877f;
  font-size: 11px;
  line-height: 1.7;
}

.invitation-code {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
  max-width: 430px;
  margin-top: 17px;
  padding: 15px;
  border: 1px dashed #a6c6b1;
  border-radius: 10px;
  background: #f1f8f3;
}

.invitation-code div {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.invitation-code small {
  color: #78877f;
  font-size: 9px;
  font-weight: 700;
  letter-spacing: .7px;
}

.invitation-code strong {
  color: #245642;
  font-size: 21px;
  letter-spacing: 2px;
  overflow-wrap: anywhere;
}

.copy-button {
  min-height: 35px;
  padding: 0 12px;
  border: 1px solid #cbded1;
  border-radius: 7px;
  background: white;
  color: #315f4a;
  font-family: inherit;
  font-size: 10px;
  font-weight: 700;
  cursor: pointer;
}

.copy-button:hover {
  background: #e8f5ed;
}

.invitation-note {
  margin-top: 12px;
  color: #89958e;
  font-size: 10px;
}

.qr-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 9px;
  flex-shrink: 0;
  padding: 12px;
  border: 1px solid #e4ebe6;
  border-radius: 12px;
  background: white;
}

.qr-container img {
  display: block;
  width: 145px;
  height: 145px;
  object-fit: contain;
}

.qr-container small {
  color: #78877f;
  font-size: 10px;
  font-weight: 600;
}

/* DIRECTORY */

.member-directory {
  margin-bottom: 18px;
}

.directory-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 19px;
}

.directory-heading p {
  margin: 0;
  color: #89958e;
  font-size: 11px;
}

.member-count {
  padding: 7px 11px;
  border-radius: 20px;
  background: #e8f5ed;
  color: #28734d;
  font-size: 10px;
  font-weight: 700;
  white-space: nowrap;
}

.member-search {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 43px;
  padding: 0 13px;
  border: 1px solid #dfe8e1;
  border-radius: 9px;
  background: white;
}

.member-search:focus-within {
  border-color: #78b995;
  box-shadow: 0 0 0 3px #e8f5ed;
}

.member-search > span {
  color: #43866e;
  font-size: 20px;
}

.member-search input {
  width: 100%;
  min-width: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: #263a33;
  font-family: inherit;
  font-size: 12px;
}

.member-search input::placeholder {
  color: #98a39c;
}

.member-list {
  margin-top: 12px;
}

.member-row,
.person-option {
  display: flex;
  align-items: center;
  gap: 13px;
  min-width: 0;
  padding: 14px 10px;
  border-bottom: 1px solid #edf1ed;
}

.member-row:last-child {
  border-bottom: 0;
}

.member-avatar {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  font-size: 11px;
}

.member-info {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.member-info strong {
  color: #344a40;
  font-size: 12px;
  font-weight: 700;
}

.member-info small {
  color: #89958e;
  font-size: 10px;
  overflow-wrap: anywhere;
}

.role-chip {
  padding: 6px 11px;
  border-radius: 20px;
  background: #eef2ef;
  color: #64736a;
  font-size: 10px;
  font-weight: 700;
  white-space: nowrap;
}

.role-chip.owner {
  background: #e4f4ea;
  color: #28734d;
}

.empty-members {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  padding: 32px 15px;
  color: #718078;
  text-align: center;
}

.empty-members > span {
  font-size: 26px;
}

.empty-members strong {
  color: #344a40;
  font-size: 13px;
}

.empty-members p {
  margin: 0;
  color: #89958e;
  font-size: 11px;
  line-height: 1.6;
}

/* ADD PERSON MODAL */

.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 300;
  display: grid;
  place-items: center;
  padding: 18px;
  background: #10251dcc;
  backdrop-filter: blur(4px);
}

.add-modal {
  position: relative;
  display: flex;
  flex-direction: column;
  width: min(100%, 530px);
  max-height: 88vh;
  max-height: 88dvh;
  overflow: hidden;
  padding: 25px;
  border: 1px solid #e3eae6;
  border-radius: 17px;
  background: white;
  box-shadow: 0 20px 70px #0003;
}

.modal-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.modal-icon {
  display: grid;
  width: 45px;
  height: 45px;
  place-items: center;
  border-radius: 12px;
  background: #e8f5ed;
  color: #315f4a;
  font-size: 21px;
}

.modal-close {
  width: 35px;
  height: 35px;
  border: 0;
  border-radius: 8px;
  background: #f3f6f4;
  color: #64736a;
  font-size: 23px;
  cursor: pointer;
}

.modal-close:hover {
  background: #e8f0ea;
}

.add-modal h2 {
  margin: 0 0 8px;
  color: #203b33;
  font-family: var(--font-heading, Georgia, serif);
  font-size: 25px;
}

.modal-description {
  margin: 0 0 17px;
  color: #78877f;
  font-size: 11px;
  line-height: 1.7;
}

.modal-search {
  flex-shrink: 0;
  margin-bottom: 10px;
}

.search-results {
  min-height: 100px;
  overflow-y: auto;
}

.person-option {
  cursor: pointer;
  border: 1px solid transparent;
  border-radius: 9px;
}

.person-option:hover,
.person-option.selected {
  border-color: #d5e9dc;
  background: #f4faf6;
}

.person-option .member-avatar {
  width: 37px;
  height: 37px;
}

.person-option input {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  accent-color: #245a43;
  cursor: pointer;
}

.modal-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 15px;
  padding-top: 16px;
  border-top: 1px solid #edf1ed;
}

.selected-counter {
  display: flex;
  align-items: center;
  gap: 5px;
  color: #78877f;
  font-size: 11px;
}

.selected-counter strong {
  color: #28734d;
  font-size: 17px;
}

.modal-actions {
  display: flex;
  gap: 8px;
}

/* OTHER EXISTING SECTIONS */

.content-card {
  margin-top: 18px;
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
  color: #203b33;
  font-size: 19px;
}

.wallet-highlight {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 22px;
  border-radius: 12px;
  background: #19382e;
  color: white;
}

.wallet-highlight small {
  color: #b8d0c3;
  font-size: 10px;
  letter-spacing: 1px;
}

.wallet-highlight strong {
  font-size: 28px;
}

.wallet-highlight span {
  color: #c5d8ce;
  font-size: 11px;
}

.inline-link {
  display: inline-block;
  margin-top: 12px;
  font-size: 12px;
  font-weight: 700;
}

.mini-list {
  margin-top: 15px;
}

.mini-list > div {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 0;
  border-bottom: 1px solid #edf1ed;
  font-size: 11px;
}

.mini-list span {
  color: #829087;
}

.table-wrap {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: 11px;
}

th,
td {
  padding: 12px;
  text-align: left;
  border-bottom: 1px solid #edf1ed;
  white-space: nowrap;
}

th {
  color: #849188;
  background: #f8faf8;
}

.empty-note,
.fine-print,
.demo-disclaimer {
  color: #89958e;
  font-size: 11px;
  line-height: 1.7;
}

.analytics-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin: 18px 0;
}

.analytics-grid article {
  display: flex;
  flex-direction: column;
  gap: 9px;
  padding: 16px;
  border: 1px solid #e5ece7;
  border-radius: 10px;
}

.analytics-grid small,
.summary-bars span {
  color: #849188;
  font-size: 10px;
}

.analytics-grid strong {
  color: #1f4935;
  font-size: 19px;
}

.subheading {
  font-size: 13px;
}

.summary-bars > div {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 8px;
  padding: 11px 0;
  border-bottom: 1px solid #edf1ed;
  font-size: 11px;
}

.chart-track {
  grid-column: 1 / -1;
  height: 8px;
  overflow: hidden;
  border-radius: 20px;
  background: #edf2ee;
}

.chart-track i {
  display: block;
  height: 100%;
  border-radius: 20px;
  background: #428475;
}

.chart-track i.withdrawal-bar {
  background: #d5a34d;
}

.settings-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 15px;
  padding: 17px 0;
  border-bottom: 1px solid #edf1ed;
}

.settings-row strong {
  font-size: 13px;
}

.settings-row p {
  margin: 5px 0;
  color: #849188;
  font-size: 11px;
}

.danger-zone {
  margin-top: 10px;
}

.danger-button {
  border: 0;
  border-radius: 8px;
  padding: 9px 13px;
  background: #fbe9e7;
  color: #ae4943;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}

.danger-button:disabled {
  opacity: .45;
  cursor: not-allowed;
}

.demo-disclaimer {
  margin: 18px 0;
}

.not-found {
  padding: 50px 20px;
  text-align: center;
}

/* RESPONSIVE */

@media (max-width: 850px) {
  .members-hero {
    align-items: flex-start;
    flex-direction: column;
  }

  .member-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 600px) {
  .invitation-panel {
    align-items: center;
    flex-direction: column;
  }

  .invitation-information {
    width: 100%;
  }

  .qr-container {
    width: fit-content;
  }

  .member-stats {
    grid-template-columns: 1fr;
  }

  .directory-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .modal-footer {
    align-items: stretch;
    flex-direction: column;
  }

  .modal-actions {
    width: 100%;
  }

  .modal-actions button {
    flex: 1;
  }

  .settings-row {
    align-items: flex-start;
    flex-direction: column;
  }

  .analytics-grid {
    grid-template-columns: 1fr;
  }

  .mini-list > div {
    flex-direction: column;
  }
}

@media (max-width: 420px) {
  .member-row,
  .person-option {
    gap: 9px;
    padding: 12px 5px;
  }

  .member-avatar {
    width: 35px;
    height: 35px;
  }

  .role-chip {
    padding: 5px 8px;
    font-size: 9px;
  }

  .invitation-code {
    align-items: flex-start;
    flex-direction: column;
  }

  .add-modal {
    padding: 20px;
  }

  .members-hero {
    padding: 19px;
  }

  .add-person-button {
    width: 100%;
  }
}
</style>

<style>
.wallet-summary-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; margin:16px 0; }
.wallet-summary-grid > div { display:flex; flex-direction:column; gap:6px; padding:14px; border:1px solid #e5ebe7; border-radius:10px; background:#f7faf7; }
.wallet-summary-grid span,.history-row small { color:#78877f; font-size:11px; }
.wallet-summary-grid strong { color:#285747; font-size:17px; }
.wallet-highlight strong { color:#fff !important; }
.history-list { display:flex; flex-direction:column; gap:8px; margin-top:14px; }
.history-row { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:12px; border:1px solid #e5ebe7; border-radius:9px; }
.history-row > div { display:flex; flex-direction:column; gap:4px; min-width:0; }
.history-row > strong { color:#285747; white-space:nowrap; }
.history-status { padding:5px 8px; border-radius:20px; background:#edf5f0; color:#35644e; font-size:10px; }
@media(max-width:560px) { .wallet-summary-grid { grid-template-columns:1fr; } }
</style>

<style>
.closed-readonly-banner { display:flex; flex-direction:column; gap:4px; margin:14px 0; padding:13px 16px; border:1px solid #e7dfc9; border-radius:10px; background:#fff9ec; color:#765b2b; font-size:11px; }
.closed-readonly-banner span { color:#8a7650; line-height:1.5; }
</style>
