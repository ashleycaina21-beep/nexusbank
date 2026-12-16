
<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import GroupNavigation from '~/components/groups/GroupNavigation.vue'
import { useGroups } from '~/composables/useGroups'
import { useAuth } from '~/composables/useAuth'
import { useToast } from '~/composables/useToast'
import { useContributions } from '~/composables/useContributions'
import { useGroupWorkspace } from '~/composables/useGroupWorkspace'

const route = useRoute()

const {
  groups,
  joinRequests,
  isGroupOwner: checkGroupOwner,
  isGroupAdmin: checkGroupAdmin,
  isGroupMember: checkGroupMember,
  getPendingJoinRequests,
  approveJoinRequest,
  rejectJoinRequest
} = useGroups()

const { currentUser } = useAuth()
const toast = useToast()
const { contributionData, getOrCreateGroupData } = useContributions()
const { availableUsers, addMembers, removeMember, promoteMember } = useGroupWorkspace()
const requestUrl = useRequestURL()

const groupId = computed(() => Number(route.params.id))

const group = computed(() =>
  groups.value.find(item => item.id === groupId.value) ?? null
)

watch(
  group,
  selected => {
    if (selected) {
      getOrCreateGroupData(selected)
    }
  },
  { immediate: true }
)

const groupData = computed(() => {
  if (!group.value) return null
  return contributionData.value[group.value.id] ?? null
})

const members = computed(() => groupData.value?.members ?? [])

const isGroupOwner = computed(() =>
  Boolean(
    group.value &&
    currentUser.value &&
    checkGroupOwner(group.value, currentUser.value.id)
  )
)

const isGroupAdmin = computed(() =>
  Boolean(
    group.value &&
    currentUser.value &&
    checkGroupAdmin(group.value, currentUser.value.id)
  )
)

const isGroupMember = computed(() =>
  Boolean(
    group.value &&
    currentUser.value &&
    checkGroupMember(group.value, currentUser.value.id)
  )
)

// Only the group owner can retrieve pending requests.
const pendingRequests = computed(() => {
  if (
    !group.value ||
    group.value.status === 'Closed' ||
    !currentUser.value ||
    !isGroupOwner.value
  ) {
    return []
  }

  return getPendingJoinRequests(
    group.value.id,
    currentUser.value.id
  )
})

const searchQuery = ref('')
const selectedFilter = ref('All')
const showAllMembers = ref(false)
const addMemberSearch = ref('')
const selectedUserIds = ref<number[]>([])
const showAddMemberModal = ref(false)
const failedQrCode = ref('')
const memberAction = ref<{ type: 'remove' | 'promote'; member: any } | null>(null)

const message = ref('')
const messageType = ref<'success' | 'error'>('success')

const totalMembers = computed(() => {
  if (!group.value) return 0

  return Math.max(
    group.value.members,
    group.value.memberIds.length + 1,
    members.value.length
  )
})

const paidMembers = computed(() =>
  members.value.filter(
    (member: any) => member.status === 'Paid'
  ).length
)

const unpaidMembers = computed(() =>
  members.value.filter(
    (member: any) => member.status === 'Unpaid'
  ).length
)

const paymentProgress = computed(() =>
  totalMembers.value
    ? Math.round((paidMembers.value / totalMembers.value) * 100)
    : 0
)

const currentMember = computed(() =>
  members.value.find(
    (member: any) => member.id === currentUser.value?.id
  )
)

const availableGroupUsers = computed(() =>
  group.value
    ? availableUsers(group.value.id, addMemberSearch.value)
    : []
)

const invitationQrUrl = computed(() => {
  if (!group.value) return ''

  const joinUrl = new URL('/groups', requestUrl.origin)
  joinUrl.searchParams.set(
    'invitationCode',
    group.value.invitationCode
  )

  return `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(joinUrl.toString())}`
})

const filteredMembers = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()

  return members.value.filter((member: any) => {
    const matchesSearch =
      !query ||
      String(member.name ?? '').toLowerCase().includes(query) ||
      String(member.id).includes(query)

    const matchesStatus =
      selectedFilter.value === 'All' ||
      member.status === selectedFilter.value

    return matchesSearch && matchesStatus
  })
})

const displayedMembers = computed(() =>
  showAllMembers.value
    ? filteredMembers.value
    : filteredMembers.value.slice(0, 15)
)

watch([searchQuery, selectedFilter], () => {
  showAllMembers.value = false
})

function showMessage(
  text: string,
  type: 'success' | 'error' = 'success'
) {
  message.value = text
  messageType.value = type
  type === 'error'
    ? toast.error('Group management', text)
    : toast.success('Group management', text)
}

function getInitials(name: string) {
  return String(name || 'U')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part.charAt(0).toUpperCase())
    .join('')
}

function getMemberRole(memberId: number) {
  return group.value?.ownerId === memberId
    ? 'Owner'
    : group.value?.adminIds?.includes(memberId)
      ? 'Administrator'
      : 'Member'
}

