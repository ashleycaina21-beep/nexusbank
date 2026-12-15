
<script setup lang="ts">
import { ref, computed } from 'vue'
import { useAuth } from '~/composables/useAuth'
import { useWallet } from '~/composables/useWallet'
import { useToast } from '~/composables/useToast'

// Connect to the same shared wallet used by Deposit
const { balance, loadLiveData } = useWallet()
const { users } = useAuth()
const { request } = useApi()
const toast = useToast()

const amount = ref<number | null>(null)
const destination = ref('')
const reason = ref('')
const transferType = ref<'nexusbank' | 'ewallet'>('ewallet')
const recipientId = ref<number | null>(null)
const recipientAccount = ref('')
const ewalletProvider = ref('GCash')
const recipientName = ref('')

const showConfirmation = ref(false)
const showSuccess = ref(false)
const isSubmitting = ref(false)
const showOtpEntry = ref(false)
const withdrawalOtp = ref('')
const developmentOtp = ref('')
const withdrawalReference = ref('')

// Store the completed withdrawal for the success receipt
const completedWithdrawalAmount = ref(0)
const completedRemainingBalance = ref(0)

const minimumWithdrawal = 50
const maximumWithdrawal = 50000

const withdrawalAmount = computed(() => {
  return Number(amount.value) || 0
})

const remainingBalance = computed(() => {
  return balance.value - withdrawalAmount.value
})

const formattedCurrentBalance = computed(() => {
  return formatCurrency(balance.value)
})

const formattedWithdrawalAmount = computed(() => {
  return formatCurrency(withdrawalAmount.value)
})

const formattedRemainingBalance = computed(() => {
  return formatCurrency(remainingBalance.value)
})

const isValidAmount = computed(() => {
  return (
    withdrawalAmount.value >= minimumWithdrawal &&
    withdrawalAmount.value <= maximumWithdrawal &&
    withdrawalAmount.value <= balance.value
  )
})

const canContinue = computed(() => {
  if (!isValidAmount.value) return false

  if (transferType.value === 'nexusbank') {
    return recipientId.value !== null && recipientName.value.trim().length > 0
  }

  return (
    recipientName.value.trim().length >= 2 &&
    recipientAccount.value.trim().length >= 6 &&
    Boolean(ewalletProvider.value)
  )
})

const channelCode = computed(() => {
  if (ewalletProvider.value === 'Maya') return 'PH_PAYMAYA'
  if (ewalletProvider.value === 'Bank Transfer (BDO)') return 'PH_BDO'
  if (ewalletProvider.value === 'Bank Transfer (BPI)') return 'PH_BPI'
  return 'PH_GCASH'
})

const canSubmitOtp = computed(() => /^\d{6}$/.test(withdrawalOtp.value))

const destinationSummary = computed(() => {
  if (transferType.value === 'nexusbank') {
    return `NexusBank account · ${recipientName.value} (${recipientAccount.value || 'Registered account'})`
  }
  return `${ewalletProvider.value} · ${recipientName.value} · ${recipientAccount.value}`
})

const nexusbankRecipients = computed(() =>
  users.value.map(user => ({
    id: user.id,
    name: user.name,
    email: user.email
  }))
)

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value)
}

function continueWithdrawal() {
  if (!canContinue.value) return

  showConfirmation.value = true
}

function selectNexusbankRecipient() {
  const recipient = nexusbankRecipients.value.find(user => user.id === recipientId.value)
  recipientName.value = recipient?.name ?? ''
  recipientAccount.value = recipient?.email ?? ''
}

function createIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, character => {
    const random = Math.floor(Math.random() * 16)
    return (character === 'x' ? random : (random & 0x3) | 0x8).toString(16)
  })
}

function getWithdrawalPayload() {
  const nexusTransfer = transferType.value === 'nexusbank'
  const selectedChannelCode = nexusTransfer ? 'PH_GCASH' : channelCode.value

  return {
    amount: withdrawalAmount.value,
    channelCode: selectedChannelCode,
    accountHolderName: recipientName.value.trim(),
    accountNumber: recipientAccount.value.trim(),
    destinationType: nexusTransfer ? 'NEXUS_ACCOUNT' : 'EXTERNAL',
    recipientIdentifier: nexusTransfer ? recipientAccount.value.trim() : undefined,
    channel: nexusTransfer ? undefined : selectedChannelCode,
    note: reason.value.trim()
  }
}

