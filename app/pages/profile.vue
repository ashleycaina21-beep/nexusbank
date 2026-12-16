
<script setup lang="ts">
import { computed, ref } from 'vue'
import { useAuth } from '~/composables/useAuth'
import { useGroups } from '~/composables/useGroups'
import { useAdminAccessRequests } from '~/composables/Admin/useAdminAccessRequests'

const {
  currentUser,
  updateProfile,
  deleteDemoAccount,
  logout: authLogout
} = useAuth()

const { groups } = useGroups()

const {
  createAccessRequest,
  getRequestsForUser
} = useAdminAccessRequests()

// ACCESS REQUESTS
const accessRequestReason = ref('')
const submittingAccessRequest = ref(false)

const myAccessRequests = computed(() =>
  currentUser.value
    ? getRequestsForUser(currentUser.value.id)
    : []
)

function submitAccessRequest() {
  submittingAccessRequest.value = true

  const result = createAccessRequest(accessRequestReason.value)

  feedbackType.value = result.success ? 'success' : 'error'
  feedbackMessage.value = result.message

  if (result.success) {
    accessRequestReason.value = ''
  }

  submittingAccessRequest.value = false
}

// PROFILE
const isEditing = ref(false)
const showPasswordForm = ref(false)

const profile = computed(() => ({
  fullName: currentUser.value?.name || 'Guest',
  email: currentUser.value?.email || '',
  address: currentUser.value?.address || '',
  mobileNumber: currentUser.value?.mobileNumber || '',
  birthDate: currentUser.value?.birthDate || '',
  studentId: '2021-00000',
  program: 'BS Information Technology'
}))

const editForm = ref({
  fullName: profile.value.fullName,
  email: profile.value.email,
  address: profile.value.address,
  mobileNumber: profile.value.mobileNumber,
  birthDate: profile.value.birthDate,
  studentId: profile.value.studentId,
  program: profile.value.program
})

const currentPassword = ref('')
const newPassword = ref('')
const confirmPassword = ref('')

const feedbackMessage = ref('')
const feedbackType = ref<'success' | 'error'>('success')

function startEditing() {
  editForm.value = { ...profile.value }
  feedbackMessage.value = ''
  isEditing.value = true
}

function cancelEditing() {
  editForm.value = { ...profile.value }
  isEditing.value = false
  feedbackMessage.value = ''
}

function formatBirthDate(value: string) {
  if (!value) return 'Not provided'

  const date = new Date(`${value}T00:00:00`)

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('en-PH', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      })
}