function openMemberAction(type: 'remove' | 'promote', member: any) {
  if (type === 'promote' && !isGroupOwner.value) {
    showMessage('Only the Group Owner can assign the Group Administrator role.', 'error')
    return
  }
  if (type === 'remove' && !isGroupOwner.value && !isGroupAdmin.value) {
    showMessage('Only the Group Owner or Group Administrator can remove members.', 'error')
    return
  }
  memberAction.value = { type, member }
}

function confirmMemberAction() {
  if (!group.value || !memberAction.value) return
  const { type, member } = memberAction.value

  if (type === 'remove') {
    if (!removeMember(group.value.id, member.id)) {
      showMessage('Unable to remove this member.', 'error')
      memberAction.value = null
      return
    }
    showMessage(`${member.name} was removed. Historical transactions and contributions remain available.`)
  } else {
    if (!promoteMember(group.value.id, member.id)) {
      showMessage('Unable to assign this administrator role.', 'error')
      memberAction.value = null
      return
    }
    showMessage(`${member.name} is now a Group Administrator.`)
  }
  memberAction.value = null
}

function openAddMemberModal() {
  if (!isGroupOwner.value && !isGroupAdmin.value) {
    showMessage('Only the Group Owner or Group Administrator can add members.', 'error')
    return
  }

  addMemberSearch.value = ''
  selectedUserIds.value = []
  showAddMemberModal.value = true
}

function closeAddMemberModal() {
  showAddMemberModal.value = false
  addMemberSearch.value = ''
  selectedUserIds.value = []
}

function toggleSelectedUser(userId: number) {
  selectedUserIds.value = selectedUserIds.value.includes(userId)
    ? selectedUserIds.value.filter(id => id !== userId)
    : [...selectedUserIds.value, userId]
}

function submitAddedMembers() {
  if (!group.value || (!isGroupOwner.value && !isGroupAdmin.value)) {
    showMessage('Only the Group Owner or Group Administrator can add members.', 'error')
    return
  }

  const previousMemberCount = group.value.memberIds.length
  const added = addMembers(group.value.id, selectedUserIds.value)

  if (!added) {
    showMessage('No members were added. Check your selection and try again.', 'error')
    return
  }

  const addedCount = group.value.memberIds.length - previousMemberCount
  getOrCreateGroupData(group.value)
  showMessage(`${addedCount} member${addedCount === 1 ? '' : 's'} added successfully.`)
  closeAddMemberModal()
}

// EVERY APPROVED MEMBER CAN COPY THE INVITATION CODE.
async function copyInvitationCode() {
  if (!group.value?.invitationCode) {
    showMessage('Invitation code is unavailable.', 'error')
    return
  }

  try {
    await navigator.clipboard.writeText(
      group.value.invitationCode
    )

    showMessage('Group invitation code copied successfully!')
  } catch {
    showMessage(
      'Unable to copy automatically. Please copy the code manually.',
      'error'
    )
  }
}

// OWNER APPROVAL
function approveRequest(requestId: number) {
  if (!group.value || !currentUser.value || !isGroupOwner.value) {
    showMessage(
      'Only the Group Owner can approve membership requests.',
      'error'
    )
    return
  }

  const request = joinRequests.value.find(
    item => item.id === requestId
  )

  if (!request || request.groupId !== group.value.id) {
    showMessage('Join request not found.', 'error')
    return
  }

  const result = approveJoinRequest(
    requestId,
    currentUser.value.id
  )

  if (!result.success) {
    showMessage(result.message, 'error')
    return
  }

  // Update the group's contribution member records.
  const data = getOrCreateGroupData(group.value)

  const existingMember = data.members.find(
    (member: any) => member.id === request.userId
  )

  if (!existingMember) {
    data.members.push({
      id: request.userId,
      name: request.userName,
      status: 'Unpaid',
      reminderSent: false
    })
  }

  showMessage(result.message)
}

// OWNER REJECTION
function rejectRequest(requestId: number) {
  if (!group.value || !currentUser.value || !isGroupOwner.value) {
    showMessage(
      'Only the Group Owner can reject membership requests.',
      'error'
    )
    return
  }

  const request = joinRequests.value.find(
    item => item.id === requestId
  )

  if (!request || request.groupId !== group.value.id) {
    showMessage('Join request not found.', 'error')
    return
  }

  const result = rejectJoinRequest(
    requestId,
    currentUser.value.id
  )

  if (!result.success) {
    showMessage(result.message, 'error')
    return
  }

  showMessage(result.message)
}
</script>

