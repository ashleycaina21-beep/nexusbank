<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useWallet } from '~/composables/useWallet'
import { useToast } from '~/composables/useToast'
const toast = useToast()

// Connect to the shared wallet
const { balance, loadLiveData } = useWallet()
const { request } = useApi()
const route = useRoute()

const amount = ref<number | null>(null)
const paymentMethod = ref<'GCASH' | 'PAYMAYA' | 'QRPH' | 'ALL'>('GCASH')

const showConfirmation = ref(false)
const isSubmitting = ref(false)
const showCheckout = ref(false)
const checkoutUrl = ref('')
const checkoutReference = ref('')
const checkoutFrame = ref<HTMLIFrameElement | null>(null)
let checkoutPollTimer: ReturnType<typeof setInterval> | undefined
let isPollingCheckoutStatus = false
const returnStatus = ref('')
const returnReference = ref('')
const isRefreshingReturn = ref(false)
const returnMessage = ref('')
const returnStatusLabel = computed(() => {
  if (returnStatus.value === 'completed') return 'Payment Confirmed'
  if (returnStatus.value === 'failed' || returnStatus.value === 'cancelled') {
    return 'Payment Cancelled or Failed'
  }
  if (returnStatus.value) return 'Payment Pending Webhook Confirmation'
  return ''
})

const paymentMethods = [
  { value: 'GCASH', label: 'GCash', detail: 'e-Wallet' },
  { value: 'PAYMAYA', label: 'Maya', detail: 'e-Wallet' },
  { value: 'QRPH', label: 'QR Ph', detail: 'Scan to pay' },
  { value: 'ALL', label: 'All methods', detail: 'Choose at checkout' }
] as const
const selectedPaymentMethodLabel = computed(() =>
  paymentMethods.find(method => method.value === paymentMethod.value)?.label || ''
)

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
  return isValidAmount.value && Boolean(paymentMethod.value)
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

function createIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, character => {
    const random = Math.floor(Math.random() * 16)
    return (character === 'x' ? random : (random & 0x3) | 0x8).toString(16)
  })
}

async function confirmDeposit() {
  if (!canContinue.value || isSubmitting.value) return
  isSubmitting.value = true

  try {
    const result = await request<{
      invoiceUrl?: string
      paymentAction?: { url?: string }
      paymentStatus?: string
      status?: string
      referenceNo?: string
    }>('/accounts/me/deposit', {
      method: 'POST',
      headers: {
        'Idempotency-Key': createIdempotencyKey()
      },
      body: {
        amount: depositAmount.value,
        paymentMethod: paymentMethod.value
      }
    })

    const redirectUrl = result.invoiceUrl || result.paymentAction?.url
    if (redirectUrl) {
      checkoutReference.value = result.referenceNo || ''
      checkoutUrl.value = redirectUrl
      showConfirmation.value = false
      showCheckout.value = true
      startCheckoutStatusPolling()
      return
    }

    throw new Error('The backend did not return a Xendit checkout URL.')
  } catch (error: unknown) {
    toast.error(
      'Deposit failed',
      (error as { message?: string }).message || 'Unable to create the Xendit checkout.'
    )
  } finally {
    isSubmitting.value = false
  }
}

async function closeCheckoutAndCheck() {
  showCheckout.value = false
  stopCheckoutStatusPolling()
  if (checkoutReference.value) {
    returnReference.value = checkoutReference.value
    returnStatus.value = 'pending'
    await refreshPaymentStatus()
  } else {
    await loadLiveData()
  }
}

function handleCheckoutFrameLoad() {
  const frameWindow = checkoutFrame.value?.contentWindow
  if (!frameWindow) return

  try {
    const returnedUrl = new URL(frameWindow.location.href)
    if (returnedUrl.origin !== window.location.origin || returnedUrl.pathname !== '/deposit') {
      return
    }

    const status = returnedUrl.searchParams.get('status') ||
      returnedUrl.searchParams.get('payment') || ''
    const reference = returnedUrl.searchParams.get('referenceNo') ||
      returnedUrl.searchParams.get('reference') ||
      returnedUrl.searchParams.get('external_id') ||
      checkoutReference.value

    if (!status && !reference) return

    returnReference.value = reference
    returnStatus.value = 'pending'
    showCheckout.value = false
    stopCheckoutStatusPolling()
    void refreshPaymentStatus()
  } catch {
    // The Xendit checkout is cross-origin until it redirects back to this app.
  }
}