async function saveProfile() {
  feedbackMessage.value = ''

  if (!editForm.value.fullName.trim() || !editForm.value.email.trim()) {
    feedbackType.value = 'error'
    feedbackMessage.value = 'Please complete all required fields.'
    return
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

  if (!emailRegex.test(editForm.value.email)) {
    feedbackType.value = 'error'
    feedbackMessage.value = 'Please enter a valid email address.'
    return
  }

  try {
    const result = await updateProfile({
      name: editForm.value.fullName.trim(),
      email: editForm.value.email.trim().toLowerCase(),
      address: editForm.value.address.trim(),
      mobileNumber: editForm.value.mobileNumber.trim(),
      birthDate: editForm.value.birthDate
    })

    if (!result.success) {
      feedbackType.value = 'error'
      feedbackMessage.value = result.message
      return
    }

    isEditing.value = false
    feedbackType.value = 'success'
    feedbackMessage.value = 'Your profile information has been updated.'

  } catch {
    feedbackType.value = 'error'
    feedbackMessage.value = 'Unable to update your profile. Please try again.'
  }
}

function changePassword() {
  feedbackMessage.value = ''

  if (!currentPassword.value || !newPassword.value || !confirmPassword.value) {
    feedbackType.value = 'error'
    feedbackMessage.value = 'Please complete all password fields.'
    return
  }

  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/

  if (!passwordRegex.test(newPassword.value)) {
    feedbackType.value = 'error'
    feedbackMessage.value =
      'Password must have at least 8 characters, uppercase, lowercase, and a number.'
    return
  }

  if (newPassword.value !== confirmPassword.value) {
    feedbackType.value = 'error'
    feedbackMessage.value = 'Your new passwords do not match.'
    return
  }

  feedbackType.value = 'success'
  feedbackMessage.value =
    'Password validation passed. Actual password changes require backend support.'

  currentPassword.value = ''
  newPassword.value = ''
  confirmPassword.value = ''
}

function cancelPasswordChange() {
  showPasswordForm.value = false
  currentPassword.value = ''
  newPassword.value = ''
  confirmPassword.value = ''
  feedbackMessage.value = ''
}

async function logout() {
  authLogout()
  await navigateTo('/login')
}

async function deleteAccount() {
  const userId = currentUser.value?.id
  if (!userId) return

  const ownedGroups = groups.value.filter(
    group => group.ownerId === userId
  )

  if (ownedGroups.length) {
    feedbackType.value = 'error'
    feedbackMessage.value =
      'You own one or more groups. Close those groups or transfer ownership before deleting this demo account.'
    return
  }

  const confirmed = window.confirm(
    'Delete this demo account? This removes it from the in-memory demo authentication records, removes your group memberships, and signs you out. This is not a production account-deletion service.'
  )

  if (!confirmed) return

  for (const group of groups.value) {
    group.memberIds = group.memberIds.filter(id => id !== userId)
    group.members = group.memberIds.length + 1
  }

  const result = await deleteDemoAccount()

  if (!result.success) {
    feedbackType.value = 'error'
    feedbackMessage.value = result.message
    return
  }

  await navigateTo('/login')
}
</script>

<template>
  <main class="profile-page">

    <LayoutAppPageHeader
      title="Profile"
      description="Manage your personal information and account security."
    />

    <!-- PROFILE OVERVIEW -->
    <section class="profile-overview">

      <div class="profile-identity">

        <div class="profile-avatar">
          {{ profile.fullName.split(' ').map(name => name[0]).slice(0, 2).join('').toUpperCase() }}
        </div>

        <div class="profile-basic-info">
          <h2>{{ profile.fullName }}</h2>
          <p>{{ profile.email }}</p>

          <span class="membership-badge">
            <span class="status-dot"></span>
            {{ currentUser?.role || 'Guest Account' }}
          </span>
        </div>

      </div>

      <button
        v-if="!isEditing"
        class="outline-button"
        type="button"
        @click="startEditing"
      >
        Edit Profile
      </button>

      <button
        v-else
        class="outline-button"
        type="button"
        @click="cancelEditing"
      >
        Cancel Editing
      </button>

    </section>

    <!-- FEEDBACK MESSAGE -->
    <div
      v-if="feedbackMessage"
      class="feedback-message"
      :class="feedbackType"
      role="status"
    >
      {{ feedbackMessage }}
    </div>

    <!-- MAIN CONTENT -->
    <section class="profile-grid">

      <!-- PERSONAL INFORMATION -->
      <div class="information-card">

        <div class="card-heading">
          <h2>Personal information</h2>
          <p>Your account identity and contact details.</p>
        </div>

        <!-- VIEW MODE -->
        <div v-if="!isEditing" class="information-list">

          <div class="information-row">
            <span>Full name</span>
            <strong>{{ profile.fullName }}</strong>
          </div>

          <div class="information-row">
            <span>Email address</span>
            <strong>{{ profile.email }}</strong>
          </div>

          <div class="information-row">
            <span>Mobile number</span>
            <strong>{{ profile.mobileNumber || 'Not provided' }}</strong>
          </div>

          <div class="information-row">
            <span>Address</span>
            <strong>{{ profile.address || 'Not provided' }}</strong>
          </div>

          <div class="information-row">
            <span>Birthdate</span>
            <strong>{{ formatBirthDate(profile.birthDate) }}</strong>
          </div>

          <div class="information-row">
            <span>Student ID</span>
            <strong>{{ profile.studentId }}</strong>
          </div>

          <div class="information-row">
            <span>Program</span>
            <strong>{{ profile.program }}</strong>
          </div>

        </div>

        <!-- EDIT MODE -->
        <form
          v-else
          class="edit-form"
          @submit.prevent="saveProfile"
        >

          <div class="form-group">
            <label for="fullName">Full name</label>
            <input
              id="fullName"
              v-model.trim="editForm.fullName"
              type="text"
              placeholder="Enter your full name"
              required
            />
          </div>

          <div class="form-group">
            <label for="email">Email address</label>
            <input
              id="email"
              v-model.trim="editForm.email"
              type="email"
              placeholder="Enter your email"
              required
            />
          </div>

          <div class="form-group">
            <label for="mobileNumber">Mobile number</label>
            <input
              id="mobileNumber"
              v-model.trim="editForm.mobileNumber"
              type="tel"
              autocomplete="tel"
              placeholder="Enter your mobile number"
            />
          </div>

          <div class="form-group">
            <label for="address">Address</label>
            <input
              id="address"
              v-model.trim="editForm.address"
              type="text"
              autocomplete="street-address"
              placeholder="Enter your address"
            />
          </div>

          <div class="form-group">
            <label for="birthDate">Birthdate</label>
            <input
              id="birthDate"
              v-model="editForm.birthDate"
              type="date"
              autocomplete="bday"
            />
          </div>

          <div class="form-group">
            <label for="studentId">Student ID</label>
            <input
              id="studentId"
              v-model="editForm.studentId"
              type="text"
              disabled
            />
            <small>Student ID cannot be changed here.</small>
          </div>

          <div class="form-group">
            <label for="program">Program</label>
            <input
              id="program"
              v-model="editForm.program"
              type="text"
              disabled
            />
          </div>

          <div class="form-actions">
            <button
              type="button"
              class="outline-button"
              @click="cancelEditing"
            >
              Cancel
            </button>

            <button type="submit" class="primary-button">
              Save Changes
            </button>
          </div>

        </form>

      </div>

      <!-- RIGHT SIDE CARDS -->
      <div class="side-cards">

        <!-- SECURITY CARD -->
        <section class="side-card">

          <div class="side-card-heading">

            <div class="side-icon">
              <svg viewBox="0 0 24 24" fill="none"
                stroke="currentColor" stroke-width="1.7">
                <circle cx="12" cy="12" r="3"/>
                <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.7 2.9-.2-.1a1.7 1.7 0 0 0-1.8-.1 1.7 1.7 0 0 0-1 1.5v.2h-3.4v-.2a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.1l-.2.1L7 17l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H5.7v-3.4h.2a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9L7 7.6l1.7-2.9.2.1a1.7 1.7 0 0 0 1.8.1 1.7 1.7 0 0 0 1-1.5v-.2h3.4v.2a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.1l.2-.1 1.7 2.9-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.5 1h.2V14h-.2a1.7 1.7 0 0 0-1.5 1Z"/>
              </svg>
            </div>

            <div>
              <h2>Security</h2>
              <p>Password last changed 2 months ago</p>
            </div>

          </div>

          <button
            type="button"
            class="outline-button"
            @click="showPasswordForm = !showPasswordForm"
          >
            {{ showPasswordForm ? 'Close Form' : 'Change Password' }}
          </button>

          <!-- PASSWORD FORM -->
          <form
            v-if="showPasswordForm"
            class="password-form"
            @submit.prevent="changePassword"
          >

            <div class="form-group">
              <label for="currentPassword">Current password</label>
              <input
                id="currentPassword"
                v-model="currentPassword"
                type="password"
                autocomplete="current-password"
                placeholder="Enter current password"
                required
              />
            </div>

            <div class="form-group">
              <label for="newPassword">New password</label>
              <input
                id="newPassword"
                v-model="newPassword"
                type="password"
                autocomplete="new-password"
                placeholder="Enter new password"
                required
              />
            </div>

            <div class="form-group">
              <label for="confirmPassword">Confirm new password</label>
              <input
                id="confirmPassword"
                v-model="confirmPassword"
                type="password"
                autocomplete="new-password"
                placeholder="Confirm new password"
                required
              />
            </div>

            <button type="submit" class="primary-button full-button">
              Update Password
            </button>

            <button
              type="button"
              class="outline-button full-button"
              @click="cancelPasswordChange"
            >
              Cancel
            </button>

          </form>

        </section>

        <!-- ACCOUNT CARD -->
        <section class="side-card">

          <div class="side-card-heading">

            <div class="side-icon">
              <svg viewBox="0 0 24 24" fill="none"
                stroke="currentColor" stroke-width="1.7">
                <circle cx="12" cy="8" r="4"/>
                <path d="M4 21v-2a8 8 0 0 1 16 0v2"/>
              </svg>
            </div>

            <div class="account-heading">
              <h2>Account</h2>

              <span class="active-badge">
                <span class="status-dot"></span>
                Active account
              </span>
            </div>

          </div>

          <button type="button" class="logout-button" @click="logout">
            Log out
          </button>

          <button
            type="button"
            class="delete-account-button"
            @click="deleteAccount"
          >
            Delete demo account
          </button>

          <p class="delete-account-note">
            Demo-only action. Production account deletion requires verified backend support and data-retention rules.
          </p>

        </section>

      </div>

    </section>

    <!-- ACCESS AND ACCOUNT REQUESTS -->
    <section
      v-if="currentUser?.role === 'User'"
      class="access-request-card"
    >

      <div class="access-request-heading">
        <div>
          <h2>Access & Account Requests</h2>
          <p>Submit an account access concern and monitor your request status.</p>
        </div>

        <span class="access-request-icon">
          <svg viewBox="0 0 24 24" fill="none"
            stroke="currentColor" stroke-width="1.7">
            <path d="M12 3 20 7v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7l8-4Z"/>
            <path d="m9 12 2 2 4-4"/>
          </svg>
        </span>
      </div>

      <form
        class="access-request-form"
        @submit.prevent="submitAccessRequest"
      >

        <div class="form-group">
          <label for="accessReason">
            Reason for requesting assistance
          </label>

          <textarea
            id="accessReason"
            v-model="accessRequestReason"
            rows="4"
            minlength="10"
            maxlength="500"
            required
            placeholder="Explain your account access concern..."
          />

          <small>
            Provide at least 10 characters. Maximum 500 characters.
          </small>
        </div>

        <button
          type="submit"
          class="primary-button"
          :disabled="submittingAccessRequest"
        >
          {{ submittingAccessRequest ? 'Submitting...' : 'Submit Access Request' }}
        </button>

      </form>

      <div class="my-requests-heading">
        <h3>My Submitted Requests</h3>
        <span>{{ myAccessRequests.length }} requests</span>
      </div>

      <div
        v-if="myAccessRequests.length"
        class="my-request-list"
      >

        <article
          v-for="request in myAccessRequests"
          :key="request.id"
          class="my-request-item"
        >

          <div class="my-request-top">
            <strong>{{ request.id }}</strong>

            <span
              class="my-request-status"
              :class="`request-${request.status.toLowerCase()}`"
            >
              {{ request.status }}
            </span>
          </div>

          <p class="my-request-date">
            {{ request.requestType }} · {{ request.dateSubmitted }}
          </p>

          <p class="my-request-reason">
            {{ request.reason }}
          </p>

          <div
            v-if="request.adminNote"
            class="admin-response"
          >
            <strong>Administrator Response</strong>
            <p>{{ request.adminNote }}</p>
          </div>

          <p
            v-else-if="request.status === 'Pending'"
            class="request-waiting"
          >
            Your request is waiting for administrator review.
          </p>

        </article>

      </div>

      <div v-else class="empty-requests">
        You haven't submitted any access assistance requests yet.
      </div>

      <p class="access-request-disclaimer">
        Demo notice: Requests are recorded in the application's shared mock state.
        Account access assistance approval records an administrative decision;
        it does not automatically grant additional application permissions.
      </p>

    </section>

  </main>
</template>

<style scoped>
.delete-account-button {
  width: 100%;
  margin-top: 10px;
  padding: 9px 12px;
  border: 1px solid #f0d4d1;
  border-radius: 7px;
  background: #fff7f6;
  color: #a84640;
  font-size: 10px;
  font-weight: 700;
  cursor: pointer;
}

.delete-account-note {
  margin: 8px 0 0;
  color: #8b9690;
  font-size: 9px;
  line-height: 1.5;
}

.profile-page {
  width: 100%;
  color: #263a33;
}

/* PROFILE OVERVIEW */
.profile-overview {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 18px;
  margin-bottom: 14px;
  padding: 17px;
  border: 1px solid #e4eae6;
  border-radius: 11px;
  background: #ffffff;
  box-shadow: 0 5px 15px rgba(29, 54, 44, 0.035);
}

.profile-identity {
  display: flex;
  align-items: center;
  gap: 13px;
  min-width: 0;
}

.profile-avatar {
  width: 55px;
  height: 55px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: #87d5b9;
  color: #19352e;
  font-size: 16px;
  font-weight: 750;
}

.profile-basic-info h2 {
  margin: 0 0 5px;
  color: #263a33;
  font-size: 13px;
  font-weight: 750;
}

.profile-basic-info p {
  margin: 0 0 8px;
  color: #829087;
  font-size: 9px;
  overflow-wrap: anywhere;
}

.membership-badge,
.active-badge {
  width: fit-content;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 8px;
  border-radius: 20px;
  background: #edf1ff;
  color: #3658bd;
  font-size: 8px;
  font-weight: 700;
}

.status-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: currentColor;
}

