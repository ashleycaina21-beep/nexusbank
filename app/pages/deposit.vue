<script setup lang="ts">
import { ref, computed } from 'vue'
import { useWallet } from '~/composables/useWallet'
import { useToast } from '~/composables/useToast'
const toast = useToast()

// Connect to the shared wallet
const { balance, recordDeposit } = useWallet()

const amount = ref<number | null>(null)
const source = ref('')
const description = ref('')
const completedDepositReference = ref('')

const fundingSources = [
  { value: 'Bank transfer', label: 'Bank transfer', detail: 'Bank account' },
  { value: 'E-wallet', label: 'E-wallet', detail: 'GCash or Maya' },
  { value: 'Cash deposit', label: 'Cash deposit', detail: 'Cash counter' },
  { value: 'Other demo source', label: 'Other', detail: 'Demo allowance or refund' }
]

const showConfirmation = ref(false)
const showSuccess = ref(false)

const minimumDeposit = 50
const maximumDeposit = 50000

const depositAmount = computed(() => {
  return Number(amount.value) || 0
})

// Calculate the balance after the proposed deposit
const confirmedDepositAmount = ref(0)

const balanceAfterDeposit = computed(() => {
  return balance.value + confirmedDepositAmount.value
})

const formattedCurrentBalance = computed(() => {
  return formatCurrency(balance.value)
})

const formattedDepositAmount = computed(() => {
  return formatCurrency(depositAmount.value)
})

const formattedBalanceAfter = computed(() => {
  return formatCurrency(balanceAfterDeposit.value)
})

const isValidAmount = computed(() => {
  return (
    depositAmount.value >= minimumDeposit &&
    depositAmount.value <= maximumDeposit
  )
})

const canContinue = computed(() => {
  return isValidAmount.value && source.value.trim().length > 0
})

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value)
}

function continueDeposit() {
  if (!canContinue.value) return

  confirmedDepositAmount.value = depositAmount.value
  showConfirmation.value = true
}

function confirmDeposit() {
  if (!canContinue.value) return

  // Record the deposit in the shared demo wallet.
  // This does not process real money.
  const transactionId = recordDeposit(
    depositAmount.value,
    source.value,
    description.value
  )

  if (!transactionId) {
    toast.error('Deposit failed', 'Check the amount and funding source, then try again.')
    return
  }

  completedDepositReference.value = transactionId
  showConfirmation.value = false
  showSuccess.value = true
  toast.success('Personal deposit completed', `${formatCurrency(depositAmount.value)} was added to your personal wallet.`)
}

function cancelDeposit() {
  amount.value = null
  source.value = ''
  description.value = ''
  completedDepositReference.value = ''

  confirmedDepositAmount.value = 0
  showConfirmation.value = false
  showSuccess.value = false
}

function closeSuccess() {
  showSuccess.value = false

  amount.value = null
  source.value = ''
  description.value = ''
  completedDepositReference.value = ''
  
  confirmedDepositAmount.value = 0
}
</script>


