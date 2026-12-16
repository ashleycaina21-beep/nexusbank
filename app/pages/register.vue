
<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { useAuth } from '~/composables/useAuth'
import { useMockOtp } from '~/composables/useMockOtp'
import { useToast } from '~/composables/useToast'

definePageMeta({
  layout: false
})

const { registerAccount } = useAuth()
const otp = useMockOtp()
const toast = useToast()

const fullName = ref('')
const email = ref('')
const password = ref('')
const showPassword = ref(false)

const nameError = ref('')
const emailError = ref('')
const passwordError = ref('')
const generalError = ref('')
const successMessage = ref('')
const isLoading = ref(false)
const showOtp = ref(false)
const otpInput = ref('')
const otpError = ref('')

onMounted(() => {
  document.body.classList.add('register-static-page')
  document.documentElement.classList.add('register-static-page')
})

onUnmounted(() => {
  document.body.classList.remove('register-static-page')
  document.documentElement.classList.remove('register-static-page')
})

const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/

function clearNameError() {
  nameError.value = ''
  generalError.value = ''
}

function clearEmailError() {
  emailError.value = ''
  generalError.value = ''
}

function clearPasswordError() {
  passwordError.value = ''
  generalError.value = ''
}

async function handleRegister() {
  nameError.value = ''
  emailError.value = ''
  passwordError.value = ''
  generalError.value = ''
  successMessage.value = ''

  let hasError = false

  if (!fullName.value.trim()) {
    nameError.value = 'This field is required.'
    hasError = true
  } else if (fullName.value.trim().length < 2) {
    nameError.value = 'Please enter at least 2 characters.'
    hasError = true
  }

  if (!email.value.trim()) {
    emailError.value = 'This field is required.'
    hasError = true
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
    emailError.value = 'Please enter a valid email address.'
    hasError = true
  }

  if (!password.value) {
    passwordError.value = 'This field is required.'
    hasError = true
  } else if (!passwordRegex.test(password.value)) {
    passwordError.value =
      'Use at least 8 characters, including uppercase, lowercase, and a number.'
    hasError = true
  }

  if (hasError) return

  otp.generate()
  otpInput.value = ''
  otpError.value = ''
  showOtp.value = true
  toast.info('Registration OTP generated', `Demo OTP: ${otp.otpCode.value}`, 7000)
}

async function confirmRegistrationOtp() {
  const verification = otp.verify(otpInput.value)
  if (!verification.success) {
    otpError.value = verification.message
    toast.error('Registration OTP failed', verification.message)
    return
  }

  isLoading.value = true
  const result = await registerAccount(fullName.value.trim(), email.value.trim(), password.value)
  isLoading.value = false
  if (!result.success) {
    otpError.value = result.message
    toast.error('Registration failed', result.message)
    return
  }

  otp.clear()
  showOtp.value = false
  successMessage.value = 'Account created successfully. Redirecting...'
  toast.success('Account created', 'Your demo NexusBank account is ready.')
  await navigateTo('/dashboard')
}

function resendRegistrationOtp() {
  otp.generate()
  otpInput.value = ''
  otpError.value = ''
  toast.info('New registration OTP', `Demo OTP: ${otp.otpCode.value}`, 7000)
}
</script>