async function requestWithdrawalOtp() {
  if (!canContinue.value || showSuccess.value) return
  isSubmitting.value = true

  try {
    const otpResult = await request<{ devOtp?: string }>('/accounts/me/withdraw/otp', {
      method: 'POST',
      body: getWithdrawalPayload()
    })

    developmentOtp.value = otpResult.devOtp || ''
    withdrawalOtp.value = otpResult.devOtp || ''
    showOtpEntry.value = true
  } catch (error: unknown) {
    toast.error(
      'Could not request verification code',
      (error as { message?: string }).message || 'Please try again.'
    )
  } finally {
    isSubmitting.value = false
  }
}

async function submitWithdrawal() {
  if (!canSubmitOtp.value || isSubmitting.value) return
  isSubmitting.value = true

  try {
    const result = await request<{ referenceNo?: string; reference?: string; id?: string | number }>(
      '/accounts/me/withdraw',
      {
        method: 'POST',
        headers: {
          'Idempotency-Key': createIdempotencyKey()
        },
        body: {
          ...getWithdrawalPayload(),
          otp: withdrawalOtp.value
        }
      }
    )

    withdrawalReference.value = String(result.referenceNo || result.reference || result.id || '')
    completedWithdrawalAmount.value = withdrawalAmount.value
    await loadLiveData()
    completedRemainingBalance.value = balance.value

    showConfirmation.value = false
    showOtpEntry.value = false
    showSuccess.value = true
    toast.success(
      'Withdrawal submitted',
      `${formatCurrency(completedWithdrawalAmount.value)} was submitted to ${destinationSummary.value}${withdrawalReference.value ? ` · Ref ${withdrawalReference.value}` : ''}.`
    )
  } catch (error: unknown) {
    toast.error(
      'Withdrawal failed',
      (error as { message?: string }).message || 'The withdrawal could not be submitted.'
    )
  } finally {
    isSubmitting.value = false
  }
}

function cancelWithdrawal() {
  amount.value = null
  destination.value = ''
  reason.value = ''
  recipientId.value = null
  recipientName.value = ''
  recipientAccount.value = ''

  showConfirmation.value = false
  showSuccess.value = false
  showOtpEntry.value = false
  withdrawalOtp.value = ''
  developmentOtp.value = ''
}

function closeSuccess() {
  showSuccess.value = false

  amount.value = null
  destination.value = ''
  reason.value = ''
  showOtpEntry.value = false
  withdrawalOtp.value = ''
  developmentOtp.value = ''
}
</script>