async function refreshPaymentStatus() {
  if (isRefreshingReturn.value) return
  isRefreshingReturn.value = true
  returnMessage.value = ''

  try {
    const referenceNo = returnReference.value
    let response: { paymentStatus?: string; status?: string } | undefined

    if (referenceNo) {
      response = await request<{ paymentStatus?: string; status?: string }>(
        `/accounts/me/deposit/${encodeURIComponent(referenceNo)}/sync`,
        { method: 'POST' }
      )
    }

    await loadLiveData()
    const status = String(response?.paymentStatus || response?.status || '').toLowerCase()

    if (status === 'completed' || status === 'paid' || status === 'settled') {
      returnStatus.value = 'completed'
      showCheckout.value = false
      stopCheckoutStatusPolling()
      toast.success('Payment Confirmed', 'Your account and recent transactions have been refreshed.')
    } else if (status === 'failed' || status === 'cancelled' || status === 'canceled') {
      returnStatus.value = 'failed'
      showCheckout.value = false
      stopCheckoutStatusPolling()
    } else {
      returnStatus.value = 'pending'
      returnMessage.value = referenceNo
        ? 'The payment is not confirmed yet. Refresh again after the Xendit webhook updates the transaction.'
        : 'Payment returned from checkout. Check your transactions for its current status.'
    }
  } catch (error: unknown) {
    returnStatus.value = 'pending'
    returnMessage.value =
      (error as { message?: string }).message ||
      'Could not verify the payment yet. It may still be awaiting webhook confirmation.'
  } finally {
    isRefreshingReturn.value = false
  }
}

function startCheckoutStatusPolling() {
  stopCheckoutStatusPolling()
  void pollCheckoutStatus()
  checkoutPollTimer = setInterval(() => {
    void pollCheckoutStatus()
  }, 4000)
}

function stopCheckoutStatusPolling() {
  if (checkoutPollTimer) clearInterval(checkoutPollTimer)
  checkoutPollTimer = undefined
}

async function pollCheckoutStatus() {
  if (!checkoutReference.value || isPollingCheckoutStatus) return
  isPollingCheckoutStatus = true

  try {
    const response = await request<{ paymentStatus?: string; status?: string }>(
      `/accounts/me/deposit/${encodeURIComponent(checkoutReference.value)}/sync`,
      { method: 'POST' }
    )
    const status = String(response.paymentStatus || response.status || '').toLowerCase()

    if (status === 'completed' || status === 'paid' || status === 'settled') {
      returnReference.value = checkoutReference.value
      returnStatus.value = 'completed'
      returnMessage.value = ''
      showCheckout.value = false
      stopCheckoutStatusPolling()
      await loadLiveData()
      toast.success('Payment Confirmed', 'Your account and recent transactions have been refreshed.')
    } else if (status === 'failed' || status === 'cancelled' || status === 'canceled') {
      returnReference.value = checkoutReference.value
      returnStatus.value = 'failed'
      returnMessage.value = ''
      showCheckout.value = false
      stopCheckoutStatusPolling()
      await loadLiveData()
    }
  } catch (error: unknown) {
    returnMessage.value =
      (error as { message?: string }).message ||
      'Payment status is temporarily unavailable; checkout will keep checking.'
  } finally {
    isPollingCheckoutStatus = false
  }
}

onMounted(() => {
  const status = String(route.query.status || route.query.payment || '').toLowerCase()
  returnReference.value = String(
    route.query.referenceNo || route.query.reference || route.query.external_id || ''
  )

  if (status || returnReference.value) {
    returnStatus.value = 'pending'
    void refreshPaymentStatus()
  }
})

onBeforeUnmount(stopCheckoutStatusPolling)

function cancelDeposit() {
  amount.value = null
  paymentMethod.value = 'GCASH'
  confirmedDepositAmount.value = 0
  showConfirmation.value = false
}
</script>


