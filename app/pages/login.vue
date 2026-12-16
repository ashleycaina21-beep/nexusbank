
<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { useAuth } from '~/composables/useAuth'
import { useMockOtp } from '~/composables/useMockOtp'
import { useToast } from '~/composables/useToast'

definePageMeta({
  layout: false
})

const { loginWithEmail, verifyCredentials, currentUser } = useAuth()
const otp = useMockOtp()
const toast = useToast()

const email = ref('')
const password = ref('')
const rememberMe = ref(false)
const showPassword = ref(false)

const emailError = ref('')
const passwordError = ref('')
const generalError = ref('')
const successMessage = ref('')
const isLoading = ref(false)
const showOtp = ref(false)
const otpInput = ref('')
const otpError = ref('')

onMounted(() => {
  document.body.classList.add('auth-static-page')
  document.documentElement.classList.add('login-static-page')
})

onUnmounted(() => {
  document.body.classList.remove('auth-static-page')
  document.documentElement.classList.remove('login-static-page')
})

function clearEmailError() {
  emailError.value = ''
  generalError.value = ''
}

function clearPasswordError() {
  passwordError.value = ''
  generalError.value = ''
}

async function handleLogin() {
  emailError.value = ''
  passwordError.value = ''
  generalError.value = ''
  successMessage.value = ''

  let hasError = false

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
  }

  if (hasError) return

  if (!verifyCredentials(email.value, password.value)) {
    generalError.value = 'Incorrect credentials or this account is suspended.'
    toast.error('Login blocked', generalError.value)
    return
  }

  otp.generate()
  otpInput.value = ''
  otpError.value = ''
  showOtp.value = true
  toast.info('Login OTP generated', `Demo OTP: ${otp.otpCode.value}`, 7000)
}

async function confirmLoginOtp() {
  const verification = otp.verify(otpInput.value)
  if (!verification.success) {
    otpError.value = verification.message
    toast.error('Login OTP failed', verification.message)
    return
  }

  isLoading.value = true
  const loggedIn = await loginWithEmail(email.value, password.value)
  if (!loggedIn) {
    isLoading.value = false
    otpError.value = 'Unable to complete login.'
    toast.error('Login failed', 'Please check your credentials.')
    return
  }

  toast.success('Login successful', 'Your NexusBank workspace is ready.')
  otp.clear()
  showOtp.value = false
  isLoading.value = false
  await navigateTo(currentUser.value?.role === 'System Administrator' ? '/admin' : '/dashboard')
}

function resendLoginOtp() {
  otp.generate()
  otpInput.value = ''
  otpError.value = ''
  toast.info('New login OTP', `Demo OTP: ${otp.otpCode.value}`, 7000)
}
</script>

