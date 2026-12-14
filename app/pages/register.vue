
<script setup lang="ts">
import { ref } from 'vue'

definePageMeta({
  layout: false
})

const { registerAccount } = useAuth()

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

  isLoading.value = true

  try {
    const result = await registerAccount(
      fullName.value.trim(),
      email.value.trim(),
      password.value
    )

    if (!result.success) {
      if (result.field === 'email') {
        emailError.value = result.message
      } else {
        generalError.value = result.message
      }

      return
    }

    successMessage.value = 'Account created successfully. Redirecting...'
    await navigateTo('/dashboard')

  } catch {
    generalError.value = 'Unable to create your account. Please try again.'
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <main class="register-page">

    <!-- LEFT WELCOME PANEL -->
    <section class="welcome-panel">

      <NuxtLink to="/" class="brand">
        <span class="brand-logo">N</span>
        <span class="brand-name">NexusBank</span>
      </NuxtLink>

      <div class="welcome-content">

        <span class="welcome-badge">
          NEXUSBANK
        </span>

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

      <footer class="welcome-footer">
        Educational demo · Caraga State University
      </footer>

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

  </main>
</template>

<style scoped>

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

.welcome-footer {
  color: #9db4aa;
  font-size: 11px;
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