<template>
  <div class="withdraw-page">

    <!-- PAGE HEADING -->
    <section class="page-heading">

      <h1>Withdraw Funds</h1>

      <p>
        Move funds out of your personal wallet.
      </p>

    </section>

    <!-- WITHDRAWAL CONTENT -->
    <section class="withdraw-layout">

      <!-- WITHDRAWAL FORM CARD -->
      <div class="withdraw-card">

        <!-- CARD HEADING -->
        <div class="card-heading">

          <div class="step-number">1</div>

          <div>
            <h2>Withdrawal details</h2>
            <p>Enter the information below to continue.</p>
          </div>

        </div>

        <div class="card-divider"></div>

        <!-- WITHDRAWAL FORM -->
        <form @submit.prevent="continueWithdrawal">

          <!-- AMOUNT -->
          <div class="form-group">

            <label for="withdraw-amount">
              Amount
            </label>

            <div class="amount-input-wrapper">

              <span class="currency-symbol">₱</span>

              <input
                id="withdraw-amount"
                v-model.number="amount"
                type="number"
                min="50"
                max="50000"
                step="0.01"
                placeholder="0.00"
                required
              />

            </div>

            <p class="field-hint">
              Enter an amount between ₱50.00 and ₱50,000.00.
            </p>

            <p
              v-if="amount !== null && withdrawalAmount > balance"
              class="field-error"
            >
              Insufficient balance. Your available balance is
              {{ formattedCurrentBalance }}.
            </p>

            <p
              v-else-if="amount !== null && !isValidAmount"
              class="field-error"
            >
              Please enter an amount between ₱50.00 and ₱50,000.00.
            </p>

          </div>

          <!-- DESTINATION -->
          <div class="form-group transfer-destination">
            <label>Destination type</label>
            <div class="destination-tabs">
              <button type="button" :class="{ active: transferType === 'nexusbank' }" @click="transferType = 'nexusbank'">NexusBank account</button>
              <button type="button" :class="{ active: transferType === 'ewallet' }" @click="transferType = 'ewallet'">External payout</button>
            </div>

            <template v-if="transferType === 'nexusbank'">
              <label for="recipient-account">Select recipient</label>
              <select id="recipient-account" v-model="recipientId" @change="selectNexusbankRecipient">
                <option :value="null" disabled>Select a NexusBank account</option>
                <option v-for="recipient in nexusbankRecipients" :key="recipient.id" :value="recipient.id">
                  {{ recipient.name }} · {{ recipient.email }}
                </option>
              </select>
              <p v-if="recipientName" class="recipient-confirmation">
                Recipient: <strong>{{ recipientName }}</strong><br />
                Account: {{ recipientAccount }}
              </p>
            </template>

            <template v-else>
              <label for="ewallet-provider">E-wallet provider</label>
              <select id="ewallet-provider" v-model="ewalletProvider">
                <option>GCash</option>
                <option>Maya</option>
                <option>Bank Transfer (BDO)</option>
                <option>Bank Transfer (BPI)</option>
              </select>
              <label for="ewallet-name">Recipient name</label>
              <input id="ewallet-name" v-model="recipientName" type="text" maxlength="100" placeholder="Account holder name" />
              <label for="ewallet-account">Recipient account / mobile number</label>
              <input id="ewallet-account" v-model="recipientAccount" type="text" maxlength="30" placeholder="09XX XXX XXXX" />
            </template>
          </div>

          <!-- REASON -->
          <div class="form-group">

            <div class="label-row">

              <label for="withdraw-reason">
                Reason
              </label>

              <span class="optional-label">Optional</span>

            </div>

            <textarea
              id="withdraw-reason"
              v-model="reason"
              placeholder="Add a short reason for this withdrawal"
              rows="4"
              maxlength="250"
            ></textarea>

          </div>

          <!-- FORM ACTIONS -->
          <div class="form-actions">

            <button
              type="button"
              class="cancel-button"
              @click="cancelWithdrawal"
            >
              Cancel
            </button>

            <button
              type="submit"
              class="continue-button"
              :disabled="!canContinue"
            >
              Continue

              <span class="arrow-icon">→</span>
            </button>

          </div>

        </form>

      </div>

      <!-- WITHDRAWAL SUMMARY CARD -->
      <aside class="summary-card">

        <div class="summary-icon">

          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.7"
            aria-hidden="true"
          >
            <path d="M12 21V9" />
            <path d="m7 14 5-5 5 5" />
            <path d="M5 5h14" />
          </svg>

        </div>

        <h2>Withdrawal Summary</h2>

        <p class="summary-description">
          Preview your estimated balance after withdrawal.
          Your funds will only be deducted after confirmation.
        </p>

        <div class="summary-divider"></div>

        <div class="summary-row">

          <span>Current balance</span>

          <strong>{{ formattedCurrentBalance }}</strong>

        </div>

        <div class="summary-row">
          <span>Estimated withdrawal</span>

          <strong class="withdrawal-value">
            {{ withdrawalAmount > 0 ? '−' + formattedWithdrawalAmount : formattedWithdrawalAmount }}
          </strong>
        </div>

        <div class="summary-divider"></div>

        <div class="summary-total">

          <span>Remaining balance</span>

          <strong>{{ formattedRemainingBalance }}</strong>

        </div>

      </aside>

    </section>

    <!-- CONFIRMATION MODAL -->
    <div
      v-if="showConfirmation"
      class="modal-overlay"
      @click.self="cancelWithdrawal"
    >

      <div class="modal-card">

        <div class="modal-icon">

          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            aria-hidden="true"
          >
            <path d="M12 21V9" />
            <path d="m7 14 5-5 5 5" />
            <path d="M5 5h14" />
          </svg>

        </div>

        <h2>{{ showOtpEntry ? 'Verify Withdrawal' : 'Confirm Withdrawal' }}</h2>

        <p class="modal-description">
          <template v-if="showOtpEntry">
            Enter the 6-digit code sent to your registered email to authorize this payout.
          </template>
          <template v-else>
            Review your destination and amount before requesting a verification code.
          </template>
        </p>

        <div v-if="!showOtpEntry" class="confirmation-details">

          <div>
            <span>Withdrawal amount</span>
            <strong>{{ formattedWithdrawalAmount }}</strong>
          </div>

          <div>
            <span>Destination</span>
            <strong>{{ destinationSummary }}</strong>
          </div>

          <div v-if="reason">
            <span>Reason</span>
            <strong>{{ reason }}</strong>
          </div>

          <div>
            <span>Remaining balance</span>
            <strong>{{ formattedRemainingBalance }}</strong>
          </div>

        </div>

        <div v-else class="otp-entry">
          <label for="withdrawal-otp">6-digit verification code</label>
          <input
            id="withdrawal-otp"
            v-model="withdrawalOtp"
            type="text"
            inputmode="numeric"
            autocomplete="one-time-code"
            maxlength="6"
            pattern="[0-9]{6}"
            placeholder="000000"
            @input="withdrawalOtp = withdrawalOtp.replace(/\D/g, '').slice(0, 6)"
          />
          <p v-if="developmentOtp" class="development-otp">
            Development OTP: <strong>{{ developmentOtp }}</strong>
          </p>
        </div>

        <div class="modal-actions">

          <button
            type="button"
            class="cancel-button"
            @click="cancelWithdrawal"
            :disabled="isSubmitting"
          >
            Cancel
          </button>

          <button
            type="button"
            class="continue-button"
            @click="showOtpEntry ? submitWithdrawal() : requestWithdrawalOtp()"
            :disabled="isSubmitting || (showOtpEntry && !canSubmitOtp)"
          >
            {{
              isSubmitting
                ? (showOtpEntry ? 'Submitting payout...' : 'Requesting code...')
                : (showOtpEntry ? 'Confirm Withdrawal' : 'Request OTP')
            }}
          </button>

        </div>

      </div>

    </div>

    <!-- SUCCESS MODAL -->
    <div
      v-if="showSuccess"
      class="modal-overlay"
      @click.self="closeSuccess"
    >

      <div class="modal-card success-card">

        <div class="success-icon">✓</div>

        <h2>Withdrawal Submitted</h2>

        <p class="modal-description">
          Your payout request was sent to the backend for processing.
        </p>

        <div class="success-amount">
          {{ formatCurrency(completedWithdrawalAmount) }}
        </div>

        <p class="success-balance">
          Remaining balance:
          {{ formatCurrency(completedRemainingBalance) }}
        </p>
        <p v-if="withdrawalReference" class="success-balance">
          Reference: {{ withdrawalReference }}
        </p>

        <NuxtLink to="/dashboard" class="continue-button success-button" @click="closeSuccess">
          Back to Dashboard
        </NuxtLink>
        <button type="button" class="cancel-button success-done-button" @click="closeSuccess">
          Done
        </button>

      </div>

    </div>

  </div>
