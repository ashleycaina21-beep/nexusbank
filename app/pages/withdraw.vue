
<script setup lang="ts">
import { ref, computed } from 'vue'
import { useWallet } from '~/composables/useWallet'
import { useToast } from '~/composables/useToast'

// Connect to the same shared wallet used by Deposit
const { balance, recordWithdrawal } = useWallet()
const toast = useToast()

const ewalletProviders = [
  'GCash',
  'Maya',
  'GrabPay',
  'ShopeePay',
  'GoTyme',
  'Coins.ph',
  'PalawanPay',
  'DiskarTech'
] as const

const amount = ref<number | null>(null)
const reason = ref('')
const withdrawalMethod = ref<'identifier' | 'ewallet'>('identifier')
const ewalletProvider = ref<(typeof ewalletProviders)[number]>('GCash')
const recipientIdentifier = ref('')
const recipientName = ref('')
const recipientReference = ref('')
const recipientMobile = ref('')

const showConfirmation = ref(false)
const showSuccess = ref(false)

// Store the completed withdrawal for the success receipt
const completedWithdrawalAmount = ref(0)
const completedRemainingBalance = ref(0)
const completedWithdrawalReference = ref('')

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

const isValidRecipient = computed(() => {
  if (withdrawalMethod.value === 'identifier') {
    const identifier = recipientIdentifier.value.trim()
    if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(identifier)) return true
    return isValidMobileNumber(identifier)
  }

  return isValidMobileNumber(recipientMobile.value)
})

const isValidEwalletDetails = computed(() =>
  recipientName.value.trim().length > 0 &&
  recipientReference.value.trim().length > 0
)

function isValidMobileNumber(value: string) {
  const normalized = value.trim().replace(/[\s()-]/g, '')
  const isPhilippineMobile =
    /^(?:09\d{9}|\+639\d{9})$/.test(normalized)
  const isInternationalMobile =
    /^\+[1-9]\d{7,14}$/.test(normalized)

  return isPhilippineMobile || isInternationalMobile
}

const canContinue = computed(() => {
  return (
    isValidAmount.value &&
    isValidRecipient.value &&
    (withdrawalMethod.value !== 'ewallet' || isValidEwalletDetails.value)
  )
})

const destinationSummary = computed(() => {
  if (withdrawalMethod.value === 'ewallet') {
    return `${ewalletProvider.value} E-Wallet`
  }

  return `Email Address / Mobile Number · ${recipientIdentifier.value.trim()}`
})

const withdrawalRecipient = computed(() => withdrawalMethod.value === 'ewallet'
  ? recipientMobile.value.trim()
  : recipientIdentifier.value.trim())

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

function confirmWithdrawal() {
  if (!canContinue.value || showSuccess.value) return

  const transactionId = recordWithdrawal(
    withdrawalAmount.value,
    destinationSummary.value,
    reason.value,
    withdrawalRecipient.value,
    withdrawalMethod.value === 'ewallet'
      ? {
          ewalletProvider: ewalletProvider.value,
          recipientName: recipientName.value.trim(),
          recipientMobile: recipientMobile.value.trim(),
          recipientReference: recipientReference.value.trim()
        }
      : undefined
  )

  if (!transactionId) {
    toast.error('Transfer failed', 'Check the amount and recipient details.')
    return
  }

  // Save the completed transaction details for the receipt
  completedWithdrawalAmount.value = withdrawalAmount.value
  completedRemainingBalance.value = balance.value
  completedWithdrawalReference.value = transactionId

  showConfirmation.value = false
  showSuccess.value = true
  toast.success('Simulated withdrawal completed', `${formatCurrency(completedWithdrawalAmount.value)} was recorded for ${destinationSummary.value}.`)
}

function cancelWithdrawal() {
  amount.value = null
  reason.value = ''
  recipientIdentifier.value = ''
  recipientName.value = ''
  recipientReference.value = ''
  recipientMobile.value = ''
  completedWithdrawalReference.value = ''

  showConfirmation.value = false
  showSuccess.value = false
}

function closeSuccess() {
  showSuccess.value = false

  amount.value = null
  reason.value = ''
  recipientIdentifier.value = ''
  recipientName.value = ''
  recipientReference.value = ''
  recipientMobile.value = ''
  completedWithdrawalReference.value = ''
}
</script>