<template>
  <main v-if="group && isGroupMember" class="members-page">

    <!-- BREADCRUMB -->
    <div class="breadcrumb">
      <NuxtLink to="/groups">My Groups</NuxtLink>
      <span>/</span>
      <NuxtLink :to="`/groups/${group.id}`">
        {{ group.name }}
      </NuxtLink>
      <span>/</span>
      <span>Members</span>
    </div>

    <!-- GROUP HEADER -->
    <section class="group-header">
      <div class="group-identity">
        <div>
          <div class="group-title">
            <h1>{{ group.name }}</h1>
            <span class="active-badge">
              {{ group.status || 'Active' }} Group
            </span>
          </div>

          <p>
            Owned by {{ group.owner }}
            · {{ totalMembers }} members
          </p>
        </div>
      </div>

      <NuxtLink to="/groups" class="back-button">
        ← Back to My Groups
      </NuxtLink>
    </section>

    <!-- GROUP NAVIGATION -->
    <GroupNavigation
      :group-id="group.id"
      active-tab="members"
    />
    <div v-if="group.status === 'Closed'" class="closed-readonly-banner">Closed group · Member details are available for historical review only.</div>

    <!-- FEEDBACK -->
    <div
      v-if="message"
      class="message-banner"
      :class="messageType"
      role="status"
    >
      <span>{{ message }}</span>

      <button
        type="button"
        aria-label="Close message"
        @click="message = ''"
      >
        ×
      </button>
    </div>

    <!-- PAGE HEADING -->
    <LayoutAppPageHeader
      level="h2"
      title="Group Members"
      description="Manage group membership and review payment summaries."
    >
      <template #actions>
        <span class="role-badge">
          {{ isGroupOwner ? 'Group Owner' : isGroupAdmin ? 'Group Administrator' : 'Group Member' }}
        </span>

        <button
          v-if="(isGroupOwner || isGroupAdmin) && group.status !== 'Closed'"
          type="button"
          class="add-member-button"
          @click="openAddMemberModal"
        >
          <span aria-hidden="true">＋</span>
          Add a Person
        </button>
      </template>
    </LayoutAppPageHeader>

    <!-- INVITATION CODE -->
    <section v-if="group.status !== 'Closed'" class="invitation-card">
      <div class="invitation-info">
        <span class="eyebrow">GROUP INVITATION</span>

        <h2>Invite Someone to Your Group</h2>

        <p>
          All approved members can share this invitation code.
          However, the Group Owner must approve every new membership request.
        </p>
      </div>

      <div class="invitation-code-area">
        <span>GROUP INVITATION CODE</span>

        <div class="invitation-code-content">
          <div class="invitation-code-details">
            <div class="code-row">
              <strong>{{ group.invitationCode }}</strong>

              <button
                type="button"
                class="copy-button"
                @click="copyInvitationCode"
              >
                <span>Copy Code</span>
              </button>
            </div>

            <small>
              Sharing this code does not automatically add someone
              to your group.
            </small>
          </div>

          <div class="invitation-qr">
            <img
              v-if="failedQrCode !== group.invitationCode"
              :src="invitationQrUrl"
              :alt="`Invitation QR code for ${group.name}`"
              width="120"
              height="120"
              loading="lazy"
              @error="failedQrCode = group.invitationCode"
            />
            <p v-else class="qr-error" role="status">
              QR preview is unavailable. Share the invitation code instead.
            </p>
            <small>Scan to open the join form</small>
          </div>
        </div>
      </div>
    </section>

    <section v-else class="closed-group-note" role="status">
      <strong>This group is closed</strong>
      <p>New members cannot join, and no new group activity is allowed.</p>
    </section>

    <!-- MEMBER SUMMARY -->
    <section class="summary-grid">

      <article class="summary-card">
        <div class="summary-icon">♙</div>

        <span>Total Members</span>

        <strong>{{ totalMembers }}</strong>

        <small>Approved group members</small>
      </article>

      <article class="summary-card">
        <div class="summary-icon paid-icon">✓</div>

        <span>Paid Members</span>

        <strong>{{ paidMembers }}</strong>

        <small>Completed contributions</small>
      </article>

      <article class="summary-card">
        <div class="summary-icon unpaid-icon">◷</div>

        <span>Unpaid Members</span>

        <strong>{{ unpaidMembers }}</strong>

        <small>Awaiting contribution</small>
      </article>

      <article class="summary-card">
        <div class="summary-icon progress-icon">↗</div>

        <span>Payment Progress</span>

        <strong>{{ paymentProgress }}%</strong>

        <small>Member payment records</small>
      </article>

    </section>

    <!-- CURRENT USER MEMBERSHIP -->
    <section
      v-if="currentMember"
      class="current-member-card"
    >
      <div class="member-avatar">
        {{ getInitials(currentMember.name) }}
      </div>

      <div class="current-member-details">
        <span class="eyebrow">YOUR MEMBERSHIP</span>

        <strong>{{ currentMember.name }}</strong>

        <p>
          {{ getMemberRole(currentMember.id) }}
          · Member ID #{{ currentMember.id }}
        </p>
      </div>

      <span
        class="status-badge"
        :class="String(currentMember.status).toLowerCase()"
      >
        {{ currentMember.status }}
      </span>
    </section>

    <div
      class="member-management-grid"
      :class="{ 'has-owner-controls': isGroupOwner && group.status !== 'Closed' }"
    >
    <!-- MEMBER DIRECTORY -->
    <section class="directory-card">

      <div class="directory-heading">
        <div>
          <span class="eyebrow">MEMBER DIRECTORY</span>

          <h2>All Group Members</h2>

          <p>
            Only approved members appear in this directory.
          </p>
        </div>

        <span class="member-count">
          {{ totalMembers }} Members
        </span>
      </div>

      <!-- SEARCH AND FILTER -->
      <div class="toolbar">
        <input
          v-model="searchQuery"
          type="search"
          placeholder="Search member name or ID..."
          aria-label="Search members"
        />

        <select
          v-model="selectedFilter"
          aria-label="Filter members by payment status"
        >
          <option value="All">All Members</option>
          <option value="Paid">Paid</option>
          <option value="Unpaid">Unpaid</option>
        </select>
      </div>

      <!-- MEMBERS TABLE -->
      <div
        v-if="filteredMembers.length"
        class="table-wrapper"
        id="members-table-wrapper"
      >
        <table>
          <thead>
            <tr>
              <th>MEMBER</th>
              <th>MEMBER ID</th>
              <th>ROLE</th>
              <th v-if="(isGroupOwner || isGroupAdmin) && group.status !== 'Closed'">ACTIONS</th>
            </tr>
          </thead>

          <tbody>
            <tr
              v-for="member in displayedMembers"
              :key="member.id"
            >
              <td>
                <div class="member-identity">
                  <div class="member-avatar">
                    {{ getInitials(member.name) }}
                  </div>

                  <div>
                    <strong>{{ member.name }}</strong>

                    <small v-if="member.id === currentUser?.id">
                      You
                    </small>
                  </div>
                </div>
              </td>

              <td>#{{ member.id }}</td>

              <td>
                <span class="member-role">
                  {{ getMemberRole(member.id) }}
                </span>
              </td>

              <td v-if="(isGroupOwner || isGroupAdmin) && group.status !== 'Closed'">
                <div v-if="member.id !== group.ownerId" class="member-actions">
                  <button
                    v-if="isGroupOwner && !group.adminIds?.includes(member.id)"
                    type="button"
                    @click="openMemberAction('promote', member)"
                  >
                    Make Admin
                  </button>
                  <button type="button" class="remove-action" @click="openMemberAction('remove', member)">
                    Remove
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div
        v-if="filteredMembers.length > 15"
        class="member-list-footer"
      >
        <p aria-live="polite">
          Showing {{ displayedMembers.length }} of {{ filteredMembers.length }} members.
        </p>
        <button
          type="button"
          :aria-expanded="showAllMembers"
          aria-controls="members-table-wrapper"
          @click="showAllMembers = !showAllMembers"
        >
          {{ showAllMembers ? 'Show first 15 members' : `View all ${filteredMembers.length} members` }}
        </button>
      </div>

      <!-- EMPTY DIRECTORY -->
      <div
        v-if="!filteredMembers.length"
        class="empty-state"
      >
        <h3>No members to display.</h3>
      </div>

    </section>

      <!-- OWNER APPROVAL SECTION -->
      <section
        v-if="isGroupOwner && group.status !== 'Closed'"
        class="approval-card"
      >
        <div class="approval-heading">
          <div>
            <span class="eyebrow">OWNER CONTROLS</span>
            <h2>Membership Approval Requests</h2>
            <p>
              Review and decide who is allowed to join your group.
            </p>
          </div>

          <span class="request-count">
            {{ pendingRequests.length }} Pending
          </span>
        </div>

        <div
          v-if="pendingRequests.length"
          class="request-list"
        >
          <article
            v-for="request in pendingRequests"
            :key="request.id"
            class="request-item"
          >
            <div class="request-avatar">
              {{ getInitials(request.userName) }}
            </div>

            <div class="request-details">
              <strong>{{ request.userName }}</strong>
              <small>
                {{ request.userEmail || `User #${request.userId}` }}
              </small>
              <small>
                Requested:
                {{ new Date(request.requestedAt).toLocaleString('en-PH') }}
              </small>
              <span class="pending-label">
                Awaiting owner approval
              </span>
            </div>

            <div class="request-actions">
              <button
                type="button"
                class="approve-button"
                @click="approveRequest(request.id)"
              >
                Approve
              </button>
              <button
                type="button"
                class="reject-button"
                @click="rejectRequest(request.id)"
              >
                Reject
              </button>
            </div>
          </article>
        </div>

        <div v-else class="empty-requests">
          <span class="empty-icon">✓</span>
          <strong>No pending requests</strong>
          <p>New membership applications will appear here.</p>
        </div>
      </section>
    </div>

    <p class="demo-disclaimer">
      Academic demonstration only. Membership requests and approvals
      currently use frontend mock data. Backend authorization and
      persistent storage are required for production security.
    </p>

    <Teleport to="body">
      <div
        v-if="showAddMemberModal"
        class="modal-backdrop"
        @click.self="closeAddMemberModal"
      >
        <section
          class="add-member-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-member-title"
        >
          <div class="modal-heading">
            <div class="modal-icon" aria-hidden="true">♙</div>
            <button
              type="button"
              class="modal-close"
              aria-label="Close Add Person dialog"
              @click="closeAddMemberModal"
            >
              ×
            </button>
          </div>

          <span class="eyebrow">MEMBER MANAGEMENT</span>
          <h2 id="add-member-title">Add a Person</h2>
          <p class="modal-description">
            Search the registered demo-user directory and select the people
            you want to add to this group.
          </p>

          <label class="modal-search-label" for="add-member-search">
            Search by name or email
          </label>
          <input
            id="add-member-search"
            v-model="addMemberSearch"
            class="modal-search"
            type="search"
            placeholder="Search available people..."
          />

          <div class="search-results">
            <label
              v-for="person in availableGroupUsers"
              :key="person.id"
              class="person-option"
              :class="{ selected: selectedUserIds.includes(person.id) }"
            >
              <span class="member-avatar">
                {{ getInitials(person.name) }}
              </span>
              <span class="person-details">
                <strong>{{ person.name }}</strong>
                <small>{{ person.email }}</small>
              </span>
              <input
                type="checkbox"
                :checked="selectedUserIds.includes(person.id)"
                @change="toggleSelectedUser(person.id)"
              />
            </label>

            <div v-if="availableGroupUsers.length === 0" class="empty-members">
              <strong>No available people found</strong>
              <p>
                They may already belong to this group or may not be in the
                demo directory.
              </p>
            </div>
          </div>

          <div class="modal-footer">
            <span class="selected-count">
              <strong>{{ selectedUserIds.length }}</strong>
              selected
            </span>
            <div class="modal-actions">
              <button
                type="button"
                class="modal-cancel-button"
                @click="closeAddMemberModal"
              >
                Cancel
              </button>
              <button
                type="button"
                class="modal-submit-button"
                :disabled="selectedUserIds.length === 0"
                @click="submitAddedMembers"
              >
                Add Members
              </button>
            </div>
          </div>
        </section>
      </div>
    </Teleport>

    <Teleport to="body">
      <div
        v-if="memberAction"
        class="modal-backdrop"
        @click.self="memberAction = null"
      >
        <section class="add-member-modal member-action-modal" role="dialog" aria-modal="true">
          <span class="eyebrow">CONFIRM GROUP ACTION</span>
          <h2>{{ memberAction.type === 'remove' ? 'Remove member?' : 'Assign Group Administrator?' }}</h2>
          <p class="modal-description">
            {{ memberAction.type === 'remove'
              ? `${memberAction.member.name} will lose access to this group. Historical contributions and transactions will be preserved.`
              : `${memberAction.member.name} will receive member-management, contribution, and group activity authority for this group.` }}
          </p>
          <div class="modal-footer">
            <span></span>
            <div class="modal-actions">
              <button type="button" class="modal-cancel-button" @click="memberAction = null">Cancel</button>
              <button
                type="button"
                :class="memberAction.type === 'remove' ? 'modal-remove-button' : 'modal-submit-button'"
                @click="confirmMemberAction"
              >
                {{ memberAction.type === 'remove' ? 'Remove Member' : 'Assign Administrator' }}
              </button>
            </div>
          </div>
        </section>
      </div>
    </Teleport>
  </main>

  <!-- ACCESS DENIED -->
  <main v-else class="not-found">
    <div class="access-icon">!</div>

    <h1>Group Not Found or Access Restricted</h1>

    <p>
      You must be an approved member of this group to access
      its membership information.
    </p>

    <NuxtLink to="/groups" class="back-button">
      Return to My Groups
    </NuxtLink>
  </main>