<template>
  <main class="register-page">

    <!-- LEFT WELCOME PANEL -->
    <section class="welcome-panel">

      <NuxtLink to="/" class="brand">
        <span class="brand-logo">N</span>
      </NuxtLink>

      <div class="welcome-content">

        <h1>
          Start managing
          <br />
          group funds with
          <br />
          clarity.
        </h1>

        <p>
          One simple place for personal wallet activity,
          group contributions, and transparent financial
          records.
        </p>

        <div class="welcome-points">
          <span>✓ Personal wallet management</span>
          <span>✓ Transparent group contributions</span>
          <span>✓ Organized financial records</span>
        </div>

      </div>

    </section>

    <!-- RIGHT REGISTER PANEL -->
    <section class="register-panel">

      <div class="register-top">
        <NuxtLink to="/" class="back-link">
          ← Back to home
        </NuxtLink>
      </div>

      <div class="register-content">

        <div class="register-card">

          <!-- FORM HEADING -->
          <div class="register-heading">

            <span class="form-eyebrow">
              CREATE YOUR ACCOUNT
            </span>

            <h2>Get started with NexusBank</h2>

            <p>
              Enter your information to create your student account.
            </p>

          </div>

          <form @submit.prevent="handleRegister" novalidate>

            <!-- FULL NAME -->
            <div class="form-group">

              <label for="fullName">Full name</label>

              <input
                id="fullName"
                v-model.trim="fullName"
                type="text"
                placeholder="Enter your full name"
                autocomplete="name"
                required
                aria-required="true"
                :class="{ 'input-error': nameError }"
                @input="clearNameError"
              />

              <p v-if="nameError" class="field-error">
                {{ nameError }}
              </p>

            </div>

            <!-- EMAIL -->
            <div class="form-group">

              <label for="email">Email address</label>

              <input
                id="email"
                v-model.trim="email"
                type="email"
                placeholder="Enter your email address"
                autocomplete="email"
                required
                aria-required="true"
                :class="{ 'input-error': emailError }"
                @input="clearEmailError"
              />

              <p v-if="emailError" class="field-error">
                {{ emailError }}
              </p>

            </div>

            <!-- PASSWORD -->
            <div class="form-group">

              <label for="password">Password</label>

              <div class="password-wrapper">

                <input
                  id="password"
                  v-model="password"
                  :type="showPassword ? 'text' : 'password'"
                  placeholder="Create a password"
                  autocomplete="new-password"
                  required
                  aria-required="true"
                  :class="{ 'input-error': passwordError }"
                  @input="clearPasswordError"
                />

                <button
                  type="button"
                  class="password-toggle"
                  @click="showPassword = !showPassword"
                  :aria-label="showPassword ? 'Hide password' : 'Show password'"
                >
                  <svg
                    v-if="!showPassword"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.7"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/>
                    <circle cx="12" cy="12" r="3"/>
                  </svg>

                  <svg
                    v-else
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.7"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <path d="m3 3 18 18"/>
                    <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/>
                    <path d="M9.9 5.2A11 11 0 0 1 12 5c6.5 0 10 7 10 7a15 15 0 0 1-3 3.8"/>
                    <path d="M6.2 6.2C3.5 8 2 12 2 12s3.5 7 10 7c1.2 0 2.3-.2 3.3-.6"/>
                  </svg>
                </button>

              </div>

              <p v-if="passwordError" class="field-error">
                {{ passwordError }}
              </p>

              <span class="password-hint">
                Minimum 8 characters, including uppercase, lowercase and a number.
              </span>

            </div>

            <!-- FEEDBACK -->
            <p v-if="generalError" class="feedback error-message">
              {{ generalError }}
            </p>

            <p v-if="successMessage" class="feedback success-message">
              {{ successMessage }}
            </p>

            <!-- CREATE ACCOUNT -->
            <button
              type="submit"
              class="register-button"
              :disabled="isLoading"
            >
              {{ isLoading ? 'Creating account...' : 'Create Account' }}
              <span v-if="!isLoading">→</span>
            </button>

          </form>

          <!-- LOGIN LINK -->
          <div class="login-text">
            Already have an account?
            <NuxtLink to="/login">Log in</NuxtLink>
          </div>

          <!-- SECURITY FOOTNOTE -->
          <div class="card-security">
            <span>♢</span>
            Secure student account registration
          </div>

        </div>

      </div>

    </section>

    <div v-if="showOtp" class="otp-overlay" @click.self="showOtp = false">
      <section class="otp-modal" role="dialog" aria-modal="true" aria-labelledby="register-otp-title">
        <p class="otp-eyebrow">REGISTRATION VERIFICATION</p>
        <h2 id="register-otp-title">Enter your mock OTP</h2>
        <div class="otp-code-row">
          <span>Demo OTP</span>
          <strong>{{ otp.otpCode.value }}</strong>
          <button type="button" @click="resendRegistrationOtp">Resend</button>
        </div>
        <input v-model="otpInput" class="otp-input" inputmode="numeric" maxlength="6" placeholder="6-digit OTP" />
        <p v-if="otpError" class="otp-error">{{ otpError }}</p>
        <div class="otp-actions">
          <button type="button" class="otp-cancel" @click="showOtp = false">Cancel</button>
          <button type="button" class="otp-confirm" :disabled="isLoading" @click="confirmRegistrationOtp">Verify & create account</button>
        </div>
      </section>
    </div>
  </main>
