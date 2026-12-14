
<script setup lang="ts">
import { ref } from 'vue'

definePageMeta({
  layout: false
})

const email = ref('')
const emailError = ref('')
const successMessage = ref('')
const isLoading = ref(false)

async function handleSubmit() {
  emailError.value = ''
  successMessage.value = ''

  if (!email.value.trim()) {
    emailError.value = 'Please enter your email address.'
    return
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
    emailError.value = 'Please enter a valid email address.'
    return
  }

  isLoading.value = true
  try {
    const { request } = useApi()
    await request<{ message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: { email: email.value.trim().toLowerCase() }
    })
    successMessage.value =
      'If an account exists for this email, password reset instructions have been sent.'
  } catch (error: unknown) {
    emailError.value =
      (error as { message?: string }).message ||
      'Unable to submit the password reset request.'
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <main class="forgot-page">

    <!-- LEFT WELCOME PANEL -->
    <section class="welcome-panel">

      <NuxtLink to="/" class="brand">
        <span class="brand-logo">N</span>
        <span class="brand-name">NexusBank</span>
      </NuxtLink>

      <div class="welcome-content">

        <span class="welcome-badge">
          <span class="badge-dot"></span>
          NexusBank
        </span>

        <h1>
          Your shared wallet,
          <br />
          always within reach.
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

    <!-- RIGHT FORM PANEL -->
    <section class="forgot-panel">

      <div class="forgot-top">
        <NuxtLink to="/" class="back-link">
          ← Back to home
        </NuxtLink>
      </div>

      <div class="forgot-content">

        <div class="forgot-card">

          <!-- HEADING -->
          <div class="forgot-heading">

            <span class="section-label">ACCOUNT RECOVERY</span>

            <div class="mail-icon">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="m3 7 9 6 9-6" />
              </svg>
            </div>

            <h2>Forgot your password?</h2>

            <p>
              Don't worry! It happens. Enter the email address
              associated with your NexusBank account.
            </p>

          </div>

          <!-- FORM -->
          <form @submit.prevent="handleSubmit" novalidate>

            <div class="form-group">

              <label for="email">Email address</label>

              <input
                id="email"
                v-model.trim="email"
                type="email"
                placeholder="Enter your email address"
                autocomplete="email"
                :class="{ 'input-error': emailError }"
                @input="emailError = ''; successMessage = ''"
              />

              <p v-if="emailError" class="field-error">
                {{ emailError }}
              </p>

            </div>

            <!-- SUCCESS MESSAGE -->
            <div v-if="successMessage" class="feedback success-message">
              <span class="feedback-icon">✓</span>
              <span>{{ successMessage }}</span>
            </div>

            <!-- SUBMIT BUTTON -->
            <button
              type="submit"
              class="forgot-button"
              :disabled="isLoading"
            >
              {{ isLoading ? 'Submitting...' : 'Submit Request' }}
              <span v-if="!isLoading">→</span>
            </button>

          </form>

          <!-- LOGIN LINK -->
          <div class="login-text">
            Remember your password?
            <NuxtLink to="/login">Log in</NuxtLink>
          </div>

          <!-- REGISTER LINK -->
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
/* ========================================
   MAIN LAYOUT
======================================== */

.forgot-page {
  min-height: 100vh;
  display: grid;
  grid-template-columns: 42% 58%;
  background: #f5f8f5;
  color: #203b33;
  font-family: var(--font-primary, 'DM Sans', sans-serif);
  -webkit-font-smoothing: antialiased;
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

.forgot-panel {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  padding: 28px 6%;
  background: #f5f8f5;
}

.forgot-top {
  width: 100%;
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

.forgot-content {
  flex: 1;
  width: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 18px 0;
}

/* ========================================
   FORM CARD
======================================== */

.forgot-card {
  width: 100%;
  max-width: 590px;
  padding: 36px 40px;
  border: 1px solid #e3eae4;
  border-radius: 15px;
  background: #fff;
  box-shadow: 0 12px 35px rgba(25, 53, 46, .055);
  box-sizing: border-box;
}

/* ========================================
   HEADING
======================================== */

.section-label {
  color: #438d75;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 1.5px;
}

.forgot-heading {
  margin-bottom: 27px;
}

.mail-icon {
  width: 48px;
  height: 48px;
  display: grid;
  place-items: center;
  margin: 15px 0 9px;
  border-radius: 11px;
  background: #e8f5ed;
  color: #438d75;
}

.mail-icon svg {
  width: 25px;
  height: 25px;
}

.forgot-heading h2 {
  margin: 0 0 9px;
  color: #243b34;
  font-size: 27px;
  font-weight: 750;
  letter-spacing: -.8px;
}

.forgot-heading p {
  margin: 0;
  color: #829087;
  font-size: 13px;
  line-height: 1.7;
}

/* ========================================
   FORM INPUT
======================================== */

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 20px;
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
  box-sizing: border-box;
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

/* VALIDATION */

.field-error {
  margin: 0;
  color: #b52d25;
  font-size: 11px;
}

/* ========================================
   SUCCESS MESSAGE
======================================== */

.feedback {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  margin-bottom: 16px;
  padding: 12px 13px;
  border-radius: 8px;
  font-size: 12px;
  line-height: 1.6;
}

.success-message {
  background: #e8f6ee;
  color: #26764f;
}

.feedback-icon {
  font-weight: 800;
}

/* ========================================
   SUBMIT BUTTON
======================================== */

.forgot-button {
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

.forgot-button:hover {
  background: #2c5547;
}

.forgot-button:active {
  transform: scale(.99);
}

.forgot-button:disabled {
  opacity: .7;
  cursor: not-allowed;
}

/* ========================================
   NAVIGATION LINKS
======================================== */

.login-text,
.signup-text {
  margin-top: 21px;
  color: #829087;
  font-size: 12px;
  text-align: center;
}

.login-text a,
.signup-text a {
  margin-left: 4px;
  color: #19352e;
  font-weight: 700;
  text-decoration: none;
}

.login-text a:hover,
.signup-text a:hover {
  color: #438d75;
}

/* ========================================
   RESPONSIVE DESIGN
======================================== */

@media (max-width: 1000px) {
  .forgot-page {
    grid-template-columns: 40% 60%;
  }

  .forgot-panel {
    padding: 25px 5%;
  }

  .forgot-card {
    padding: 30px;
  }
}

@media (max-width: 760px) {
  .forgot-page {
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

  .forgot-panel {
    min-height: auto;
    padding: 24px 6%;
  }

  .forgot-content {
    padding: 25px 0;
  }

  .forgot-card {
    max-width: 100%;
    padding: 28px 24px;
  }
}

@media (max-width: 420px) {
  .forgot-card {
    padding: 24px 18px;
  }

  .forgot-heading h2 {
    font-size: 23px;
  }
}
</style>