</template>

<style scoped>
.member-actions{display:flex;gap:6px}.member-actions button{min-height:32px;padding:0 8px;border:1px solid #dce7e1;border-radius:7px;background:#fff;color:#438d75;font-size:9px;font-weight:800}.member-actions .remove-action{border-color:#f0c8c4;color:#b42318}.member-action-modal{max-width:430px}.modal-remove-button{min-height:38px;padding:0 12px;border:1px solid #b42318;border-radius:8px;background:#b42318;color:#fff;font-weight:800}
.members-page {
  width: 100%;
  color: #263a33;
}

.breadcrumb {
  display: flex;
  flex-wrap: wrap;
  gap: 9px;
  margin-bottom: 19px;
  color: #89958e;
  font-size: 11px;
}

.breadcrumb a {
  color: #60766a;
  text-decoration: none;
}

.group-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 15px;
  margin-bottom: 22px;
}

.group-identity {
  display: flex;
  align-items: center;
  gap: 13px;
}

.member-avatar,
.request-avatar {
  width: 45px;
  height: 45px;
  display: grid;
  flex-shrink: 0;
  place-items: center;
  border-radius: 12px;
  background: #e3f5ed;
  color: #245642;
  font-weight: 750;
}

.group-title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 9px;
}

.group-title h1 {
  margin: 0;
  color: #203b33;
  font-size: 22px;
}