<template>
  <div class="withdraw-page">

    <!-- PAGE HEADING -->
    <section class="page-heading">
      <div>
        <h1>Withdraw Funds</h1>
        <p>Move funds out of your personal wallet.</p>
      </div>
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

          <!-- WITHDRAWAL DESTINATION -->
          <div class="form-group transfer-destination">
            <label>Withdrawal method</label>
            <div class="destination-tabs" role="group" aria-label="Withdrawal method">
              <button
                type="button"
                :class="{ active: withdrawalMethod === 'identifier' }"
                :aria-pressed="withdrawalMethod === 'identifier'"
                @click="withdrawalMethod = 'identifier'; recipientName = ''; recipientReference = ''; recipientMobile = ''"
              >
                Email Address / Mobile Number
              </button>
              <button
                type="button"
                :class="{ active: withdrawalMethod === 'ewallet' }"
                :aria-pressed="withdrawalMethod === 'ewallet'"
                @click="withdrawalMethod = 'ewallet'; recipientIdentifier = ''"
              >
                E-Wallet Provider
              </button>
            </div>

            <template v-if="withdrawalMethod === 'identifier'">
              <label for="withdraw-recipient">
                Email address or mobile number
              </label>
              <input
                id="withdraw-recipient"
                v-model="recipientIdentifier"
                type="text"
                inputmode="text"
                autocomplete="off"
                maxlength="254"
                required
                placeholder="Enter an email address or mobile number"
                aria-describedby="recipient-help"
              />
              <p id="recipient-help" class="field-hint">
                Enter the recipient's email address or mobile number.
              </p>
              <p v-if="recipientIdentifier && !isValidRecipient" class="field-error">
                Enter a valid email address or mobile number.
              </p>
            </template>

            <template v-else>
              <label for="withdraw-ewallet-provider">
                E-Wallet provider
              </label>
              <select id="withdraw-ewallet-provider" v-model="ewalletProvider">
                <option
                  v-for="provider in ewalletProviders"
                  :key="provider"
                  :value="provider"
                >
                  {{ provider }}
                </option>
              </select>

              <label for="withdraw-recipient-name">Recipient name</label>
              <input
                id="withdraw-recipient-name"
                v-model="recipientName"
                type="text"
                autocomplete="name"
                maxlength="120"
                required
                placeholder="Enter the recipient's name"
              />

              <label for="withdraw-recipient-mobile">Recipient mobile number</label>
              <input
                id="withdraw-recipient-mobile"
                v-model="recipientMobile"
                type="tel"
                inputmode="tel"
                autocomplete="tel"
                maxlength="20"
                required
                placeholder="09XX XXX XXXX or +639XX XXX XXXX"
                aria-describedby="recipient-mobile-help"
              />
              <p id="recipient-mobile-help" class="field-hint">
                Enter the mobile number registered to this E-Wallet.
              </p>
              <p v-if="recipientMobile && !isValidRecipient" class="field-error">
                Enter a valid Philippine mobile number or international number with country code.
              </p>

              <label for="withdraw-recipient-reference">Reference</label>
              <input
                id="withdraw-recipient-reference"
                v-model="recipientReference"
                type="text"
                autocomplete="off"
                maxlength="120"
                required
                placeholder="Enter the transfer reference"
                aria-describedby="recipient-reference-help"
              />
              <p id="recipient-reference-help" class="field-hint">
                Required. This mock records the reference but does not verify it with the provider.
              </p>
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
      @click.self="showConfirmation = false"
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

        <h2>Confirm Withdrawal</h2>

        <p class="modal-description">
          Please review your withdrawal details before proceeding.
        </p>

        <div class="confirmation-details">

          <div>
            <span>Withdrawal amount</span>
            <strong>{{ formattedWithdrawalAmount }}</strong>
          </div>

          <div>
            <span>Destination</span>
            <strong>{{ destinationSummary }}</strong>
          </div>

          <template v-if="withdrawalMethod === 'ewallet'">
            <div>
              <span>Recipient name</span>
              <strong>{{ recipientName }}</strong>
            </div>
            <div>
              <span>Reference</span>
              <strong>{{ recipientReference }}</strong>
            </div>
            <div>
              <span>Recipient mobile number</span>
              <strong>{{ recipientMobile }}</strong>
            </div>
          </template>

          <div v-if="reason">
            <span>Reason</span>
            <strong>{{ reason }}</strong>
          </div>

          <div>
            <span>Remaining balance</span>
            <strong>{{ formattedRemainingBalance }}</strong>
          </div>

        </div>

        <p class="demo-notice">
          Simulated withdrawal only. This demonstration does not transfer money to the entered recipient.
        </p>

        <div class="modal-actions">

          <button
            type="button"
            class="cancel-button"
            @click="showConfirmation = false"
          >
            Go Back
          </button>

          <button
            type="button"
            class="continue-button"
            @click="confirmWithdrawal"
          >
            Confirm Withdrawal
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

        <h2>Withdrawal Successful!</h2>

        <p class="modal-description">
          Your simulated withdrawal was recorded and deducted from the displayed wallet balance. No money was transferred.
        </p>

        <div class="success-amount">
          {{ formatCurrency(completedWithdrawalAmount) }}
        </div>

        <p class="success-balance">
          Remaining balance:
          {{ formatCurrency(completedRemainingBalance) }}
        </p>

        <p v-if="completedWithdrawalReference" class="success-reference">
          NexusBank transaction ID: <strong>{{ completedWithdrawalReference }}</strong>
        </p>

        <NuxtLink
          v-if="completedWithdrawalReference"
          class="receipt-link"
          :to="`/receipts/${encodeURIComponent(completedWithdrawalReference)}`"
        >
          View transaction receipt
        </NuxtLink>

        <button
          type="button"
          class="continue-button success-button"
          @click="closeSuccess"
        >
          Done
        </button>

      </div>

    </div>

  </div>
