
<script setup lang="ts">
import { ref } from 'vue'
import AppButton from '~/components/buttons/AppButton.vue'
import { useAdminSettings } from '~/composables/Admin/useAdminSettings'

definePageMeta({ layout: 'admin', middleware: 'admin' })

const {
  settings,
  saveSettings,
  resetSettings,
  hasUnsavedChanges
} = useAdminSettings()

const feedback = ref('')
const feedbackType = ref<'success' | 'error'>('success')

function saveChanges() {
  if (!settings.value.applicationName.trim()) {
    feedback.value = 'Application name is required.'
    feedbackType.value = 'error'
    return
  }

  if (!settings.value.supportEmail.trim()) {
    feedback.value = 'Support email is required.'
    feedbackType.value = 'error'
    return
  }

  if (settings.value.minimumGroupMembers < 3) {
    feedback.value = 'The minimum group size cannot be lower than 3.'
    feedbackType.value = 'error'
    return
  }

  if (settings.value.requiredWithdrawalApprovals < 1) {
    feedback.value = 'At least one withdrawal approval is required.'
    feedbackType.value = 'error'
    return
  }

  saveSettings()
  feedback.value = 'System settings saved successfully.'
  feedbackType.value = 'success'
}

function resetChanges() {
  resetSettings()
  feedback.value = 'Settings restored to the prototype defaults.'
  feedbackType.value = 'success'
}
</script>

<template>
  <div class="admin-page settings-page">
    <div class="page-heading">
      <div>
        <h1>System Settings</h1>
        <p>Manage the general preferences and prototype rules for NexusBank.</p>
      </div>

      <div class="heading-actions">
        <AppButton variant="outline" @click="resetChanges">
          Reset Defaults
        </AppButton>

        <AppButton
          variant="primary"
          :disabled="!hasUnsavedChanges()"
          @click="saveChanges"
        >
          Save Changes
        </AppButton>
      </div>
    </div>

    <div
      v-if="feedback"
      class="feedback"
      :class="`feedback-${feedbackType}`"
    >
      <span>{{ feedback }}</span>

      <AppButton
        variant="outline"
        size="small"
        :icon-only="true"
        aria-label="Dismiss message"
        @click="feedback = ''"
      >
        ×
      </AppButton>
    </div>

    <div class="settings-layout">
      <main class="settings-main">
        <!-- General Information -->
        <section class="settings-card">
          <div class="card-heading">
            <div class="heading-icon">NB</div>

            <div>
              <h2>General Information</h2>
              <p>Basic information displayed throughout the application.</p>
            </div>
          </div>

          <div class="form-field">
            <label for="app-name">Application Name</label>
            <input
              id="app-name"
              v-model="settings.applicationName"
              type="text"
            />
          </div>

          <div class="form-field">
            <label for="app-description">Application Description</label>
            <textarea
              id="app-description"
              v-model="settings.description"
              rows="3"
            />
          </div>

          <div class="form-field">
            <label for="support-email">Support Email</label>
            <input
              id="support-email"
              v-model="settings.supportEmail"
              type="email"
            />
          </div>
        </section>

        <!-- Group Wallet Rules -->
        <section class="settings-card">
          <div class="card-heading">
            <div class="heading-icon">GW</div>

            <div>
              <h2>Group Wallet Rules</h2>
              <p>Prototype rules for group membership and withdrawal approvals.</p>
            </div>
          </div>

          <div class="form-field">
            <label for="minimum-members">Minimum Group Members</label>
            <input
              id="minimum-members"
              v-model.number="settings.minimumGroupMembers"
              type="number"
              min="3"
            />
            <small>
              A group must have at least 3 members before withdrawals are allowed.
            </small>
          </div>

          <div class="form-field">
            <label for="withdrawal-approvals">
              Required Withdrawal Approvals
            </label>

            <input
              id="withdrawal-approvals"
              v-model.number="settings.requiredWithdrawalApprovals"
              type="number"
              min="1"
            />

            <small>
              Current prototype rule: 2 eligible members must approve a withdrawal.
              The requester cannot approve their own request.
            </small>
          </div>

          <div class="info-note">
            <strong>Approval rule clarification</strong>
            <p>
              The instructor also suggested an approval or awareness threshold of
              two eligible group members other than the requester. That requirement has not yet been
              reconciled with the current two-approval prototype rule, so this
              setting does not override the group approval rule.
            </p>
          </div>
        </section>

        <!-- Notifications -->
        <section class="settings-card">
          <div class="card-heading">
            <div class="heading-icon">NT</div>

            <div>
              <h2>Notifications</h2>
              <p>Choose which notification preferences are enabled in the prototype.</p>
            </div>
          </div>

          <label class="toggle-row">
            <span>
              <strong>Email Notifications</strong>
              <small>Enable the email notification preference.</small>
            </span>

            <input
              v-model="settings.emailNotifications"
              type="checkbox"
            />
          </label>

          <label class="toggle-row">
            <span>
              <strong>In-App Notifications</strong>
              <small>Enable notifications inside the application.</small>
            </span>

            <input
              v-model="settings.inAppNotifications"
              type="checkbox"
            />
          </label>
        </section>

        <!-- Session Preferences -->
        <section class="settings-card">
          <div class="card-heading">
            <div class="heading-icon">AC</div>

            <div>
              <h2>Session Preferences</h2>
              <p>
                Prototype session preference. This does not control real authentication.
              </p>
            </div>
          </div>

          <div class="form-field">
            <label for="session-timeout">Session Timeout (minutes)</label>

            <select
              id="session-timeout"
              v-model.number="settings.sessionTimeout"
            >
              <option :value="15">15 minutes</option>
              <option :value="30">30 minutes</option>
              <option :value="60">60 minutes</option>
              <option :value="120">120 minutes</option>
            </select>

            <small>Displayed as a prototype preference only.</small>
          </div>
        </section>

        <div class="bottom-actions">
          <AppButton variant="outline" @click="resetChanges">
            Reset Defaults
          </AppButton>

          <AppButton
            variant="primary"
            :disabled="!hasUnsavedChanges()"
            @click="saveChanges"
          >
            Save Changes
          </AppButton>
        </div>
      </main>

      <!-- System Information -->
      <aside class="settings-sidebar">
        <section class="settings-card system-info">
          <h2>System Information</h2>

          <div class="info-row">
            <span>Application</span>
            <strong>NexusBank</strong>
          </div>

          <div class="info-row">
            <span>Version</span>
            <strong>Prototype 1.0</strong>
          </div>

          <div class="info-row">
            <span>Environment</span>
            <strong class="environment">Frontend Demo</strong>
          </div>

          <div class="info-row">
            <span>Data Storage</span>
            <strong>Mock Data</strong>
          </div>
        </section>

        <section class="notice-card">
          <strong>Prototype Notice</strong>
          <p>
            These settings demonstrate the planned administration interface.
            They do not modify real server settings, security rules, email
            services, or financial transactions.
          </p>
        </section>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.admin-page {
  font-family: inherit;
  color: #19352e;
}