.group-identity p {
  margin: 6px 0 0;
  color: #78877f;
  font-size: 11px;
}

.active-badge,
.role-badge {
  padding: 6px 10px;
  border-radius: 20px;
  background: #e3f5e9;
  color: #28774e;
  font-size: 10px;
  font-weight: 700;
}

.back-button {
  display: inline-flex;
  align-items: center;
  min-height: 37px;
  padding: 0 13px;
  border: 1px solid #d8e2dc;
  border-radius: 8px;
  background: white;
  color: #344a40;
  font-size: 11px;
  text-decoration: none;
}

.page-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 15px;
  margin: 25px 0 16px;
}

.page-heading-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
}

.add-member-button,
.modal-submit-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 38px;
  padding: 0 14px;
  border: 1px solid #19382e;
  border-radius: 8px;
  background: #19382e;
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}

.add-member-button:hover,
.modal-submit-button:hover:not(:disabled) {
  background: #285747;
}

.modal-submit-button:disabled {
  opacity: .5;
  cursor: not-allowed;
}

.eyebrow {
  display: block;
  color: #428d75;
  font-size: 9px;
  font-weight: 750;
  letter-spacing: .9px;
}

.page-heading h2,
.invitation-info h2,
.approval-heading h2,
.directory-heading h2,
.progress-heading h2 {
  margin: 6px 0;
  color: #203b33;
  font-size: 18px;
}