<template>
  <div class="deposit-page">

    <!-- PAGE HEADING -->
    <section class="page-heading">

      <h1>Make a Deposit</h1>

      <p>
        Add funds to your personal NexusBank wallet.
      </p>

    </section>

    <section
      v-if="returnStatus"
      class="payment-return"
      :class="`payment-return--${returnStatus}`"
      aria-live="polite"
    >
      <div>
        <strong>{{ returnStatusLabel }}</strong>
        <p v-if="returnReference">Reference: {{ returnReference }}</p>
        <p v-if="returnMessage">{{ returnMessage }}</p>
      </div>
      <div class="return-actions">
        <button
          type="button"
          class="cancel-button"
          :disabled="isRefreshingReturn"
          @click="refreshPaymentStatus"
        >
          {{ isRefreshingReturn ? 'Refreshing...' : 'Refresh Status' }}
        </button>
        <NuxtLink to="/dashboard" class="continue-button">Back to Dashboard</NuxtLink>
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

            <div class="quick-amounts" aria-label="Quick deposit amounts">
              <button
                v-for="preset in [500, 1000, 2500, 5000]"
                :key="preset"
                type="button"
                :aria-pressed="amount === preset"
                @click="amount = preset"
              >
                {{ formatCurrency(preset) }}
              </button>
            </div>

          </div>

          <div class="form-group">
            <label id="payment-method-label">Payment method</label>
            <div class="payment-methods" role="group" aria-labelledby="payment-method-label">
              <button
                v-for="method in paymentMethods"
                :key="method.value"
                type="button"
                class="payment-method"
                :class="{ 'payment-method--selected': paymentMethod === method.value }"
                :aria-pressed="paymentMethod === method.value"
                @click="paymentMethod = method.value"
              >
                <strong>{{ method.label }}</strong>
                <span>{{ method.detail }}</span>
              </button>
            </div>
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
          <span>Payment method</span>
          <strong>{{ selectedPaymentMethodLabel }}</strong>
        </div>

        <div class="summary-row">

          <span>Deposit amount</span>

          <strong class="deposit-value">
            +{{ formattedDepositAmount }}
          </strong>

        </div>

        <div class="summary-divider"></div>

        <div class="summary-total">

          <span>Estimated balance after deposit</span>

          <strong>{{ formattedBalanceAfter }}</strong>

        </div>

      </aside>

    </section>

    <!-- CONFIRMATION MODAL -->
    <div
      v-if="showConfirmation"
      class="modal-overlay"
      @click.self="!isSubmitting && (showConfirmation = false)"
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

        <h2>Xendit Checkout</h2>

        <p class="modal-description">
          Review your deposit before continuing to the secure Xendit checkout.
        </p>

        <div class="confirmation-details">

          <div>
            <span>Deposit amount</span>
            <strong>{{ formattedDepositAmount }}</strong>
          </div>

          <div>
            <span>Payment method</span>
            <strong>{{ selectedPaymentMethodLabel }}</strong>
          </div>

          <div>
            <span>Estimated fee</span>
            <strong>Shown at Xendit checkout</strong>
          </div>

        </div>

        <p class="demo-notice">
          Complete payment on Xendit. Your balance changes only after the backend confirms payment.
        </p>

        <div class="modal-actions">

          <button
            type="button"
            class="cancel-button"
            @click="showConfirmation = false"
            :disabled="isSubmitting"
          >
            Cancel
          </button>

          <button
            type="button"
            class="continue-button"
            @click="confirmDeposit"
            :disabled="isSubmitting"
            :aria-busy="isSubmitting"
          >
            <span v-if="isSubmitting" class="loading-spinner" aria-hidden="true"></span>
            {{ isSubmitting ? 'Creating checkout...' : 'Proceed to Xendit Checkout' }}
          </button>

        </div>

      </div>

    </div>

    <div
      v-if="showCheckout"
      class="checkout-overlay"
      @click.self="closeCheckoutAndCheck"
    >
      <section
        class="checkout-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Secure Xendit checkout"
      >
        <header class="checkout-header">
          <strong>Secure Xendit Checkout</strong>
          <button type="button" @click="closeCheckoutAndCheck">
            Close and check payment
          </button>
        </header>
        <iframe
          ref="checkoutFrame"
          :src="checkoutUrl"
          class="checkout-frame"
          title="Xendit secure checkout"
          @load="handleCheckoutFrameLoad"
        ></iframe>
        <footer class="checkout-footer">
          <span>Payments are processed securely by Xendit.</span>
          <a :href="checkoutUrl" target="_blank" rel="noopener noreferrer">
            Open Full-Page Checkout
          </a>
        </footer>
      </section>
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
  font-size: 12px;
}

