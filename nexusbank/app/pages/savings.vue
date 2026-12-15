<script setup lang="ts">
import { computed, ref } from 'vue'
import { useWallet } from '~/composables/useWallet'
import { useToast } from '~/composables/useToast'

const { balance, savingsBalance, savingsTransactions, addToSavings, withdrawFromSavings } = useWallet()
const { request } = useApi()
const toast = useToast()

const action = ref<'add' | 'withdraw'>('add')
const amount = ref<number | null>(null)
const note = ref('')
const password = ref('')
const otpInput = ref('')
const showVerification = ref(false)
const verificationError = ref('')
const developmentOtp = ref('')
const otpRequested = ref(false)
const savingsAccessToken = ref('')

const numericAmount = computed(() => Number(amount.value) || 0)
const availableForAction = computed(() => action.value === 'add' ? balance.value : savingsBalance.value)
const isValid = computed(() =>
  numericAmount.value >= 50 &&
  numericAmount.value <= 50000 &&
  numericAmount.value <= availableForAction.value
)

function createIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function formatMoney(value: number) {
  return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', minimumFractionDigits: 2 })
    .format(value)
}

function beginVerification() {
  verificationError.value = ''
  if (!isValid.value) {
    toast.error('Invalid savings amount', 'Enter between ₱50 and ₱50,000 within the available balance.')
    return
  }
  password.value = ''
  otpInput.value = ''
  developmentOtp.value = ''
  otpRequested.value = false
  savingsAccessToken.value = ''
  showVerification.value = true
}

async function verifyAndComplete() {
  verificationError.value = ''
  try {
    if (!password.value) {
      verificationError.value = 'Account password is required.'
      toast.error('Password verification failed', 'Enter your NexusBank account password.')
      return
    }

    if (!otpRequested.value) {
      const otpResult = await request<{ devOtp?: string }>('/savingsvaults/unlock/otp', {
        method: 'POST',
        body: { password: password.value }
      })
      otpRequested.value = true
      developmentOtp.value = otpResult.devOtp || ''
      if (developmentOtp.value) otpInput.value = developmentOtp.value
    }

    if (!otpInput.value) {
      verificationError.value = 'Enter the verification code.'
      return
    }

    const verified = await request<{ savingsAccessToken: string }>('/savingsvaults/unlock/verify', {
      method: 'POST',
      body: { otp: otpInput.value }
    })
    savingsAccessToken.value = verified.savingsAccessToken

    const accounts = await request<Array<{ id: number; status?: string }>>('/accounts')
    const account = accounts.find(item => item.status?.toLowerCase() === 'active') ?? accounts[0]
    if (!account) throw new Error('No personal wallet account is available.')

    const vaultHeaders = { 'x-savings-token': savingsAccessToken.value }
    let vaults = await request<Array<{ id: number }>>('/savingsvaults', {
      headers: vaultHeaders
    })

    if (action.value === 'add' && vaults.length === 0) {
      const created = await request<{ id: number }>('/savingsvaults', {
        method: 'POST',
        headers: vaultHeaders,
        body: { name: 'Personal Savings' }
      })
      vaults = [created]
    }

    if (vaults.length === 0) throw new Error('No savings vault is available.')
    const vaultId = vaults[0].id
    await request(`/savingsvaults/${vaultId}/${action.value === 'add' ? 'deposit' : 'withdraw'}`, {
      method: 'POST',
      headers: {
        ...vaultHeaders,
        'Idempotency-Key': `SAV-${createIdempotencyKey()}`
      },
      body: {
        accountId: account.id,
        amount: numericAmount.value
      }
    })

    const successful = action.value === 'add'
      ? addToSavings(numericAmount.value, note.value)
      : withdrawFromSavings(numericAmount.value, note.value)

    if (!successful) {
      verificationError.value = 'The transaction could not be completed.'
      toast.error('Savings transaction failed', 'Please review the amount and balance.')
      return
    }

    toast.success(
      action.value === 'add' ? 'Savings updated' : 'Savings withdrawal completed',
      `${formatMoney(numericAmount.value)} was ${action.value === 'add' ? 'added to your personal savings' : 'returned to your personal wallet'}.`
    )
    showVerification.value = false
    amount.value = null
    note.value = ''
    password.value = ''
    otpInput.value = ''
    developmentOtp.value = ''
  } catch (error: unknown) {
    verificationError.value =
      (error as { message?: string }).message ||
      'The protected action could not be verified.'
    toast.error('Savings verification failed', verificationError.value)
  }
}

