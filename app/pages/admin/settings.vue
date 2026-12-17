<script setup lang="ts">
import { useAuth } from '~/composables/useAuth'

definePageMeta({ layout: 'admin', middleware: 'admin' })

useHead({
  title: 'Administrator Profile | NexusBank'
})

const { currentUser } = useAuth()
</script>

<template>
  <div class="admin-profile-page">
    <section class="page-heading">
      <div>
        <h1 class="admin-page-title">Administrator Profile</h1>
        <p class="page-description">
          Review the account currently signed in to the admin workspace.
        </p>
      </div>
    </section>

    <div class="demo-notice">
      <span class="notice-icon">i</span>
      <p>
        This is a demo administrator account. Profile and security changes are
        not managed from this screen.
      </p>
    </div>

    <section class="profile-card" aria-labelledby="profile-details-heading">
      <h2 id="profile-details-heading">Account details</h2>

      <dl>
        <div>
          <dt>Name</dt>
          <dd>{{ currentUser?.name ?? '—' }}</dd>
        </div>
        <div>
          <dt>Email address</dt>
          <dd>{{ currentUser?.email ?? '—' }}</dd>
        </div>
        <div>
          <dt>Role</dt>
          <dd>{{ currentUser?.role ?? '—' }}</dd>
        </div>
        <div>
          <dt>Account ID</dt>
          <dd>{{ currentUser ? `#USR-${currentUser.id}` : '—' }}</dd>
        </div>
      </dl>
    </section>
  </div>
</template>

<style scoped>
.admin-profile-page {
  max-width: 900px;
  margin: 0 auto;
  color: #19352e;
}

.page-heading {
  margin-bottom: 22px;
}

.page-heading h1 {
  margin: 0;
  font-weight: 800;
}

.page-description {
  margin: 7px 0 0;
  color: #87928c;
  font-size: 12px;
}

.demo-notice {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  margin-bottom: 18px;
  border: 1px solid #dce8f4;
  border-radius: 9px;
  background: #f1f6fb;
  color: #4d6c8b;
  font-size: 11px;
}

.demo-notice p {
  margin: 0;
}

.notice-icon {
  display: grid;
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  place-items: center;
  border-radius: 50%;
  background: #dceafa;
  font-weight: 800;
}

.profile-card {
  padding: 20px;
  border: 1px solid #e5ebe7;
  border-radius: 12px;
  background: #fff;
}

.profile-card h2 {
  margin: 0 0 12px;
  font-size: 16px;
}

.profile-card dl {
  margin: 0;
}

.profile-card dl > div {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: 13px 0;
  border-bottom: 1px solid #edf0ed;
  font-size: 12px;
}

.profile-card dl > div:last-child {
  border-bottom: 0;
}

.profile-card dt {
  color: #75847b;
}

.profile-card dd {
  margin: 0;
  color: #26352f;
  font-weight: 650;
  text-align: right;
  overflow-wrap: anywhere;
}

@media (max-width: 520px) {
  .profile-card {
    padding: 16px;
  }
}
</style>