.payment-return {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  margin-bottom: 16px;
  padding: 14px 16px;
  border: 1px solid #dfe9e3;
  border-radius: 10px;
  background: #f5f8f6;
}

.payment-return--completed {
  border-color: #b8dfc7;
  background: #f0faf4;
}

.payment-return--failed {
  border-color: #f0caca;
  background: #fff6f5;
}

.payment-return strong {
  color: #254439;
  font-size: 12px;
}

.payment-return p {
  margin: 4px 0 0;
  color: #718078;
  font-size: 10px;
  overflow-wrap: anywhere;
}

.return-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}

.return-actions a {
  text-decoration: none;
}

.loading-spinner {
  width: 13px;
  height: 13px;
  border: 2px solid rgba(255, 255, 255, 0.45);
  border-top-color: #fff;
  border-radius: 50%;
  animation: checkout-spin 0.7s linear infinite;
}

.checkout-overlay {
  position: fixed;
  inset: 0;
  z-index: 300;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 18px;
  background: rgba(18, 30, 27, 0.72);
}

.checkout-modal {
  display: flex;
  flex-direction: column;
  width: min(700px, 100%);
  height: min(650px, 88vh);
  overflow: hidden;
  border: 1px solid #e3eae6;
  border-radius: 14px;
  background: #fff;
  box-shadow: 0 24px 70px rgba(0, 0, 0, 0.28);
}

.checkout-header,
.checkout-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 11px 14px;
}

.checkout-header {
  min-height: 44px;
  color: #233a32;
  font-size: 12px;
}

.checkout-header button,
.checkout-footer a {
  border: 0;
  background: transparent;
  color: #304c40;
  font: inherit;
  font-size: 10px;
  font-weight: 650;
  cursor: pointer;
  text-decoration: none;
}

.checkout-frame {
  flex: 1;
  width: 100%;
  min-height: 0;
  border: 0;
  background: #fff;
}

.checkout-footer {
  min-height: 40px;
  border-top: 1px solid #e9eeea;
  color: #78877f;
  font-size: 9px;
}

.checkout-footer a {
  color: #28735a;
  text-decoration: underline;
}

@keyframes checkout-spin {
  to {
    transform: rotate(360deg);
  }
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

.quick-amounts,
.payment-methods {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 7px;
}

.quick-amounts button,
.payment-method {
  min-width: 0;
  border: 1px solid #dce4df;
  border-radius: 8px;
  background: #fff;
  color: #30463b;
  cursor: pointer;
}

.quick-amounts button {
  min-height: 34px;
  padding: 4px;
  font-size: 9px;
  font-weight: 650;
}

.quick-amounts button[aria-pressed="true"],
.payment-method--selected {
  border-color: #47977e;
  background: #eff8f3;
  box-shadow: 0 0 0 1px #47977e;
}

.payment-method {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 3px;
  min-height: 54px;
  padding: 8px;
  text-align: left;
}

.payment-method strong {
  font-size: 10px;
  overflow-wrap: anywhere;
}

.payment-method span {
  color: #7b8982;
  font-size: 9px;
}

.field-error {
  margin: 0;
  color: #c65353;
  font-size: 10px;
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

  .payment-return {
    align-items: stretch;
    flex-direction: column;
  }

  .return-actions {
    justify-content: stretch;
  }

  .return-actions > * {
    flex: 1 1 130px;
  }

  .checkout-overlay {
    padding: 8px;
  }

  .checkout-modal {
    height: 90vh;
    border-radius: 10px;
  }

  .checkout-header,
  .checkout-footer {
    padding: 9px 10px;
  }

  .checkout-footer span {
    max-width: 52%;
  }

  .summary-card {
    order: -1;
  }

  .page-heading h1 {
    font-size: 20px;
  }
}

@media (max-width: 420px) {
  .payment-methods {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .quick-amounts button {
    font-size: 8px;
  }
}
</style>