<template>
  <main class="login-page">

    <!-- LEFT WELCOME PANEL -->
    <section class="welcome-panel">

      <NuxtLink to="/" class="brand">
        <span class="brand-logo">N</span>
      </NuxtLink>

      <div class="welcome-content">
        <h1>
          Welcome back to your shared wallet.
        </h1>

        <p>
          One simple place for personal wallet activity,
          group contributions, and transparent records.
        </p>

        <div class="welcome-points">
          <span>✓ Secure access</span>
          <span>✓ Clear financial records</span>
          <span>✓ Easier group management</span>
        </div>
      </div>

    </section>

    <!-- RIGHT LOGIN PANEL -->
    <section class="login-panel">

      <div class="login-top">
        <NuxtLink to="/" class="back-link">
          ← Back to home
        </NuxtLink>
      </div>

      <div class="login-content">

        <div class="login-card">

          <div class="login-heading">
            <span class="section-label">MEMBER ACCESS</span>
            <h2>Log in to NexusBank</h2>
            <p>Enter your details to access your financial workspace.</p>
          </div>

          <form @submit.prevent="handleLogin" novalidate>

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
                  placeholder="Enter your password"
                  autocomplete="current-password"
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
            </div>

            <!-- OPTIONS -->
            <div class="form-options">
              <label class="remember-option">
                <input v-model="rememberMe" type="checkbox" />
                <span>Remember me</span>
              </label>

              <NuxtLink
                to="/forgot-password"
                class="forgot-link"
              >
                Forgot password?
              </NuxtLink>
            </div>

            <!-- FEEDBACK -->
            <p v-if="generalError" class="feedback error-message">
              {{ generalError }}
            </p>

            <p v-if="successMessage" class="feedback success-message">
              {{ successMessage }}
            </p>

            <!-- LOGIN BUTTON -->
            <button
              type="submit"
              class="login-button"
              :disabled="isLoading"
            >
              {{ isLoading ? 'Logging in...' : 'Log In' }}
              <span v-if="!isLoading">→</span>
            </button>

          </form>

          <!-- SIGN UP -->
          <div class="signup-text">
            Don't have an account?
            <NuxtLink to="/register">Create an account</NuxtLink>
          </div>

        </div>

      </div>
    </section>
    <div v-if="showOtp" class="otp-overlay" @click.self="showOtp = false">
      <section class="otp-modal" role="dialog" aria-modal="true" aria-labelledby="login-otp-title">
        <p class="otp-eyebrow">LOGIN VERIFICATION</p>
        <h2 id="login-otp-title">Enter your mock OTP</h2>
        <div class="otp-code-row">
          <span>Demo OTP</span>
          <strong>{{ otp.otpCode.value }}</strong>
          <button type="button" @click="resendLoginOtp">Resend</button>
        </div>
        <input v-model="otpInput" class="otp-input" inputmode="numeric" maxlength="6" placeholder="6-digit OTP" />
        <p v-if="otpError" class="otp-error">{{ otpError }}</p>
        <div class="otp-actions">
          <button type="button" class="otp-cancel" @click="showOtp = false">Cancel</button>
          <button type="button" class="otp-confirm" :disabled="isLoading" @click="confirmLoginOtp">Verify & log in</button>
        </div>
      </section>
    </div>
  </main>
</template>

