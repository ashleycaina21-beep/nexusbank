
<script setup lang="ts">
import { useGroups } from '~/composables/useGroups'
import { useAuth } from '~/composables/useAuth'
import { computed, ref } from 'vue'

const route = useRoute()
const router = useRouter()

const { groups } = useGroups()
const { currentUser } = useAuth()

const reason = ref('')
const confirmName = ref('')
const feedback = ref('')
const feedbackType = ref<'success' | 'error'>('error')
const submitting = ref(false)

const group = computed(() =>
  groups.value.find(item => item.id === Number(route.params.id))
)

const isOwner = computed(() =>
  !!group.value &&
  group.value.ownerId === currentUser.value?.id
)

function isGroupClosed(group: { status?: string }) {
  return group.status === 'Closed'
}

const isClosed = computed(() =>
  group.value ? isGroupClosed(group.value) : false
)

function terminateGroup() {
  if (!group.value || !isOwner.value) {
    feedback.value = 'Only the group owner can terminate this group.'
    feedbackType.value = 'error'
    return
  }

  if (isGroupClosed(group.value)) {
    feedback.value = 'This group has already been closed.'
    feedbackType.value = 'error'
    return
  }

  if (confirmName.value.trim() !== group.value.name) {
    feedback.value = 'Enter the exact group name to confirm termination.'
    feedbackType.value = 'error'
    return
  }

  if (!reason.value.trim()) {
    feedback.value = 'Please provide a termination reason.'
    feedbackType.value = 'error'
    return
  }

  const confirmed = window.confirm(
    `Are you sure you want to terminate "${group.value.name}"? This action cannot be undone.`
  )

  if (!confirmed) return

  submitting.value = true

  group.value.status = 'Closed'
  group.value.closedAt = new Date().toISOString()
  group.value.terminationReason = reason.value.trim()

  feedback.value = 'Group successfully terminated.'
  feedbackType.value = 'success'

  submitting.value = false
}
</script>

<template>
  <main class="termination-page">
    <NuxtLink to="/groups" class="back">
      ← Back to My Groups
    </NuxtLink>

    <section class="termination-card">
      <div class="warning-icon">!</div>

      <span class="eyebrow">GROUP MANAGEMENT</span>

      <h1>Terminate Group</h1>

      <template v-if="group">
        <p class="description">
          You are about to terminate
          <strong>{{ group.name }}</strong>.
          Please review the information before proceeding.
        </p>

        <div class="group-information">
          <div>
            <span>Group Name</span>
            <strong>{{ group.name }}</strong>
          </div>

          <div>
            <span>Current Status</span>
            <strong>{{ group.status }}</strong>
          </div>
        </div>

        <div v-if="isClosed" class="notice">
          <strong>This group is already closed.</strong>

          <p v-if="group.closedAt">
            Closed on:
            {{ new Date(group.closedAt).toLocaleString() }}
          </p>

          <p v-if="group.terminationReason">
            Reason: {{ group.terminationReason }}
          </p>

          <NuxtLink
            :to="`/groups/${group.id}/transactions`"
            class="history-link"
          >
            View transaction history
          </NuxtLink>
        </div>

        <div v-else-if="!isOwner" class="notice error">
          Only the group owner is authorized to terminate this group.
        </div>

        <form
          v-else
          @submit.prevent="terminateGroup"
        >
          <label for="reason">
            Reason for Termination
          </label>

          <textarea
            id="reason"
            v-model="reason"
            required
            maxlength="500"
            placeholder="Enter the reason for closing this group."
          />

          <label for="confirmName">
            Confirm Group Name
          </label>

          <input
            id="confirmName"
            v-model="confirmName"
            required
            :placeholder="group.name"
          />

          <div class="notice warning">
            Terminating this group will prevent further group activities.
            Existing financial transaction records will be retained.
          </div>

          <button
            type="submit"
            class="terminate-button"
            :disabled="submitting"
          >
            {{ submitting ? 'Processing...' : 'Terminate Group' }}
          </button>
        </form>

        <div
          v-if="feedback"
          class="feedback"
          :class="feedbackType"
          role="status"
        >
          {{ feedback }}
        </div>
      </template>

      <div v-else class="notice error">
        Group not found.
      </div>

      <NuxtLink to="/groups" class="cancel-link">
        Return to My Groups
      </NuxtLink>
    </section>
  </main>
</template>

<style scoped>
.termination-page {
  max-width: 760px;
  margin: 0 auto;
  padding: 32px 20px;
  color: #243c32;
}

.back,
.cancel-link {
  color: #397a58;
  text-decoration: none;
  font-weight: 600;
}

.termination-card {
  background: white;
  border: 1px solid #e5ebe6;
  border-radius: 16px;
  padding: 30px;
  margin-top: 24px;
  box-shadow: 0 5px 20px rgba(30, 60, 40, .06);
}

.warning-icon {
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: #fff1e8;
  color: #b65d37;
  font-size: 24px;
  font-weight: 700;
}

.eyebrow {
  display: block;
  margin-top: 20px;
  color: #66816f;
  font-size: 12px;
  font-weight: 700;
}

h1 {
  margin: 8px 0 12px;
  font-size: 27px;
}

.description {
  line-height: 1.6;
  color: #64746a;
}

.group-information,
.notice {
  padding: 16px;
  margin: 20px 0;
  border-radius: 10px;
  background: #f5f8f5;
}

.group-information div {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin: 8px 0;
}

.group-information span {
  color: #78877f;
}

.warning {
  background: #fff6e9;
  color: #795b2b;
}

.error {
  background: #fff0ef;
  color: #a13e37;
}

.success {
  color: #277348;
}

label {
  display: block;
  margin: 18px 0 8px;
  font-weight: 600;
}

input,
textarea {
  box-sizing: border-box;
  width: 100%;
  padding: 12px;
  border: 1px solid #d7e0d9;
  border-radius: 8px;
  font: inherit;
}

textarea {
  min-height: 110px;
  resize: vertical;
}

.terminate-button {
  width: 100%;
  margin-top: 18px;
  padding: 13px;
  border: 0;
  border-radius: 8px;
  background: #a94438;
  color: white;
  font-weight: 700;
  cursor: pointer;
}

.terminate-button:disabled {
  opacity: .6;
  cursor: not-allowed;
}

.feedback {
  margin-top: 16px;
  font-weight: 600;
}

.cancel-link {
  display: inline-block;
  margin-top: 22px;
}

@media (max-width: 600px) {
  .termination-page {
    padding: 20px 14px;
  }

  .termination-card {
    padding: 20px;
  }

  h1 {
    font-size: 23px;
  }

.history-link {
  display: inline-block;
  margin-top: 12px;
  color: #397a58;
  font-weight: 700;
  text-decoration: underline;
}
}
</style>