</template>

<style scoped>
.otp-overlay{position:fixed;z-index:500;inset:0;display:grid;place-items:center;padding:16px;background:rgba(17,32,25,.52)}.otp-modal{width:min(420px,100%);box-sizing:border-box;padding:24px;border-radius:14px;background:#fff}.otp-eyebrow{margin:0 0 7px;color:#438d75;font-size:9px;font-weight:800;letter-spacing:1.2px}.otp-modal h2{margin:0 0 16px;color:#19352e;font-size:20px}.otp-code-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px;border-radius:8px;background:#edf7f2}.otp-code-row strong{letter-spacing:3px;color:#19352e}.otp-code-row button{border:0;background:transparent;color:#438d75;font-weight:800}.otp-input{width:100%;height:46px;box-sizing:border-box;margin-top:12px;border:1px solid #dce5df;border-radius:8px;padding:0 12px;letter-spacing:3px}.otp-error{color:#b42318;font-size:11px}.otp-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}.otp-actions button{min-height:42px;border-radius:8px;font-weight:800}.otp-cancel{border:1px solid #dce5df;background:#fff}.otp-confirm{border:1px solid #19352e;background:#19352e;color:#fff}@media(max-width:480px){.otp-actions{grid-template-columns:1fr}}

/* ========================================
   MAIN LAYOUT
======================================== */

.register-page {
  width: 100%;
  min-height: 100vh;
  display: grid;
  grid-template-columns: 42% 58%;
  background: #f5f8f5;
  color: #203b33;
  font-family: var(--font-primary, 'DM Sans', sans-serif);
  -webkit-font-smoothing: antialiased;
  box-sizing: border-box;
}

/* ========================================
   LEFT WELCOME PANEL
======================================== */

.welcome-panel {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 38px 8%;
  background: #19352e;
  color: #fff;
  box-sizing: border-box;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  width: fit-content;
  color: #fff;
  text-decoration: none;
}

.brand-logo {
  width: 37px;
  height: 37px;
  display: grid;
  place-items: center;
  border-radius: 10px;
  background: #89d7b7;
  color: #19352e;
  font-size: 19px;
  font-weight: 800;
}

.brand-name {
  font-size: 17px;
  font-weight: 800;
  letter-spacing: -0.4px;
}

.welcome-content {
  max-width: 480px;
  margin: auto 0;
  padding: 40px 0;
}

.welcome-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 13px;
  margin-bottom: 24px;
  border-radius: 30px;
  background: rgba(137, 215, 183, .14);
  color: #91dfc1;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 1px;
}

.badge-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #89d7b7;
}

.welcome-content h1 {
  margin: 0 0 20px;
  color: #fff;
  font-size: clamp(32px, 3.4vw, 48px);
  font-weight: 700;
  line-height: 1.15;
  letter-spacing: -1.5px;
}

.welcome-content p {
  max-width: 440px;
  margin: 0;
  color: #c0d0c9;
  font-size: 14px;
  line-height: 1.85;
}

.welcome-points {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 30px;
  color: #b8d7c9;
  font-size: 12px;
}

/* ========================================
   RIGHT PANEL
======================================== */

.register-panel {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  padding: 28px 6%;
  background: #f5f8f5;
  box-sizing: border-box;
}

.register-top {
  width: 100%;
  flex-shrink: 0;
}

.back-link {
  display: inline-block;
  color: #438d75;
  font-size: 12px;
  font-weight: 600;
  text-decoration: none;
  transition: color .2s ease;
}

.back-link:hover {
  color: #19352e;
}

/* ========================================
   CENTERED FORM
======================================== */

.register-content {
  flex: 1;
  width: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 15px 0;
}

/* ========================================
   REGISTER CARD
======================================== */

.register-card {
  width: 100%;
  max-width: 590px;
  padding: 32px 40px;
  border: 1px solid #e3eae4;
  border-radius: 15px;
  background: #fff;
  box-shadow: 0 12px 35px rgba(25, 53, 46, .055);
  box-sizing: border-box;
}

/* ========================================
   FORM HEADING
======================================== */

.register-heading {
  margin-bottom: 24px;
}

.form-eyebrow {
  display: block;
  margin-bottom: 10px;
  color: #438d75;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 1.5px;
}