/* BUTTONS */
.outline-button,
.primary-button {
  min-height: 32px;
  display: inline-flex;
  justify-content: center;
  align-items: center;
  padding: 0 12px;
  border-radius: 7px;
  font-family: inherit;
  font-size: 9px;
  font-weight: 700;
  cursor: pointer;
  transition: 0.2s ease;
}

.outline-button {
  border: 1px solid #526b60;
  background: #ffffff;
  color: #263a33;
}

.outline-button:hover {
  background: #edf6f1;
}

.primary-button {
  border: 1px solid #19352e;
  background: #19352e;
  color: white;
}

.primary-button:hover {
  background: #2d5748;
}

/* MAIN GRID */
.profile-grid {
  display: grid;
  grid-template-columns: 1.65fr 0.9fr;
  align-items: start;
  gap: 13px;
}

/* CARDS */
.information-card,
.side-card {
  min-width: 0;
  padding: 17px;
  border: 1px solid #e4eae6;
  border-radius: 11px;
  background: #ffffff;
  box-shadow: 0 5px 15px rgba(29, 54, 44, 0.035);
}

.card-heading {
  margin-bottom: 13px;
}

.card-heading h2,
.side-card-heading h2 {
  margin: 0 0 5px;
  color: #263a33;
  font-size: 13px;
  font-weight: 750;
}