</template>

<style scoped>
.destination-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 10px;
}

.destination-tabs button {
  flex: 1;
  min-width: 0;
  min-height: 44px;
  border: 1px solid #dfe7e2;
  border-radius: 8px;
  background: #fff;
  color: #52645b;
  font-size: 14px;
  font-weight: 700;
}

.destination-tabs button.active {
  border-color: #438d75;
  background: #edf7f2;
  color: #19352e;
}

.transfer-destination select {
  width: 100%;
  height: 48px;
  padding: 0 10px;
  border: 1px solid #dfe7e2;
  border-radius: 8px;
  background: #fff;
  color: #263a33;
  font: inherit;
}

.transfer-destination select:focus-visible {
  border-color: #47977e;
  outline: 2px solid #e5f4ec;
}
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
  font-size: 15px;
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
  font-size: 18px;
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
  font-size: 14px;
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
  font-size: 15px;
  font-weight: 700;
}

.amount-input-wrapper {
  height: 48px;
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
  font-size: 16px;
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
  font-size: 13px;
  line-height: 1.5;
}

.field-error {
  margin: 0;
  color: #a33131;
  font-size: 13px;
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
  font-size: 15px;
  transition: border-color 0.2s;
}

.form-group > input {
  height: 48px;
  padding: 0 10px;
}

.form-group textarea {
  min-height: 72px;
  padding: 12px 12px 12px 18px;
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
  min-height: 44px;
  display: inline-flex;
  justify-content: center;
  align-items: center;
  gap: 8px;
  padding: 0 14px;
  border-radius: 8px;
  font-size: 14px;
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
  font-size: 18px;
  font-weight: 700;
}

.summary-description {
  margin: 0;
  color: #819087;
  font-size: 14px;
  line-height: 1.5;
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
  font-size: 14px;
}

.summary-row span,
.summary-total span {
  color: #7b8982;
}

.summary-row strong {
  color: #35473e;
  font-size: 14px;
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
  font-size: 14px;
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
  font-size: 22px;
}

.modal-description {
  margin: 0 0 19px;
  color: #7b8982;
  font-size: 15px;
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
  font-size: 14px;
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

.demo-notice {
  margin: 14px 0;
  color: #8a958f;
  font-size: 13px;
  line-height: 1.6;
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
  font-size: 14px;
}

.success-reference {
  color: #58685f;
  font-size: 14px;
  overflow-wrap: anywhere;
}

.receipt-link {
  display: inline-block;
  margin-bottom: 8px;
  color: #285747;
  font-size: 14px;
  font-weight: 700;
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
    font-size: 22px;
  }
}
</style>
