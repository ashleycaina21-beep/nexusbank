
<script setup lang="ts">
import { useGroups } from '~/composables/useGroups'
import { useAuth } from '~/composables/useAuth'
import { useGroupSettlement } from '~/composables/useGroupSettlement'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const route = useRoute()
const router = useRouter()

const { groups } = useGroups()
const { currentUser } = useAuth()
const { getSettlement } = useGroupSettlement()

const reason = ref('')
const confirmName = ref('')
const terminationCode = ref('')
const enteredCode = ref('')
const confirmationChecked = ref(false)
const confirmationOpen = ref(false)
const confirmationExpiresAt = ref(0)
const currentTime = ref(Date.now())
const codeCopied = ref(false)
const feedback = ref('')
const feedbackType = ref<'success' | 'error'>('error')
const submitting = ref(false)
const issuedCodes = useState<string[]>('nexusbank-termination-issued-codes', () => [])
const consumedCodes = useState<string[]>('nexusbank-termination-consumed-codes', () => [])
let clockInterval: ReturnType<typeof setInterval> | undefined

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

const settlement = computed(() =>
  group.value ? getSettlement(group.value) : null
)

const isCodeExpired = computed(() =>
  !confirmationExpiresAt.value ||
  currentTime.value >= confirmationExpiresAt.value
)

onMounted(() => {
  clockInterval = setInterval(() => {
    currentTime.value = Date.now()
  }, 1000)
})

onBeforeUnmount(() => {
  if (clockInterval) clearInterval(clockInterval)
  invalidateConfirmation()
})

function invalidateConfirmation() {
  terminationCode.value = ''
  enteredCode.value = ''
  confirmationChecked.value = false
  confirmationOpen.value = false
  confirmationExpiresAt.value = 0
  codeCopied.value = false
}

function generateConfirmationCode() {
  let code = ''
  do {
    const values = new Uint32Array(1)
    if (globalThis.crypto?.getRandomValues) {
      globalThis.crypto.getRandomValues(values)
      code = String(values[0] % 100000000).padStart(8, '0')
    } else {
      code = String(Math.floor(Math.random() * 100000000)).padStart(8, '0')
    }
  } while (issuedCodes.value.includes(code) || consumedCodes.value.includes(code))

  issuedCodes.value.push(code)
  return code
}

function beginTermination() {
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

  const currentSettlement = getSettlement(group.value)
  if (!currentSettlement.canTerminate) {
    const failedCheck = currentSettlement.checks.find(check => !check.passed)
    feedback.value = failedCheck
      ? `Termination blocked: ${failedCheck.detail}`
      : 'Termination is blocked until all financial requirements are satisfied.'
    feedbackType.value = 'error'
    return
  }

  invalidateConfirmation()
  terminationCode.value = generateConfirmationCode()
  confirmationExpiresAt.value = Date.now() + 5 * 60 * 1000
  confirmationOpen.value = true
  feedback.value = ''
}

async function copyConfirmationCode() {
  try {
    await navigator.clipboard.writeText(terminationCode.value)
    codeCopied.value = true
    feedback.value = 'Confirmation code copied. Enter it in the field below.'
    feedbackType.value = 'success'
  } catch {
    feedback.value = 'Could not copy the code automatically. Enter the displayed code manually.'
    feedbackType.value = 'error'
  }
}

function confirmTermination() {
  if (!group.value || !isOwner.value || !confirmationOpen.value) return

  if (isCodeExpired.value) {
    feedback.value = 'The confirmation code expired. Start a new confirmation attempt.'
    feedbackType.value = 'error'
    invalidateConfirmation()
    return
  }

  if (
    !terminationCode.value ||
    consumedCodes.value.includes(terminationCode.value) ||
    enteredCode.value.trim() !== terminationCode.value
  ) {
    feedback.value = 'The confirmation code is incorrect or has already been used.'
    feedbackType.value = 'error'
    return
  }

  if (!confirmationChecked.value) {
    feedback.value = 'Confirm that you understand this action is irreversible.'
    feedbackType.value = 'error'
    return
  }

  if (confirmName.value.trim() !== group.value.name || !reason.value.trim()) {
    feedback.value = 'Confirm the exact group name and provide a termination reason.'
    feedbackType.value = 'error'
    return
  }

  const currentSettlement = getSettlement(group.value)
  if (!currentSettlement.canTerminate) {
    const failedCheck = currentSettlement.checks.find(check => !check.passed)
    feedback.value = failedCheck
      ? `Termination blocked: ${failedCheck.detail}`
      : 'Financial requirements are no longer satisfied.'
    feedbackType.value = 'error'
    invalidateConfirmation()
    return
  }

  submitting.value = true
  consumedCodes.value.push(terminationCode.value)
  group.value.status = 'Closed'
  group.value.closedAt = new Date().toISOString()
  group.value.terminationReason = reason.value.trim()

  feedback.value = 'Group successfully terminated. Financial history remains available.'
  feedbackType.value = 'success'
  submitting.value = false
  invalidateConfirmation()
}
</script>