.page-heading {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  margin-bottom: 22px;
}

.page-heading h1 {
  margin: 0 0 6px;
  font-size: 26px;
  font-weight: 750;
}

.page-heading p {
  margin: 0;
  color: #7c8981;
  font-size: 12px;
}

.heading-actions,
.bottom-actions {
  display: flex;
  gap: 9px;
}

.settings-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 280px;
  gap: 18px;
  align-items: start;
}

.settings-main {
  display: grid;
  gap: 16px;
}

.settings-card {
  padding: 20px;
  border: 1px solid #e5ebe7;
  border-radius: 12px;
  background: #fff;
}

.card-heading {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 22px;
}

.heading-icon {
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  border-radius: 10px;
  background: #e8f5ed;
  color: #2c7049;
  font-size: 11px;
  font-weight: 800;
}

.card-heading h2,
.system-info h2 {
  margin: 0 0 5px;
  font-size: 15px;
}

.card-heading p {
  margin: 0;
  color: #87938b;
  font-size: 11px;
}

.form-field {
  display: grid;
  gap: 7px;
  margin-bottom: 17px;
}

.form-field:last-child {
  margin-bottom: 0;
}

.form-field label {
  color: #40574b;
  font-size: 12px;
  font-weight: 700;
}

.form-field input,
.form-field textarea,
.form-field select {
  width: 100%;
  border: 1px solid #dce5df;
  border-radius: 8px;
  padding: 10px 12px;
  color: #19352e;
  background: #fff;
  font: inherit;
  font-size: 12px;
  outline: none;
}

.form-field input:focus,
.form-field textarea:focus,
.form-field select:focus {
  border-color: #477a5e;
  box-shadow: 0 0 0 3px #e8f5ed;
}

.form-field textarea {
  resize: vertical;
}

.form-field small,
.toggle-row small {
  color: #89958d;
  font-size: 11px;
  line-height: 1.5;
}

.info-note {
  padding: 13px;
  border: 1px solid #f1dfad;
  border-radius: 8px;
  background: #fff9e9;
}

.info-note strong {
  color: #8a6515;
  font-size: 12px;
}

.info-note p {
  margin: 6px 0 0;
  color: #806d43;
  font-size: 11px;
  line-height: 1.6;
}

.toggle-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
  padding: 14px 0;
  border-top: 1px solid #edf1ee;
  cursor: pointer;
}

.toggle-row:first-of-type {
  border-top: 0;
}

.toggle-row strong,
.toggle-row small {
  display: block;
}

.toggle-row strong {
  margin-bottom: 4px;
  font-size: 12px;
}

.toggle-row input {
  width: 17px;
  height: 17px;
  accent-color: #23804b;
  cursor: pointer;
}

.settings-sidebar {
  display: grid;
  gap: 14px;
}

.system-info h2 {
  margin-bottom: 16px;
}

.info-row {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 0;
  border-top: 1px solid #edf1ee;
  font-size: 11px;
}

.info-row span {
  color: #87938b;
}

.info-row strong {
  color: #40574b;
  text-align: right;
}

.info-row .environment {
  color: #237448;
}

.notice-card {
  padding: 16px;
  border: 1px solid #dce7df;
  border-radius: 10px;
  background: #f0f6f1;
}

.notice-card strong {
  color: #315b42;
  font-size: 12px;
}

.notice-card p {
  margin: 7px 0 0;
  color: #6e8074;
  font-size: 11px;
  line-height: 1.6;
}

.bottom-actions {
  justify-content: flex-end;
  padding-bottom: 10px;
}

.feedback {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  margin-bottom: 16px;
  border-radius: 8px;
  font-size: 12px;
}

.feedback-success {
  background: #e8f5ed;
  color: #237448;
}

.feedback-error {
  background: #fceeed;
  color: #b42318;
}

@media (max-width: 900px) {
  .settings-layout {
    grid-template-columns: 1fr;
  }

  .settings-sidebar {
    grid-template-columns: 1fr 1fr;
  }
}

@media (max-width: 600px) {
  .page-heading {
    flex-direction: column;
  }

  .heading-actions {
    width: 100%;
  }

  .settings-sidebar {
    grid-template-columns: 1fr;
  }

  .settings-card {
    padding: 15px;
  }

  .bottom-actions {
    flex-wrap: wrap;
  }
}
</style>