.register-heading h2 {
  margin: 0 0 9px;
  color: #243b34;
  font-size: 26px;
  font-weight: 750;
  letter-spacing: -.8px;
}

.register-heading p {
  margin: 0;
  color: #829087;
  font-size: 13px;
  line-height: 1.7;
}

/* ========================================
   FORM FIELDS
======================================== */

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 18px;
}

.form-group label {
  color: #273c34;
  font-size: 12px;
  font-weight: 700;
}

.form-group input {
  width: 100%;
  height: 48px;
  padding: 0 14px;
  border: 1px solid #dce4df;
  border-radius: 8px;
  outline: none;
  background: #fff;
  color: #263a33;
  font-family: inherit;
  font-size: 13px;
  box-sizing: border-box;
  transition: border-color .2s, box-shadow .2s;
}

.form-group input::placeholder {
  color: #9ba69f;
}

.form-group input:focus {
  border-color: #438d75;
  box-shadow: 0 0 0 3px rgba(67, 141, 117, .1);
}

.form-group input.input-error {
  border-color: #d94b45;
  background: #fffafa;
}

.form-group input.input-error:focus {
  border-color: #d94b45;
  box-shadow: 0 0 0 3px rgba(217, 75, 69, .1);
}

/* ========================================
   PASSWORD
======================================== */

.password-wrapper {
  position: relative;
  width: 100%;
}

.password-wrapper input {
  padding-right: 45px;
}

.password-toggle {
  position: absolute;
  top: 50%;
  right: 13px;
  transform: translateY(-50%);
  display: grid;
  place-items: center;
  padding: 4px;
  border: none;
  background: transparent;
  color: #829087;
  cursor: pointer;
}

.password-toggle:hover {
  color: #438d75;
}

.password-toggle svg {
  width: 18px;
  height: 18px;
}

.password-hint {
  color: #98a39c;
  font-size: 10px;
  line-height: 1.5;
}

/* ========================================
   VALIDATION AND FEEDBACK
======================================== */

.field-error {
  margin: 0;
  color: #b52d25;
  font-size: 11px;
  line-height: 1.5;
}

.feedback {
  margin: 0 0 15px;
  padding: 11px 13px;
  border-radius: 8px;
  font-size: 12px;
  line-height: 1.6;
}

.error-message {
  background: #fff0ef;
  color: #b52d25;
}

.success-message {
  background: #e8f6ee;
  color: #26764f;
}

/* ========================================
   CREATE ACCOUNT BUTTON
======================================== */

.register-button {
  width: 100%;
  height: 49px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  border: 1px solid #19352e;
  border-radius: 8px;
  background: #19352e;
  color: #fff;
  font-family: inherit;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: background .2s ease, transform .2s ease;
}

.register-button:hover {
  background: #2c5547;
  transform: translateY(-1px);
}

.register-button:active {
  transform: scale(.99);
}

.register-button:disabled {
  opacity: .7;
  cursor: not-allowed;
  transform: none;
}

/* ========================================
   LOGIN LINK
======================================== */

.login-text {
  margin-top: 22px;
  color: #829087;
  font-size: 12px;
  text-align: center;
}

.login-text a {
  margin-left: 4px;
  color: #19352e;
  font-weight: 700;
  text-decoration: none;
}

.login-text a:hover {
  color: #438d75;
}

/* ========================================
   SECURITY FOOTNOTE
======================================== */

.card-security {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 7px;
  margin-top: 22px;
  padding-top: 16px;
  border-top: 1px solid #edf1ee;
  color: #97a39b;
  font-size: 10px;
}

.card-security span {
  color: #438d75;
  font-size: 15px;
}

/* ========================================
   RESPONSIVE DESIGN
======================================== */

@media (max-width: 1000px) {
  .register-page {
    grid-template-columns: 40% 60%;
  }

  .register-panel {
    padding: 25px 5%;
  }

  .register-card {
    padding: 28px;
  }
}

@media (max-width: 760px) {
  .register-page {
    grid-template-columns: 1fr;
  }

  .welcome-panel {
    min-height: 290px;
    padding: 25px 7%;
  }

  .welcome-content {
    margin: 25px 0;
    padding: 15px 0;
  }

  .welcome-content h1 {
    font-size: 31px;
  }

  .welcome-points {
    display: none;
  }

  .register-panel {
    min-height: auto;
    padding: 24px 6%;
  }

  .register-content {
    padding: 25px 0;
  }

  .register-card {
    max-width: 100%;
    padding: 28px 24px;
  }
}