<template>
  <div class="deposit-page">

    <!-- PAGE HEADING -->
    <section class="page-heading">
      <div>
        <h1>Make a Deposit</h1>
        <p>Add funds to your personal NexusBank wallet.</p>
      </div>
    </section>

    <!-- DEPOSIT CONTENT -->
    <section class="deposit-layout">

      <!-- DEPOSIT FORM CARD -->
      <div class="deposit-card">

        <!-- CARD HEADING -->
        <div class="card-heading">

          <div class="step-number">1</div>

          <div>
            <h2>Deposit details</h2>
            <p>Enter the information below to continue.</p>
          </div>

        </div>

        <div class="card-divider"></div>

        <!-- DEPOSIT FORM -->
        <form @submit.prevent="continueDeposit">

          <!-- AMOUNT -->
          <div class="form-group">

            <label for="deposit-amount">
              Amount
            </label>

            <div class="amount-input-wrapper">

              <span class="currency-symbol">₱</span>

              <input
                id="deposit-amount"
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
              v-if="amount !== null && !isValidAmount"
              class="field-error"
            >
              Please enter an amount between ₱50.00 and ₱50,000.00.
            </p>

          </div>

          <!-- SOURCE -->
          <fieldset class="form-group source-fieldset">
            <legend>Funding source</legend>
            <div class="source-grid" role="radiogroup" aria-label="Funding source">
              <button
                v-for="option in fundingSources"
                :key="option.value"
                type="button"
                class="source-option"
                :class="{ selected: source === option.value }"
                role="radio"
                :aria-checked="source === option.value"
                @click="source = option.value"
              >
                <strong>{{ option.label }}</strong>
                <span>{{ option.detail }}</span>
              </button>
            </div>
          </fieldset>

          <!-- DESCRIPTION -->
          <div class="form-group">

            <div class="label-row">

              <label for="deposit-description">
                Description
              </label>

              <span class="optional-label">Optional</span>

            </div>

            <textarea
              id="deposit-description"
              v-model="description"
              placeholder="Add a short note about this deposit"
              rows="4"
              maxlength="250"
            ></textarea>

          </div>

          <!-- FORM ACTIONS -->
          <div class="form-actions">

            <button
              type="button"
              class="cancel-button"
              @click="cancelDeposit"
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

      <!-- DEPOSIT SUMMARY CARD -->
      <aside class="summary-card">

        <div class="summary-icon">

          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.7"
            aria-hidden="true"
          >
            <path d="M12 3v12" />
            <path d="m7 10 5 5 5-5" />
            <path d="M5 19h14" />
          </svg>

        </div>

        <h2>Deposit Summary</h2>

        <p class="summary-description">
          Review how this will affect your balance.
        </p>

        <div class="summary-divider"></div>

        <div class="summary-row">

          <span>Current balance</span>

          <strong>{{ formattedCurrentBalance }}</strong>

        </div>

        <div class="summary-row">

          <span>Deposit amount</span>

          <strong class="deposit-value">
            +{{ formattedDepositAmount }}
          </strong>

        </div>

        <div v-if="source" class="summary-row">
          <span>Funding source</span>
          <strong>{{ source }}</strong>
        </div>

        <div class="summary-divider"></div>

        <div class="summary-total">

          <span>Balance after deposit</span>

          <strong>{{ formattedBalanceAfter }}</strong>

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
            <path d="M12 3v12" />
            <path d="m7 10 5 5 5-5" />
            <path d="M5 19h14" />
          </svg>
        </div>

        <h2>Confirm Deposit</h2>

        <p class="modal-description">
          Please review your deposit details before proceeding.
        </p>

        <div class="confirmation-details">

          <div>
            <span>Deposit amount</span>
            <strong>{{ formattedDepositAmount }}</strong>
          </div>

          <div>
            <span>Source</span>
            <strong>{{ source }}</strong>
          </div>

          <div v-if="description">
            <span>Description</span>
            <strong>{{ description }}</strong>
          </div>

          <div>
            <span>New balance</span>
            <strong>{{ formattedBalanceAfter }}</strong>
          </div>

        </div>

        <p class="demo-notice">
          Demo only. No actual money will be transferred.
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
            @click="confirmDeposit"
          >
            Confirm Deposit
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

        <h2>Deposit Successful!</h2>

        <p class="modal-description">
          Your sample deposit has been added to your personal wallet.
        </p>

        <div class="success-amount">
          {{ formatCurrency(depositAmount) }}
        </div>

        <p class="success-balance">
          Updated balance: {{ formattedCurrentBalance }}
        </p>

        <p v-if="completedDepositReference" class="success-reference">
          NexusBank reference: <strong>{{ completedDepositReference }}</strong>
        </p>

        <NuxtLink
          v-if="completedDepositReference"
          class="receipt-link"
          :to="`/receipts/${encodeURIComponent(completedDepositReference)}`"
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
.deposit-page {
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
.deposit-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.65fr) minmax(270px, 1fr);
  align-items: start;
  gap: 17px;
}

/* DEPOSIT CARD */
.deposit-card,
.summary-card {
  background: white;
  border: 1px solid #e3eae6;
  border-radius: 13px;
  box-shadow: 0 7px 20px rgba(29, 54, 44, 0.045);
}

.deposit-card {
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
  font-size: 18px;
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
.deposit-card form {
  display: flex;
  flex-direction: column;
  gap: 17px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.source-fieldset {
  margin: 0;
  padding: 0;
  border: 0;
}

.source-fieldset legend {
  margin-bottom: 7px;
  color: #34453d;
  font-size: 15px;
  font-weight: 700;
}

.source-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.source-option {
  min-height: 68px;
  padding: 10px 11px;
  border: 1px solid #dce4df;
  border-radius: 8px;
  background: #fff;
  color: #34453d;
  text-align: left;
}

.source-option strong,
.source-option span {
  display: block;
}

.source-option strong {
  font-size: 14px;
}

.source-option span {
  margin-top: 3px;
  color: #87958e;
  font-size: 13px;
}

.source-option.selected {
  border-color: #428475;
  background: #edf7f2;
  box-shadow: 0 0 0 2px #e5f4ec;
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
  font-size: 16px;
  transition: border-color 0.2s;
}

.form-group > input {
  height: 48px;
  padding: 0 10px;
}

.form-group textarea {
  min-height: 96px;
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
  font-size: 13px;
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

.summary-row .deposit-value {
  color: #28815a;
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
  position: relative;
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
  margin: 10px 0;
  color: #58685f;
  font-size: 14px;
  overflow-wrap: anywhere;
}

.receipt-link {
  display: inline-block;
  margin-top: 8px;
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
  .deposit-layout {
    grid-template-columns: minmax(0, 1.4fr) minmax(240px, 1fr);
    gap: 12px;
  }

  .deposit-card,
  .summary-card {
    padding: 16px;
  }
}

@media (max-width: 650px) {
  .deposit-layout {
    grid-template-columns: 1fr;
  }

  .source-grid {
    grid-template-columns: 1fr;
  }

  .summary-card {
    order: -1;
  }

  .page-heading h1 {
    font-size: 22px;
  }
}
</style>