</template>

<style scoped>
.destination-tabs{display:flex;gap:8px;margin-bottom:10px}.destination-tabs button{flex:1;min-height:40px;border:1px solid #dfe7e2;border-radius:8px;background:#fff;color:#64736b;font-size:11px;font-weight:800}.destination-tabs button.active{border-color:#438d75;background:#edf7f2;color:#19352e}.transfer-destination select{width:100%;height:44px;border:1px solid #dfe7e2;border-radius:8px;background:#fff}.recipient-confirmation{padding:10px;border-radius:8px;background:#edf7f2;color:#64736b;font-size:10px}.recipient-confirmation strong{color:#19352e}
.withdraw-page {
  width: 100%;
  color: #263a33;
}

/* PAGE HEADING */
.page-heading {
  margin-bottom: 21px;
}

.page-heading h1 {
  margin: 0 0 7px;
  color: #203b33;
  font-size: 22px;
  font-weight: 750;
  letter-spacing: -0.7px;
}

.page-heading p {
  margin: 0;
  color: #78877f;
  font-size: 12px;
}

/* MAIN LAYOUT */
.withdraw-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.65fr) minmax(270px, 1fr);
  align-items: start;
  gap: 17px;
}

/* WITHDRAWAL CARD */
.withdraw-card,
.summary-card {
  background: white;
  border: 1px solid #e3eae6;
  border-radius: 13px;
  box-shadow: 0 7px 20px rgba(29, 54, 44, 0.045);
}