.card-heading p,
.side-card-heading p {
  margin: 0;
  color: #829087;
  font-size: 9px;
}

/* PERSONAL INFORMATION */
.information-row {
  min-height: 37px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 15px;
  border-top: 1px solid #e9eeeb;
  font-size: 9px;
}

.information-row span {
  color: #829087;
}

.information-row strong {
  color: #34483e;
  font-size: 9px;
  font-weight: 650;
  text-align: right;
  overflow-wrap: anywhere;
}

/* SIDE CARDS */
.side-cards {
  display: flex;
  flex-direction: column;
  gap: 13px;
}

.side-card-heading {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 16px;
}

.side-icon {
  width: 31px;
  height: 31px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border-radius: 8px;
  background: #e2f5ed;
  color: #438d75;
}

.side-icon svg {
  width: 16px;
  height: 16px;
}

.account-heading {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
}

.active-badge {
  background: #e5f5eb;
  color: #217849;
}

/* LOGOUT */
.logout-button {
  min-height: 31px;
  padding: 0 13px;
  border: 1px solid #b72d22;
  border-radius: 7px;
  background: #bd3025;
  color: #ffffff;
  font-family: inherit;
  font-size: 9px;
  font-weight: 700;
  cursor: pointer;
  transition: 0.2s ease;
}