.page-heading p,
.invitation-info p,
.approval-heading p,
.directory-heading p {
  margin: 0;
  color: #829087;
  font-size: 11px;
  line-height: 1.6;
}

.message-banner {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 15px;
  margin-top: 16px;
  border-radius: 8px;
  font-size: 12px;
}

.message-banner.success {
  background: #e7f6ec;
  color: #26764b;
}

.message-banner.error {
  background: #fff0ed;
  color: #a63d32;
}

.message-banner button {
  border: 0;
  background: transparent;
  color: inherit;
  font-size: 18px;
  cursor: pointer;
}

.invitation-card,
.approval-card,
.directory-card,
.progress-card {
  padding: 20px;
  margin-top: 17px;
  border: 1px solid #e3eae6;
  border-radius: 12px;
  background: white;
}

.closed-group-note {
  padding: 18px 20px;
  margin-top: 17px;
  border: 1px solid #e8dfcc;
  border-radius: 12px;
  background: #fbf8f0;
  color: #665834;
}

.closed-group-note strong {
  font-size: 12px;
}

.closed-group-note p {
  margin: 5px 0 0;
  color: #82775f;
  font-size: 11px;
}

.invitation-card {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 25px;
  align-items: center;
  border-color: #dceae2;
  background: #f8fbf9;
}

.member-management-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: start;
  gap: 17px;
  margin-top: 17px;
}

.member-management-grid.has-owner-controls {
  grid-template-columns: minmax(0, 1.7fr) minmax(270px, .85fr);
}

.member-management-grid > .approval-card,
.member-management-grid > .directory-card {
  margin-top: 0;
}

.invitation-code-area {
  padding: 15px;
  border: 1px dashed #9eb9aa;
  border-radius: 10px;
  background: white;
}

.invitation-code-content {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 120px;
  align-items: center;
  gap: 12px;
  margin-top: 9px;
}

.invitation-code-details {
  min-width: 0;
}

.invitation-code-area > span {
  color: #829087;
  font-size: 9px;
  font-weight: 750;
  letter-spacing: .8px;
}

.code-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin: 9px 0;
}

.code-row strong {
  color: #19382e;
  font-size: 23px;
  letter-spacing: 2px;
  overflow-wrap: anywhere;
}

.invitation-code-area small {
  color: #89958e;
  font-size: 10px;
  line-height: 1.5;
}

.invitation-qr {
  text-align: center;
}

.invitation-qr img {
  display: block;
  width: 120px;
  height: 120px;
  margin: 0 auto 5px;
  border: 1px solid #e3eae6;
  border-radius: 7px;
  background: white;
}

.invitation-qr > small {
  color: #78877f;
  font-size: 9px;
}

.qr-error {
  display: grid;
  min-height: 120px;
  place-items: center;
  margin: 0;
  color: #78877f;
  font-size: 10px;
  line-height: 1.5;
}

.copy-button,
.approve-button,
.reject-button {
  min-height: 36px;
  padding: 0 13px;
  border: 0;
  border-radius: 7px;
  cursor: pointer;
  font-size: 10px;
  font-weight: 700;
}

.copy-button,
.approve-button {
  background: #19382e;
  color: white;
}

