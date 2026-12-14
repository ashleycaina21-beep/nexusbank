
<script setup lang="ts">
import { ref } from 'vue'

definePageMeta({
  layout: false
})

const { loginWithEmail, currentUser } = useAuth()

const email = ref('')
const password = ref('')
const rememberMe = ref(false)
const showPassword = ref(false)

const emailError = ref('')
const passwordError = ref('')
const generalError = ref('')
const successMessage = ref('')
const isLoading = ref(false)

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

  isLoading.value = true

  try {
    const loggedIn = await loginWithEmail(
      email.value,
      password.value
    )

    if (!loggedIn) {
      generalError.value = 'Incorrect email address or password.'
      return
    }

    successMessage.value = 'Login successful. Redirecting...'

    await navigateTo(
      currentUser.value?.role === 'System Administrator'
        ? '/admin'
        : '/dashboard'
    )
  } catch {
    generalError.value = 'Unable to log in. Please try again.'
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <main class="login-page">

    <!-- LEFT WELCOME PANEL -->
    <section class="welcome-panel">

      <NuxtLink to="/" class="brand">
        <span class="brand-logo">N</span>
        <span class="brand-name">NexusBank</span>
      </NuxtLink>

      <div class="welcome-content">
        <span class="welcome-badge">
          NexusBank
        </span>

        <h1>
          Welcome back to your
          <br />
          shared wallet.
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

      <footer class="welcome-footer">
        Educational demo · Caraga State University
      </footer>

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
                placeholder="ashley@carsu.edu.ph"
                autocomplete="email"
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

          <!-- DEMO ACCOUNTS -->
          <div class="demo-login-hint">
            <strong>Demo account credentials</strong>

            <div>
              <span>Member</span>
              <p>ashley@nexusbank.demo</p>
              <p>Nexus123!</p>
            </div>

            <div>
              <span>Administrator</span>
              <p>admin@nexusbank.demo</p>
              <p>Admin123!</p>
            </div>
          </div>

          <!-- SIGN UP -->
          <div class="signup-text">
            Don't have an account?
            <NuxtLink to="/register">Create an account</NuxtLink>
          </div>

        </div>

      </div>
    </section>
  </main>
</template>

<style scoped>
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

.welcome-footer {
  color: #9db4aa;
  font-size: 11px;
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
/* Compact, polished auth layout: no unnecessary page scrolling on desktop. */
.login-page, .register-page { min-height:100vh; min-height:100dvh; height:100vh; height:100dvh; overflow:hidden; }
.login-page .welcome-panel, .register-page .welcome-panel { position:relative; isolation:isolate; overflow:hidden; background:radial-gradient(circle at 82% 18%, rgba(137,215,183,.22), transparent 32%), linear-gradient(145deg,#19352e 0%,#234b3e 58%,#28614d 100%); }
.login-page .welcome-panel::after, .register-page .welcome-panel::after { content:''; position:absolute; z-index:-1; width:360px; height:360px; right:-150px; bottom:-150px; border:1px solid rgba(255,255,255,.13); border-radius:50%; box-shadow:0 0 0 34px rgba(255,255,255,.035),0 0 0 70px rgba(255,255,255,.025); }
.login-page .welcome-content h1, .register-page .welcome-content h1 { background:linear-gradient(100deg,#fff 8%,#bcebd6 92%); -webkit-background-clip:text; background-clip:text; color:transparent; }
.login-page .welcome-content, .register-page .welcome-content { padding:22px 0; }
.login-page .login-card { padding:26px 34px; }
.register-page .register-card { padding:24px 34px; }
.login-page .login-content, .register-page .register-content { min-height:0; overflow:visible; padding:8px 0; }
.login-page .welcome-footer, .register-page .welcome-footer { flex-shrink:0; }
@media (max-height:760px) and (min-width:901px) { .login-page .welcome-content, .register-page .welcome-content { padding:10px 0; } .login-page .welcome-content h1, .register-page .welcome-content h1 { font-size:clamp(29px,3vw,40px); margin-bottom:12px; } .login-page .welcome-content > p, .register-page .welcome-content p { line-height:1.55; } .login-page .welcome-points, .register-page .welcome-points { gap:7px; margin-top:18px; } .login-page .login-card { padding:18px 28px; } .register-page .register-card { padding:16px 28px; } }
@media (max-width:900px) { .login-page, .register-page { height:auto; min-height:100dvh; overflow:auto; } }
</style>


<style scoped>
/* Keep the welcome artwork anchored while the form column scrolls. */
.login-page, .register-page {
  align-items: start;
  min-height: 100vh;
}
.welcome-panel {
  position: sticky;
  top: 0;
  align-self: start;
  height: 100vh;
  min-height: 100vh;
  overflow: hidden;
  isolation: isolate;
  background:
    radial-gradient(circle at 86% 18%, rgba(137,215,183,.24), transparent 27%),
    radial-gradient(circle at 12% 82%, rgba(96,168,132,.2), transparent 30%),
    linear-gradient(145deg, #19352e 0%, #204b3b 55%, #143027 100%);
}
.welcome-panel::before,
.welcome-panel::after {
  content: "";
  position: absolute;
  z-index: -1;
  pointer-events: none;
  border: 1px solid rgba(180, 235, 208, .18);
  border-radius: 50%;
}
.welcome-panel::before {
  width: 440px;
  height: 440px;
  right: -190px;
  top: 18%;
}
.welcome-panel::after {
  width: 310px;
  height: 310px;
  right: -125px;
  top: 28%;
}
.welcome-panel > * {
  position: relative;
  z-index: 1;
}
.welcome-content h1 {
  background: linear-gradient(100deg, #fff 10%, #b8f0d3 95%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
.welcome-badge {
  border: 1px solid rgba(174, 235, 204, .2);
  background: rgba(137,215,183,.13);
  backdrop-filter: blur(8px);
}
.welcome-points span {
  display: flex;
  align-items: center;
  gap: 10px;
}
.welcome-points span::before {
  content: "✓";
  display: grid;
  width: 21px;
  height: 21px;
  flex: 0 0 21px;
  place-items: center;
  border-radius: 50%;
  background: rgba(137,215,183,.16);
  color: #a8e9c8;
  font-size: 11px;
  font-weight: 800;
}
.welcome-footer {
  padding-top: 15px;
  border-top: 1px solid rgba(255,255,255,.12);
}
@media (max-width: 760px) {
  .welcome-panel {
    position: relative;
    height: auto;
    min-height: 0;
  }
}
</style>