.logout-button:hover {
  background: #98251d;
}

/* EDIT FORM */
.edit-form,
.password-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-group label {
  color: #34483e;
  font-size: 9px;
  font-weight: 700;
}

.form-group input {
  width: 100%;
  height: 34px;
  padding: 0 10px;
  border: 1px solid #dce4df;
  border-radius: 7px;
  outline: none;
  background: #ffffff;
  color: #263a33;
  font-family: inherit;
  font-size: 10px;
}

.form-group input:focus {
  border-color: #438d75;
  box-shadow: 0 0 0 3px rgba(67, 141, 117, 0.08);
}

.form-group input:disabled {
  background: #f2f5f3;
  color: #87948d;
  cursor: not-allowed;
}

.form-group small {
  color: #87948d;
  font-size: 8px;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 5px;
}

.password-form {
  padding-top: 13px;
  border-top: 1px solid #e9eeeb;
}

.full-button {
  width: 100%;
}

/* FEEDBACK */
.feedback-message {
  margin-bottom: 13px;
  padding: 10px 12px;
  border-radius: 7px;
  font-size: 10px;
}

.feedback-message.success {
  background: #e5f5eb;
  color: #217849;
}

.feedback-message.error {
  background: #fff0ef;
  color: #b52d25;
}

/* RESPONSIVE */
@media (max-width: 850px) {
  .profile-grid {
    grid-template-columns: 1fr;
  }

  .side-cards {
    display: grid;
    grid-template-columns: 1fr 1fr;
  }
}

@media (max-width: 550px) {
  .profile-overview {
    align-items: flex-start;
    flex-direction: column;
  }

  .profile-overview > button {
    width: 100%;
  }

  .profile-grid {
    grid-template-columns: 1fr;
  }

  .side-cards {
    grid-template-columns: 1fr;
  }

  .information-row {
    align-items: flex-start;
    flex-direction: column;
    justify-content: center;
    gap: 5px;
    padding: 10px 0;
  }

  .information-row strong {
    text-align: left;
  }
}

/* ACCESS AND ACCOUNT REQUESTS */
.access-request-card {
  margin-top: 16px;
  padding: 20px;
  border: 1px solid #e4eae6;
  border-radius: 11px;
  background: #ffffff;
  box-shadow: 0 5px 15px rgba(29, 54, 44, 0.035);
}