.copy-button:hover,
.approve-button:hover {
  background: #2b5948;
}

.approval-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.request-count,
.member-count {
  padding: 7px 10px;
  border-radius: 7px;
  background: #fff3dc;
  color: #9a6b16;
  font-size: 10px;
  font-weight: 700;
}

.request-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 18px;
}

.request-item {
  display: flex;
  align-items: center;
  padding: 13px;
  border: 1px solid #edf0ee;
  border-radius: 9px;
}

.request-details {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.request-details strong {
  color: #344a40;
  font-size: 12px;
}

.request-details small {
  color: #89958e;
  font-size: 10px;
  overflow-wrap: anywhere;
}

.pending-label {
  color: #a66b0c;
  font-size: 9px;
  font-weight: 700;
}

.request-actions {
  display: flex;
  gap: 8px;
}

.reject-button {
  border: 1px solid #f0d8d5;
  background: #fff2f0;
  color: #ad493e;
}

.empty-requests,
.empty-state {
  padding: 30px 15px;
  text-align: center;
}

.empty-icon {
  display: block;
  color: #39946a;
  font-size: 26px;
}

.empty-requests strong {
  display: block;
  margin-top: 8px;
  color: #344a40;
  font-size: 13px;
}

.empty-requests p,
.empty-state p {
  color: #89958e;
  font-size: 10px;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 13px;
  margin-top: 17px;
}

.summary-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: 16px;
  border: 1px solid #e3eae6;
  border-radius: 11px;
  background: white;
}

.summary-icon {
  width: 32px;
  height: 32px;
  display: grid;
  place-items: center;
  margin-bottom: 12px;
  border-radius: 9px;
  background: #edf5f0;
  color: #39745b;
}

.paid-icon {
  background: #e3f5e9;
  color: #28774e;
}

.unpaid-icon {
  background: #fff2d9;
  color: #a66b0c;
}

.progress-icon {
  background: #eaf1fa;
  color: #456b9a;
}

.summary-card > span {
  color: #78877f;
  font-size: 10px;
}

.summary-card > strong {
  margin-top: 6px;
  color: #203a32;
  font-size: 23px;
}

.summary-card small {
  margin-top: 5px;
  color: #89958e;
  font-size: 9px;
}

.current-member-card {
  display: flex;
  align-items: center;
  gap: 13px;
  padding: 15px;
  margin-top: 16px;
  border: 1px solid #dceae2;
  border-radius: 11px;
  background: #f8fbf9;
}

.member-avatar {
  border-radius: 50%;
}

.current-member-details {
  flex: 1;
  min-width: 0;
}

.current-member-details strong {
  display: block;
  margin-top: 5px;
  font-size: 12px;
}

.current-member-details p {
  margin: 4px 0 0;
  color: #89958e;
  font-size: 10px;
}

.status-badge {
  padding: 6px 10px;
  border-radius: 20px;
  font-size: 9px;
  font-weight: 700;
}

.paid {
  background: #e3f5e9;
  color: #28774e;
}

.unpaid {
  background: #fff2d9;
  color: #a66b0c;
}

.directory-heading,
.progress-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.toolbar {
  display: flex;
  gap: 11px;
  margin: 19px 0;
}

.toolbar input,
.toolbar select {
  min-height: 39px;
  padding: 0 12px;
  border: 1px solid #dfe7e1;
  border-radius: 8px;
  background: white;
  color: #344a40;
  font-size: 11px;
}

.toolbar input {
  flex: 1;
  min-width: 0;
}

.table-wrapper {
  overflow-x: auto;
}

.member-list-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-top: 12px;
  color: #78877f;
  font-size: 12px;
}

.member-list-footer p {
  margin: 0;
}

.member-list-footer button {
  min-height: 40px;
  padding: 0 13px;
  border: 1px solid #d6e0da;
  border-radius: 8px;
  background: #fff;
  color: #287454;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}

table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
}

thead {
  background: #f5f8f6;
}

th,
td {
  padding: 13px 11px;
  border-bottom: 1px solid #edf0ee;
  font-size: 10px;
  white-space: nowrap;
}

th {
  color: #89958e;
  font-size: 9px;
}

td {
  color: #344a40;
}

.member-identity {
  display: flex;
  align-items: center;
  gap: 10px;
}