<style scoped>
.otp-overlay{position:fixed;z-index:500;inset:0;display:grid;place-items:center;padding:16px;background:rgba(17,32,25,.52)}.otp-modal{width:min(420px,100%);box-sizing:border-box;padding:24px;border-radius:14px;background:#fff}.otp-eyebrow{margin:0 0 7px;color:#438d75;font-size:9px;font-weight:800;letter-spacing:1.2px}.otp-modal h2{margin:0 0 16px;color:#19352e;font-size:20px}.otp-code-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px;border-radius:8px;background:#edf7f2}.otp-code-row strong{letter-spacing:3px;color:#19352e}.otp-code-row button{border:0;background:transparent;color:#438d75;font-weight:800}.otp-input{width:100%;height:46px;box-sizing:border-box;margin-top:12px;border:1px solid #dce5df;border-radius:8px;padding:0 12px;letter-spacing:3px}.otp-error{color:#b42318;font-size:11px}.otp-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}.otp-actions button{min-height:42px;border-radius:8px;font-weight:800}.otp-cancel{border:1px solid #dce5df;background:#fff}.otp-confirm{border:1px solid #19352e;background:#19352e;color:#fff}@media(max-width:480px){.otp-actions{grid-template-columns:1fr}}
.login-page {
  min-height: 100vh;
  display: grid;
  grid-template-columns: 42% 58%;
  background: #f5f8f5;
  color: #203b33;
  font-family: var(--font-primary, 'DM Sans', sans-serif);
  -webkit-font-smoothing: antialiased;
}

/* LEFT PANEL */

.welcome-panel {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 38px 8%;
  background: #19352e;
  color: #fff;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  width: fit-content;
  text-decoration: none;
  color: #fff;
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
  padding: 45px 0;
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
  font-size: 11px;
  font-weight: 700;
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
  font-family: var(--font-primary, 'DM Sans', sans-serif);
  font-size: clamp(32px, 3.4vw, 48px);
  font-weight: 700;
  line-height: 1.15;
  letter-spacing: -1.5px;
}

.welcome-content > p {
  max-width: 440px;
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

/* RIGHT PANEL */

.login-panel {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  padding: 28px 6%;
  background: #f5f8f5;
}

.login-top {
  width: 100%;
}

.back-link {
  color: #438d75;
  font-size: 12px;
  font-weight: 600;
  text-decoration: none;
}

.back-link:hover {
  color: #19352e;
}

.login-content {
  flex: 1;
  width: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 18px 0;
}

/* LOGIN CARD */

.login-card {
  width: 100%;
  max-width: 590px;
  padding: 36px 40px;
  border: 1px solid #e3eae4;
  border-radius: 15px;
  background: #fff;
  box-shadow: 0 12px 35px rgba(25, 53, 46, .055);
}

.section-label {
  color: #438d75;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 1.5px;
}

.login-heading {
  margin-bottom: 27px;
}

.login-heading h2 {
  margin: 9px 0 7px;
  color: #243b34;
  font-size: 27px;
  font-weight: 750;
  letter-spacing: -.8px;
}

.login-heading p {
  margin: 0;
  color: #829087;
  font-size: 13px;
  line-height: 1.7;
}

/* INPUTS */

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 19px;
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

/* PASSWORD */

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
  border: 0;
  background: transparent;
  color: #829087;
  cursor: pointer;
}

.password-toggle svg {
  width: 19px;
  height: 19px;
}

/* FORM OPTIONS */

.form-options {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin: 17px 0 22px;
}

.remember-option {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: #405249;
  font-size: 12px;
  cursor: pointer;
}

.remember-option input {
  width: 15px;
  height: 15px;
  margin: 0;
  accent-color: #19352e;
}

.forgot-link {
  color: #263e34;
  font-size: 12px;
  font-weight: 700;
  text-decoration: none;
}

.forgot-link:hover,
.signup-text a:hover {
  color: #438d75;
}

/* FEEDBACK */

.feedback {
  margin: 0 0 14px;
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

.field-error {
  margin: 0;
  color: #b52d25;
  font-size: 11px;
}

.form-group input.input-error:focus {
  border-color: #d94b45;
  box-shadow: 0 0 0 3px rgba(217, 75, 69, .1);
}

/* BUTTON */

.login-button {
  width: 100%;
  height: 49px;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 12px;
  border: 1px solid #19352e;
  border-radius: 8px;
  background: #19352e;
  color: #fff;
  font-family: inherit;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: background .2s, transform .2s;
}

.login-button:hover {
  background: #2c5547;
}

.login-button:active {
  transform: scale(.99);
}

.login-button:disabled {
  opacity: .7;
  cursor: not-allowed;
}

/* DEMO ACCOUNTS */

.demo-login-hint {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-top: 20px;
  padding: 15px;
  border: 1px solid #e6eee8;
  border-radius: 9px;
  background: #f5f8f5;
  color: #63776b;
  font-size: 11px;
  overflow-wrap: anywhere;
}

.demo-login-hint > strong {
  grid-column: 1 / -1;
  color: #2a5742;
  font-size: 12px;
}

.demo-login-hint div {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.demo-login-hint div span {
  color: #438d75;
  font-weight: 700;
}

.demo-login-hint p {
  margin: 0;
  line-height: 1.5;
}

/* SIGN UP */

.signup-text {
  margin-top: 21px;
  color: #829087;
  font-size: 12px;
  text-align: center;
}

.signup-text a {
  margin-left: 4px;
  color: #19352e;
  font-weight: 700;
  text-decoration: none;
}

/* RESPONSIVE */

@media (max-width: 1000px) {
  .login-page {
    grid-template-columns: 40% 60%;
  }

  .login-panel {
    padding: 25px 5%;
  }

  .login-card {
    padding: 30px;
  }
}

@media (max-width: 760px) {
  .login-page {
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

  .login-panel {
    min-height: auto;
    padding: 24px 6%;
  }

  .login-content {
    padding: 25px 0;
  }

  .login-card {
    max-width: 100%;
    padding: 28px 24px;
  }
}

@media (max-width: 420px) {
  .login-card {
    padding: 24px 18px;
  }

  .login-heading h2 {
    font-size: 23px;
  }

  .demo-login-hint {
    grid-template-columns: 1fr;
  }

  .form-options {
    gap: 8px;
  }
}
</style>

<style>
html.login-static-page {
  height: 100dvh;
  overflow: clip;
}

.login-page {
  height: 100vh;
  height: 100dvh;
  min-height: 0;
  overflow: hidden;
  box-sizing: border-box;
}

.login-page > .welcome-panel,
.login-page > .login-panel {
  height: 100%;
  min-height: 0;
  box-sizing: border-box;
}

.login-page .welcome-content h1 {
  background: linear-gradient(100deg, #fff 8%, #bcebd6 92%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.login-page .login-panel {
  overflow: hidden;
}

.login-page .login-content {
  min-height: 0;
  overflow: hidden;
  padding: 8px 0;
}

@media (max-height: 760px) {
  .login-page .welcome-panel { padding-top: 18px; padding-bottom: 18px; }
  .login-page .welcome-content { padding: 8px 0; }
  .login-page .welcome-content h1 { margin-bottom: 10px; font-size: clamp(26px, 3vw, 38px); }
  .login-page .welcome-content > p { line-height: 1.5; }
  .login-page .welcome-points { gap: 6px; margin-top: 14px; }
  .login-page .login-panel { padding-top: 12px; padding-bottom: 12px; }
  .login-page .login-card { padding: 16px 24px; }
  .login-page .login-heading { margin-bottom: 14px; }
  .login-page .form-group { gap: 5px; margin-bottom: 10px; }
  .login-page .form-group input { height: 42px; }
  .login-page .form-options { margin: 10px 0 12px; }
  .login-page .demo-login-hint { margin-top: 12px; padding-top: 10px; }
}

@media (max-width: 760px) {
  .login-page {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: 76px minmax(0, 1fr);
    height: 100dvh;
    min-height: 0;
    overflow: hidden;
  }

  .login-page > .welcome-panel {
    min-height: 0;
    padding: 12px 18px;
  }

  .login-page .welcome-content {
    display: none;
  }

  .login-page > .login-panel {
    min-height: 0;
    padding: 10px 16px;
    overflow: hidden;
  }

  .login-page .login-content {
    align-items: center;
    justify-content: center;
    min-height: 0;
    padding: 0;
    overflow: hidden;
  }

  .login-page .login-card {
    padding: 16px 18px;
  }
}

@media (max-width: 760px) and (max-height: 520px) {
  .login-page {
    grid-template-rows: 60px minmax(0, 1fr);
  }

  .login-page > .welcome-panel {
    padding-top: 8px;
    padding-bottom: 8px;
  }

  .login-page > .login-panel {
    padding-top: 4px;
    padding-bottom: 4px;
  }

  .login-page .login-card {
    padding: 10px 14px;
  }

  .login-page .login-heading {
    margin-bottom: 8px;
  }

  .login-page .login-heading h2 {
    margin-top: 6px;
    font-size: 21px;
  }

  .login-page .login-heading p {
    font-size: 11px;
    line-height: 1.35;
  }

  .login-page .form-group {
    gap: 4px;
    margin-bottom: 7px;
  }

  .login-page .form-group input {
    height: 36px;
  }

  .login-page .form-options {
    margin: 8px 0 10px;
  }

  .login-page .login-button {
    height: 40px;
  }

  .login-page .signup-text {
    margin-top: 10px;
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

  .login-page .demo-login-hint {
    display: none;
  }
}
</style>