.access-request-heading {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 14px;
  margin-bottom: 20px;
}

.access-request-heading h2,
.my-requests-heading h3 {
  margin: 0 0 6px;
  color: #263a33;
  font-size: 13px;
  font-weight: 750;
}

.access-request-heading p {
  margin: 0;
  color: #829087;
  font-size: 10px;
}

.access-request-icon {
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  border-radius: 9px;
  background: #e2f5ed;
  color: #438d75;
}

.access-request-icon svg {
  width: 20px;
  height: 20px;
}

.access-request-form {
  display: grid;
  gap: 14px;
  padding-bottom: 20px;
  border-bottom: 1px solid #e9eeeb;
}

.access-request-form textarea {
  box-sizing: border-box;
  width: 100%;
  padding: 11px;
  border: 1px solid #dce4df;
  border-radius: 7px;
  resize: vertical;
  font: inherit;
  font-size: 11px;
  color: #263a33;
}

.access-request-form textarea:focus {
  outline: none;
  border-color: #438d75;
  box-shadow: 0 0 0 3px rgba(67, 141, 117, 0.08);
}

.access-request-form small {
  color: #87948d;
  font-size: 9px;
}

.access-request-form button {
  justify-self: start;
}

.access-request-form button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.my-requests-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  margin: 20px 0 12px;
}

.my-requests-heading span {
  color: #829087;
  font-size: 10px;
}

.my-request-list {
  display: grid;
  gap: 10px;
}

.my-request-item {
  padding: 13px;
  border: 1px solid #e7ece8;
  border-radius: 9px;
  background: #fbfdfb;
}

.my-request-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}

.my-request-top strong {
  color: #315b48;
  font-size: 11px;
}

.my-request-status {
  padding: 5px 9px;
  border-radius: 20px;
  font-size: 9px;
  font-weight: 700;
}

.request-pending {
  color: #986500;
  background: #fff4d8;
}

.request-approved {
  color: #237448;
  background: #e8f5ed;
}

.request-rejected {
  color: #b42318;
  background: #fceeed;
}

.my-request-date,
.my-request-reason {
  font-size: 10px;
  line-height: 1.6;
}

.my-request-date {
  color: #829087;
}

.my-request-reason {
  color: #53635a;
}

.admin-response {
  padding: 10px;
  border-radius: 7px;
  background: #eaf5ef;
  color: #315b48;
  font-size: 10px;
}

.admin-response p {
  margin-bottom: 0;
  line-height: 1.5;
}

.request-waiting,
.empty-requests {
  color: #829087;
  font-size: 10px;
}

.access-request-disclaimer {
  margin-top: 18px;
  color: #87948d;
  font-size: 9px;
  line-height: 1.6;
}

@media (max-width: 550px) {
  .access-request-card {
    padding: 14px;
  }

  .my-request-top {
    align-items: flex-start;
  }

  .profile-basic-info h2 {
    font-size: 17px;
  }

  .profile-basic-info p {
    font-size: 14px;
  }

  .membership-badge,
  .active-badge {
    font-size: 12px;
  }

  .outline-button,
  .primary-button,
  .logout-button {
    min-height: 44px;
    font-size: 14px;
  }

  .card-heading h2,
  .side-card-heading h2,
  .access-request-heading h2,
  .my-requests-heading h3 {
    font-size: 16px;
  }

  .card-heading p,
  .side-card-heading p,
  .access-request-heading p {
    font-size: 14px;
  }

  .information-row,
  .information-row strong,
  .form-group label {
    font-size: 14px;
  }

  .form-group input {
    height: 44px;
    font-size: 16px;
  }

  .form-group small,
  .access-request-form small,
  .my-request-status {
    font-size: 12px;
  }

  .feedback-message,
  .access-request-form textarea {
    font-size: 14px;
  }

  .access-request-form textarea {
    min-height: 120px;
  }

  .access-request-form button {
    min-height: 44px;
    font-size: 14px;
  }

  .my-requests-heading span,
  .my-request-date,
  .my-request-reason,
  .admin-response,
  .request-waiting,
  .empty-requests {
    font-size: 13px;
  }

  .my-request-top strong {
    font-size: 14px;
  }

  .access-request-disclaimer,
  .delete-account-note {
    font-size: 12px;
  }

  .delete-account-button {
    min-height: 44px;
    font-size: 14px;
  }
}
</style>