.member-identity > div:last-child {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.member-identity strong {
  font-size: 10px;
}

.member-identity small {
  color: #438d75;
}

.member-role {
  padding: 5px 8px;
  border-radius: 6px;
  background: #edf5f0;
  color: #39745b;
  font-size: 9px;
}

.progress-heading {
  margin-top: 8px;
}

.progress-heading strong {
  color: #28774e;
  font-size: 21px;
}

.progress-track {
  height: 10px;
  margin-top: 18px;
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

.progress-footer {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-top: 11px;
  color: #89958e;
  font-size: 10px;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 300;
  display: grid;
  place-items: center;
  padding: 16px;
  background: #10251dcc;
  backdrop-filter: blur(4px);
}

.add-member-modal {
  display: flex;
  flex-direction: column;
  width: min(100%, 530px);
  max-height: 88vh;
  max-height: 88dvh;
  overflow: hidden;
  padding: 24px;
  border: 1px solid #e3eae6;
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 20px 70px #0003;
}

.modal-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
}

.modal-icon {
  display: grid;
  width: 42px;
  height: 42px;
  place-items: center;
  border-radius: 11px;
  background: #e8f5ed;
  color: #315f4a;
  font-size: 20px;
}

.modal-close {
  width: 35px;
  height: 35px;
  border: 0;
  border-radius: 8px;
  background: #f3f6f4;
  color: #64736a;
  font-size: 22px;
}

.add-member-modal h2 {
  margin: 6px 0 8px;
  color: #203b33;
  font-size: 23px;
}

.modal-description {
  margin: 0 0 14px;
  color: #78877f;
  font-size: 11px;
  line-height: 1.6;
}

.modal-search-label {
  margin-bottom: 6px;
  color: #52635a;
  font-size: 10px;
}

.modal-search {
  width: 100%;
  min-height: 40px;
  padding: 0 11px;
  border: 1px solid #dce6df;
  border-radius: 8px;
}

.search-results {
  min-height: 95px;
  margin-top: 8px;
  overflow-y: auto;
}

.person-option {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 10px 8px;
  border: 1px solid transparent;
  border-radius: 9px;
  cursor: pointer;
}

.person-option:hover,
.person-option.selected {
  border-color: #d5e9dc;
  background: #f4faf6;
}

.member-avatar {
  width: 36px;
  height: 36px;
  flex: 0 0 36px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: #e9f2ec;
  color: #326148;
  font-size: 10px;
  font-weight: 700;
}

.person-details {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.person-details strong,
.person-details small {
  overflow-wrap: anywhere;
}

.person-details strong {
  color: #344a40;
  font-size: 11px;
}

.person-details small {
  color: #89958e;
  font-size: 10px;
}

.person-option input {
  width: 18px;
  height: 18px;
  accent-color: #245a43;
}

.modal-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px solid #edf1ed;
}

.selected-count {
  color: #78877f;
  font-size: 11px;
}

.selected-count strong {
  color: #28734d;
  font-size: 16px;
}

.modal-actions {
  display: flex;
  gap: 8px;
}

.modal-cancel-button {
  min-height: 38px;
  padding: 0 13px;
  border: 1px solid #d8e2dc;
  border-radius: 8px;
  background: #fff;
  color: #40564a;
  font-size: 11px;
}

.demo-disclaimer {
  margin-top: 17px;
  color: #89958e;
  font-size: 10px;
  line-height: 1.6;
}

.not-found {
  padding: 60px 20px;
  text-align: center;
}

.not-found h1 {
  color: #203b33;
}

.not-found p {
  color: #78877f;
  font-size: 12px;
  line-height: 1.6;
}

.access-icon {
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  margin: 0 auto 15px;
  border-radius: 50%;
  background: #fff2d9;
  color: #a66b0c;
  font-weight: 800;
}

@media (max-width: 1050px) {
  .member-management-grid.has-owner-controls {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 900px) {
  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 700px) {
  .group-header,
  .page-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .page-heading-actions {
    width: 100%;
    justify-content: space-between;
    flex-wrap: wrap;
  }

  .invitation-card {
    grid-template-columns: 1fr;
  }

  .request-item {
    align-items: flex-start;
    flex-wrap: wrap;
  }

  .request-actions {
    width: 100%;
  }

  .request-actions button {
    flex: 1;
  }

  .toolbar {
    flex-direction: column;
  }

  .toolbar select {
    width: 100%;
  }

  .table-wrapper {
    overflow-x: auto;
  }

  .member-list-footer {
    align-items: flex-start;
    flex-direction: column;
  }

  .member-list-footer button {
    width: 100%;
  }
}

@media (max-width: 480px) {
  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 9px;
  }

  .summary-card {
    padding: 12px;
  }

  .invitation-card,
  .approval-card,
  .directory-card,
  .progress-card {
    padding: 13px;
  }

  .code-row {
    align-items: flex-start;
    flex-direction: column;
  }

  .invitation-code-content {
    grid-template-columns: 1fr;
  }

  .invitation-qr {
    justify-self: start;
  }

  .code-row strong {
    font-size: 20px;
  }

  .directory-heading,
  .approval-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .modal-footer {
    align-items: stretch;
    flex-direction: column;
  }

  .modal-actions > button {
    flex: 1;
  }

  .progress-footer {
    flex-direction: column;
  }

  .current-member-card {
    flex-wrap: wrap;
  }
}
</style>

<style>
.closed-readonly-banner { margin:12px 0; padding:12px 15px; border:1px solid #e7dfc9; border-radius:9px; background:#fff9ec; color:#765b2b; font-size:11px; }
</style>