@media (max-width: 420px) {
  .register-card {
    padding: 24px 18px;
  }

  .register-heading h2 {
    font-size: 23px;
  }

  .welcome-content h1 {
    font-size: 28px;
  }
}

</style>

<style>
html.register-static-page {
  height: 100dvh;
  overflow: clip;
}

body.register-static-page,
body.register-static-page #__nuxt {
  width: 100%;
  height: 100dvh;
  min-height: 0;
  overflow: hidden;
}

.register-page {
  height: 100vh;
  height: 100dvh;
  min-height: 0;
  overflow: hidden;
  box-sizing: border-box;
}

.register-page > .welcome-panel,
.register-page > .register-panel {
  height: 100%;
  min-height: 0;
  box-sizing: border-box;
}

.register-page .welcome-content h1 {
  background: linear-gradient(100deg, #fff 8%, #bcebd6 92%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.register-page .register-panel {
  overflow: hidden;
}

.register-page .register-content {
  min-height: 0;
  overflow: hidden;
  padding: 8px 0;
}

@media (max-height: 800px) {
  .register-page .welcome-panel { padding-top: 18px; padding-bottom: 18px; }
  .register-page .welcome-content { padding: 8px 0; }
  .register-page .welcome-content h1 { margin-bottom: 10px; font-size: clamp(26px, 3vw, 38px); }
  .register-page .welcome-content p { line-height: 1.5; }
  .register-page .welcome-points { gap: 6px; margin-top: 14px; }
  .register-page .register-panel { padding-top: 12px; padding-bottom: 12px; }
  .register-page .register-card { padding: 14px 24px; }
  .register-page .register-heading { margin-bottom: 12px; }
  .register-page .form-group { gap: 5px; margin-bottom: 9px; }
  .register-page .form-group input { height: 40px; }
  .register-page .password-hint { font-size: 9px; }
  .register-page .card-security { margin-top: 10px; padding-top: 8px; }
}

@media (max-width: 760px) {
  .register-page {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: 76px minmax(0, 1fr);
    height: 100dvh;
    min-height: 0;
    overflow: hidden;
  }

  .register-page > .welcome-panel {
    min-height: 0;
    padding: 12px 18px;
  }

  .register-page .welcome-content {
    display: none;
  }

  .register-page > .register-panel {
    min-height: 0;
    padding: 10px 16px;
    overflow: hidden;
  }

  .register-page .register-content {
    align-items: center;
    min-height: 0;
    padding: 0;
    overflow: hidden;
  }

  .register-page .register-card {
    padding: 12px 16px;
  }

  .register-page .register-heading { margin-bottom: 10px; }
  .register-page .register-heading h2 { font-size: 21px; }
  .register-page .register-heading p { font-size: 11px; }
  .register-page .form-group { gap: 4px; margin-bottom: 8px; }
  .register-page .form-group input { height: 38px; }
  .register-page .password-hint,
  .register-page .card-security { display: none; }
}

@media (max-width: 760px) and (max-height: 520px) {
  .register-page {
    grid-template-rows: 60px minmax(0, 1fr);
  }

  .register-page > .welcome-panel {
    padding-top: 8px;
    padding-bottom: 8px;
  }

  .register-page > .register-panel {
    padding-top: 4px;
    padding-bottom: 4px;
  }

  .register-page .register-card {
    padding: 8px 12px;
  }

  .register-page .register-heading {
    margin-bottom: 6px;
  }

  .register-page .register-heading h2 {
    font-size: 19px;
  }

  .register-page .form-group {
    gap: 3px;
    margin-bottom: 5px;
  }

  .register-page .form-group input {
    height: 34px;
  }

  .register-page .register-button {
    height: 40px;
  }

  .register-page .login-text {
    margin-top: 8px;
  }
}

.login-page .welcome-content h1,
.register-page .welcome-content h1 {
  font-family: var(--font-primary, 'DM Sans', sans-serif);
  font-size: clamp(32px, 3.4vw, 48px);
  font-weight: 700;
  line-height: 1.15;
  letter-spacing: -1.5px;
  text-align: left;
  color: #fff;
}
</style>