.withdraw-card {
  padding: 20px;
}

.card-heading {
  display: flex;
  align-items: center;
  gap: 11px;
}

.step-number {
  width: 29px;
  height: 29px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: #e2f4eb;
  color: #245b46;
  font-size: 11px;
  font-weight: 750;
}

.card-heading h2 {
  margin: 0 0 5px;
  color: #263a33;
  font-size: 14px;
  font-weight: 700;
}

.card-heading p {
  margin: 0;
  color: #7c8b83;
  font-size: 10px;
}

.card-divider,
.summary-divider {
  width: 100%;
  height: 1px;
  background: #e9eeea;
}

.card-divider {
  margin: 19px 0;
}

/* FORM */
.withdraw-card form {
  display: flex;
  flex-direction: column;
  gap: 17px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.form-group label {
  color: #34453d;
  font-size: 10px;
  font-weight: 700;
}

.amount-input-wrapper {
  height: 36px;
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 0 10px;
  border: 1px solid #dce4df;
  border-radius: 7px;
  background: white;
}

.amount-input-wrapper:focus-within {
  border-color: #47977e;
  box-shadow: 0 0 0 2px #e5f4ec;
}

.currency-symbol {
  color: #314b3e;
  font-size: 14px;
  font-weight: 750;
}

.amount-input-wrapper input {
  width: 100%;
  height: 100%;
  border: none;
  outline: none;
  background: transparent;
  color: #263a33;
  font-size: 12px;
  font-weight: 600;
}

.amount-input-wrapper input::-webkit-inner-spin-button,
.amount-input-wrapper input::-webkit-outer-spin-button {
  appearance: none;
  margin: 0;
}

.amount-input-wrapper input {
  appearance: textfield;
}

.field-hint {
  margin: 0;
  color: #7b8982;
  font-size: 9px;
}

.field-error {
  margin: 0;
  color: #c65353;
  font-size: 10px;
  line-height: 1.5;
}

.form-group > input,
.form-group textarea {
  width: 100%;
  border: 1px solid #dce4df;
  border-radius: 7px;
  outline: none;
  background: white;
  color: #263a33;
  font-family: inherit;
  font-size: 11px;
  transition: border-color 0.2s;
}

.form-group > input {
  height: 36px;
  padding: 0 10px;
}

.form-group textarea {
  min-height: 72px;
  padding: 11px 10px;
  resize: vertical;
}

.form-group > input:focus,
.form-group textarea:focus {
  border-color: #47977e;
  box-shadow: 0 0 0 2px #e5f4ec;
}

.form-group input::placeholder,
.form-group textarea::placeholder {
  color: #929d97;
}

.label-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.optional-label {
  color: #87948d;
  font-size: 9px;
}

/* FORM BUTTONS */
.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 2px;
}

.cancel-button,
.continue-button {
  min-height: 36px;
  display: inline-flex;
  justify-content: center;
  align-items: center;
  gap: 8px;
  padding: 0 14px;
  border-radius: 8px;
  font-size: 10px;
  font-weight: 650;
  cursor: pointer;
  transition: 0.2s ease;
}

.cancel-button {
  border: 1px solid #9caaa2;
  background: white;
  color: #30463b;
}

.cancel-button:hover {
  background: #f1f6f3;
}

.continue-button {
  border: 1px solid #19352e;
  background: #19352e;
  color: white;
}

.continue-button:hover:not(:disabled) {
  background: #2d5748;
}

.continue-button:disabled {
  border-color: #a3ada8;
  background: #a3ada8;
  color: white;
  cursor: not-allowed;
}

.arrow-icon {
  font-size: 15px;
}

/* SUMMARY CARD */
.summary-card {
  padding: 20px;
}

.summary-icon {
  width: 32px;
  height: 32px;
  display: grid;
  place-items: center;
  margin-bottom: 14px;
  border-radius: 8px;
  background: #e2f4eb;
  color: #39836a;
}