<template>
  <main class="termination-page">
    <NuxtLink to="/groups" class="back">
      ← Back to My Groups
    </NuxtLink>

    <section class="termination-card">
      <div class="warning-icon">!</div>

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
          <div v-if="settlement">
            <span>Available Balance</span>
            <strong>₱{{ settlement.availableBalance.toFixed(2) }}</strong>
          </div>
          <div v-if="settlement">
            <span>Remaining Collection</span>
            <strong>₱{{ settlement.remainingCollection.toFixed(2) }}</strong>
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
          @submit.prevent="beginTermination"
        >
          <section v-if="settlement" class="settlement-checklist" aria-labelledby="settlement-title">
            <h2 id="settlement-title">Financial settlement checklist</h2>
            <ul>
              <li
                v-for="check in settlement.checks"
                :key="check.key"
                :class="{ complete: check.passed, blocked: !check.passed }"
              >
                <span aria-hidden="true">{{ check.passed ? '✓' : '!' }}</span>
                <div>
                  <strong>{{ check.label }}</strong>
                  <small>{{ check.detail }}</small>
                </div>
              </li>
            </ul>
            <p v-if="!settlement.canTerminate" class="settlement-blocked" role="status">
              Termination is unavailable until every financial requirement is satisfied.
              Do not settle this by changing balances manually.
            </p>
          </section>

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
            Termination is irreversible in this demonstration. Existing financial records
            remain available, and closed groups become read-only.
          </div>

          <button
            type="submit"
            class="terminate-button"
            :disabled="submitting || !settlement?.canTerminate"
          >
            {{ submitting ? 'Processing...' : 'Review Termination' }}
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

    <div
      v-if="confirmationOpen"
      class="confirmation-overlay"
      @click.self="invalidateConfirmation"
    >
      <section
        class="confirmation-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="termination-confirmation-title"
      >
        <h2 id="termination-confirmation-title">Confirm Irreversible Termination</h2>
        <p>
          This simulated security check is not a real OTP. If successful, the group closes
          permanently and remains available only as read-only history.
        </p>

        <div class="confirmation-code">
          <span>Temporary confirmation code</span>
          <strong>{{ terminationCode }}</strong>
          <button type="button" class="copy-code-button" @click="copyConfirmationCode">
            {{ codeCopied ? 'Copied' : 'Copy code' }}
          </button>
        </div>
        <p class="code-expiry" :class="{ expired: isCodeExpired }">
          {{ isCodeExpired
            ? 'Code expired. Close this dialog and start again.'
            : 'Code expires in 5 minutes. Enter it below or use Copy code.' }}
        </p>

        <label for="termination-code-entry">Enter confirmation code</label>
        <input
          id="termination-code-entry"
          v-model="enteredCode"
          type="text"
          inputmode="numeric"
          autocomplete="one-time-code"
          maxlength="8"
          required
        />

        <label class="irreversible-check">
          <input v-model="confirmationChecked" type="checkbox" />
          <span>I understand this action is irreversible and the group will become read-only.</span>
        </label>

        <div class="confirmation-actions">
          <button type="button" class="cancel-confirmation" @click="invalidateConfirmation">
            Cancel
          </button>
          <button
            type="button"
            class="terminate-button"
            :disabled="submitting || isCodeExpired || enteredCode.trim() !== terminationCode || !confirmationChecked"
            @click="confirmTermination"
          >
            {{ submitting ? 'Processing...' : 'Terminate Group' }}
          </button>
        </div>
      </section>
    </div>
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

.settlement-checklist {
  margin: 20px 0;
  padding: 16px;
  border: 1px solid #e5ebe6;
  border-radius: 10px;
  background: #fbfcfb;
}

.settlement-checklist h2 {
  margin: 0 0 12px;
  font-size: 18px;
}

.settlement-checklist ul {
  display: grid;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.settlement-checklist li {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.settlement-checklist li > span {
  display: grid;
  width: 23px;
  height: 23px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 50%;
  background: #e6f4ea;
  color: #26724a;
  font-weight: 800;
}

.settlement-checklist li.blocked > span {
  background: #fff0ed;
  color: #a94438;
}

.settlement-checklist li div {
  display: grid;
  gap: 3px;
}

.settlement-checklist small {
  color: #64746a;
  font-size: 13px;
}

.settlement-blocked {
  margin: 14px 0 0;
  color: #a13e37;
  font-weight: 650;
}

.confirmation-overlay {
  position: fixed;
  inset: 0;
  z-index: 500;
  display: grid;
  place-items: center;
  padding: 18px;
  background: rgba(17, 32, 25, .56);
}

.confirmation-modal {
  width: min(100%, 520px);
  max-height: min(90vh, 760px);
  overflow: auto;
  padding: 24px;
  border-radius: 14px;
  background: white;
  box-shadow: 0 18px 56px rgba(0, 0, 0, .2);
}

.confirmation-modal h2 {
  margin: 0 0 9px;
  font-size: 22px;
}

.confirmation-modal > p {
  color: #64746a;
  line-height: 1.6;
}

.confirmation-code {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding: 14px;
  border-radius: 9px;
  background: #f2f7f3;
}

.confirmation-code span {
  flex-basis: 100%;
  color: #64746a;
  font-size: 13px;
}

.confirmation-code strong {
  font-size: 24px;
  letter-spacing: 3px;
}

.copy-code-button,
.cancel-confirmation {
  min-height: 42px;
  padding: 0 14px;
  border: 1px solid #d7e0d9;
  border-radius: 8px;
  background: #fff;
  color: #344a40;
  font-size: 14px;
  font-weight: 700;
}

.code-expiry {
  font-size: 13px;
}

.code-expiry.expired {
  color: #a13e37;
  font-weight: 700;
}

.confirmation-modal > label:not(.irreversible-check) {
  margin-top: 16px;
}

.confirmation-modal > input {
  min-height: 46px;
  font-size: 16px;
  letter-spacing: 2px;
}

.irreversible-check {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin: 18px 0;
  line-height: 1.5;
}

.irreversible-check input {
  width: 18px;
  height: 18px;
  flex: 0 0 auto;
  margin-top: 2px;
}

.confirmation-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 18px;
}

.confirmation-actions .terminate-button {
  width: auto;
  margin: 0;
  padding: 0 16px;
}

.confirmation-actions .terminate-button:disabled {
  opacity: .5;
  cursor: not-allowed;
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