async function resendOtp() {
  otpInput.value = ''
  verificationError.value = ''
  if (!password.value) {
    verificationError.value = 'Enter your account password before requesting a code.'
    return
  }
  try {
    const result = await request<{ devOtp?: string }>('/savingsvaults/unlock/otp', {
      method: 'POST',
      body: { password: password.value }
    })
    otpRequested.value = true
    developmentOtp.value = result.devOtp || ''
    if (developmentOtp.value) otpInput.value = developmentOtp.value
    toast.info('Verification code refreshed', 'A new savings verification code was sent.')
  } catch (error: unknown) {
    verificationError.value =
      (error as { message?: string }).message ||
      'Unable to resend the verification code.'
  }
}
</script>

<template>
  <div class="savings-page">
    <header class="page-heading">
      <div>
        <p class="eyebrow">PERSONAL FUNDS</p>
        <h1>Personal Savings</h1>
        <p>Keep savings separate from your personal wallet and group funds.</p>
      </div>
    </header>

    <section class="summary-grid">
      <article class="summary-card savings-card">
        <span>Personal savings</span>
        <strong>{{ formatMoney(savingsBalance) }}</strong>
        <small>Protected personal balance</small>
      </article>
      <article class="summary-card">
        <span>Personal wallet</span>
        <strong>{{ formatMoney(balance) }}</strong>
        <small>Available for spending or transfers</small>
      </article>
    </section>

    <section class="savings-layout">
      <form class="savings-form" @submit.prevent="beginVerification">
        <div class="tabs">
          <button type="button" :class="{ active: action === 'add' }" @click="action = 'add'">Add money</button>
          <button type="button" :class="{ active: action === 'withdraw' }" @click="action = 'withdraw'">Withdraw savings</button>
        </div>

        <label for="savingsAmount">Amount</label>
        <div class="amount-field"><span>₱</span><input id="savingsAmount" v-model.number="amount" type="number" min="50" max="50000" step="0.01" placeholder="0.00" /></div>
        <p class="hint">Available: {{ formatMoney(availableForAction) }}</p>
        <p v-if="amount !== null && !isValid" class="error">Enter at least ₱50 and no more than the available balance.</p>

        <label for="savingsNote">Description <span>Optional</span></label>
        <textarea id="savingsNote" v-model="note" rows="3" maxlength="250" placeholder="Add a short note"></textarea>

        <button class="primary" type="submit" :disabled="!isValid">Continue securely</button>
      </form>

      <aside class="history-card">
        <h2>Savings history</h2>
        <div v-if="savingsTransactions.length" class="history-list">
          <article v-for="item in savingsTransactions" :key="item.id">
            <div>
              <strong>{{ item.type }}</strong>
              <span>{{ item.date }}</span>
              <p>{{ item.description }}</p>
            </div>
            <strong :class="{ negative: item.amount < 0 }">
              {{ item.amount > 0 ? '+' : '−' }}{{ formatMoney(Math.abs(item.amount)) }}
            </strong>
          </article>
        </div>
        <p v-else class="empty">No savings transactions yet.</p>
      </aside>
    </section>

    <div v-if="showVerification" class="modal-overlay" @click.self="showVerification = false">
      <section class="modal" role="dialog" aria-modal="true" aria-labelledby="savings-security-title">
        <p class="eyebrow">PROTECTED ACTION</p>
        <h2 id="savings-security-title">Verify your savings transaction</h2>
        <label for="savingsPassword">Account password</label>
        <input id="savingsPassword" v-model="password" type="password" autocomplete="current-password" />

        <div class="otp-box">
          <div>
            <strong>{{ developmentOtp ? 'Development OTP' : 'Verification code' }}</strong>
            <p v-if="developmentOtp">Development code: <b>{{ developmentOtp }}</b></p>
            <p v-else>Request a code using your account password.</p>
          </div>
          <button type="button" @click="resendOtp">Resend</button>
        </div>
        <label for="savingsOtp">Enter OTP</label>
        <input id="savingsOtp" v-model="otpInput" inputmode="numeric" maxlength="6" placeholder="6-digit code" />
        <p v-if="verificationError" class="error">{{ verificationError }}</p>

        <div class="modal-actions">
          <button type="button" class="secondary" @click="showVerification = false">Cancel</button>
          <button type="button" class="primary" @click="verifyAndComplete">Verify & complete</button>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.savings-page{width:100%;}.page-heading{margin-bottom:22px}.eyebrow{margin:0 0 7px;color:#438d75;font-size:9px;font-weight:800;letter-spacing:1.3px}.page-heading h1{margin:0;color:#19352e;font-size:26px}.page-heading p:last-child{margin:7px 0 0;color:#87928c;font-size:12px}.summary-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-bottom:18px}.summary-card{padding:18px;border:1px solid #e3eae6;border-radius:12px;background:#fff}.summary-card span,.summary-card strong,.summary-card small{display:block}.summary-card span{color:#7a8981;font-size:11px}.summary-card strong{margin:7px 0;color:#19352e;font-size:22px}.summary-card small{color:#98a39c}.savings-card{background:#19352e}.savings-card span,.savings-card small{color:#b7cdc2}.savings-card strong{color:#89d7b7}.savings-layout{display:grid;grid-template-columns:minmax(0,1fr) minmax(280px,.8fr);gap:16px}.savings-form,.history-card{padding:20px;border:1px solid #e3eae6;border-radius:12px;background:#fff}.tabs{display:flex;gap:8px;margin-bottom:18px}.tabs button{flex:1;min-height:40px;border:1px solid #dde7e1;border-radius:8px;background:#fff;color:#64736b;font-weight:700}.tabs button.active{border-color:#438d75;background:#edf7f2;color:#19352e}.savings-form label{display:block;margin:12px 0 7px;font-size:11px;font-weight:700}.savings-form label span{float:right;color:#99a49e;font-weight:400}.amount-field{display:flex;align-items:center;border:1px solid #dfe7e2;border-radius:8px}.amount-field span{padding:0 12px;color:#438d75;font-weight:800}.amount-field input{width:100%;height:44px;border:0;outline:0}.hint{color:#89958f;font-size:10px}.error{margin:7px 0;color:#b42318;font-size:11px}.savings-form textarea,.modal input{width:100%;box-sizing:border-box;border:1px solid #dfe7e2;border-radius:8px;padding:10px}.primary,.secondary{min-height:42px;border-radius:8px;font-weight:700}.primary{width:100%;margin-top:16px;border:1px solid #19352e;background:#19352e;color:#fff}.primary:disabled{opacity:.45}.secondary{border:1px solid #dfe7e2;background:#fff;color:#536159}.history-card h2{margin:0 0 12px;color:#19352e;font-size:15px}.history-list{display:grid}.history-list article{display:flex;justify-content:space-between;gap:12px;padding:12px 0;border-bottom:1px solid #edf1ee}.history-list article:last-child{border-bottom:0}.history-list strong{font-size:11px}.history-list span,.history-list p{display:block;margin:3px 0 0;color:#8e9a93;font-size:9px}.history-list strong.negative{color:#b42318}.empty{color:#87928c;font-size:11px}.modal-overlay{position:fixed;z-index:400;inset:0;display:grid;place-items:center;padding:16px;background:rgba(17,32,25,.52)}.modal{width:min(420px,100%);padding:22px;border-radius:14px;background:#fff}.modal h2{margin:0 0 16px;color:#19352e;font-size:18px}.modal label{display:block;margin:10px 0 6px;font-size:11px;font-weight:700}.otp-box{display:flex;align-items:center;justify-content:space-between;margin-top:12px;padding:10px;border-radius:8px;background:#edf7f2}.otp-box p{margin:4px 0 0;color:#6d7d74;font-size:10px}.otp-box button{border:0;background:transparent;color:#438d75;font-weight:800}.modal-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}.modal-actions .primary{margin:0}@media(max-width:760px){.summary-grid,.savings-layout{grid-template-columns:1fr}.modal-actions{grid-template-columns:1fr}.tabs{flex-direction:column}}
</style>