.summary-icon svg {
  width: 16px;
  height: 16px;
}

.summary-card h2 {
  margin: 0 0 6px;
  color: #263a33;
  font-size: 14px;
  font-weight: 700;
}

.summary-description {
  margin: 0;
  color: #819087;
  font-size: 9px;
}

.summary-divider {
  margin: 17px 0 13px;
}

.summary-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  margin-bottom: 13px;
  font-size: 9px;
}

.summary-row span,
.summary-total span {
  color: #7b8982;
}

.summary-row strong {
  color: #35473e;
  font-size: 10px;
  font-weight: 700;
  text-align: right;
}

.summary-row .withdrawal-value {
  color: #35473e;
}

.summary-total {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}

.summary-total span {
  font-size: 9px;
}

.summary-total strong {
  color: #254439;
  font-size: 15px;
  font-weight: 800;
  text-align: right;
}

/* MODALS */
.modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 200;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 20px;
  background: rgba(20, 42, 34, 0.48);
}

.modal-card {
  width: 100%;
  max-width: 410px;
  padding: 27px;
  border-radius: 14px;
  background: white;
  box-shadow: 0 15px 50px rgba(0, 0, 0, 0.15);
}

.modal-icon {
  width: 40px;
  height: 40px;
  display: grid;
  place-items: center;
  margin-bottom: 15px;
  border-radius: 10px;
  background: #e2f4eb;
  color: #39836a;
}

.modal-icon svg {
  width: 19px;
  height: 19px;
}

.modal-card h2 {
  margin: 0 0 7px;
  color: #203b33;
  font-size: 19px;
}

.modal-description {
  margin: 0 0 19px;
  color: #7b8982;
  font-size: 11px;
  line-height: 1.6;
}

.confirmation-details {
  display: flex;
  flex-direction: column;
  gap: 13px;
  padding: 14px;
  border-radius: 9px;
  background: #f5f8f6;
}

.confirmation-details div {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  font-size: 10px;
}

.confirmation-details span {
  color: #7b8982;
}

.confirmation-details strong {
  max-width: 60%;
  color: #30463b;
  text-align: right;
  overflow-wrap: anywhere;
}

.otp-entry {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.otp-entry label {
  color: #34453d;
  font-size: 10px;
  font-weight: 700;
}

.otp-entry input {
  width: 100%;
  min-height: 42px;
  padding: 0 12px;
  border: 1px solid #dce4df;
  border-radius: 8px;
  outline: none;
  color: #263a33;
  font: inherit;
  font-size: 18px;
  letter-spacing: 0.3em;
  text-align: center;
}

.otp-entry input:focus {
  border-color: #47977e;
  box-shadow: 0 0 0 2px #e5f4ec;
}

.development-otp {
  margin: 0;
  padding: 9px 10px;
  border-radius: 7px;
  background: #fff8e8;
  color: #765a21;
  font-size: 10px;
}

.success-button {
  display: flex;
  align-items: center;
  justify-content: center;
  text-decoration: none;
}

.success-done-button {
  width: 100%;
  margin-top: 8px;
}

.demo-notice {
  margin: 14px 0;
  color: #8a958f;
  font-size: 9px;
  line-height: 1.6;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 17px;
}

/* SUCCESS */
.success-card {
  text-align: center;
}

.success-icon {
  width: 48px;
  height: 48px;
  display: grid;
  place-items: center;
  margin: 0 auto 16px;
  border-radius: 50%;
  background: #e2f4eb;
  color: #28815a;
  font-size: 25px;
  font-weight: 700;
}

.success-amount {
  margin: 18px 0 7px;
  color: #254439;
  font-size: 25px;
  font-weight: 800;
}

.success-balance {
  color: #7b8982;
  font-size: 10px;
}

.success-button {
  width: 100%;
  margin-top: 14px;
}

/* RESPONSIVE */
@media (max-width: 900px) {
  .withdraw-layout {
    grid-template-columns: minmax(0, 1.4fr) minmax(240px, 1fr);
    gap: 12px;
  }

  .withdraw-card,
  .summary-card {
    padding: 16px;
  }
}

@media (max-width: 650px) {
  .withdraw-layout {
    grid-template-columns: 1fr;
  }

  .page-heading h1 {
    font-size: 20px;
  }
}
</style>
