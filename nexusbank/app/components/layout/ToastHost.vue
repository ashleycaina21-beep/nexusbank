<script setup lang="ts">
import { useToast } from '~/composables/useToast'
const { toasts, dismiss } = useToast()
</script>

<template>
  <div class="toast-stack" aria-live="polite" aria-label="Notifications">
    <TransitionGroup name="toast">
      <div
        v-for="toast in toasts"
        :key="toast.id"
        class="toast"
        :class="`toast-${toast.type}`"
        role="status"
      >
        <div class="toast-mark">
          {{ toast.type === 'success' ? '✓' : toast.type === 'error' ? '!' : toast.type === 'warning' ? '!' : 'i' }}
        </div>
        <div class="toast-copy">
          <strong>{{ toast.title }} <span v-if="toast.demo" class="demo-label">DEMO</span></strong>
          <p v-if="toast.message">{{ toast.message }}</p>
        </div>
        <button type="button" aria-label="Dismiss notification" @click="dismiss(toast.id)">×</button>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.toast-stack { position: fixed; z-index: 1000; top: 88px; right: 20px; width: min(370px, calc(100vw - 32px)); display: grid; gap: 10px; pointer-events: none; }
.toast { pointer-events: auto; display: grid; grid-template-columns: 36px minmax(0,1fr) 28px; align-items: center; gap: 10px; padding: 12px; border: 1px solid #dfe9e3; border-radius: 12px; background: #fff; box-shadow: 0 14px 38px rgba(25,53,46,.16); color: #26352f; }
.toast-mark { width: 36px; height: 36px; display:grid; place-items:center; border-radius:50%; font-weight:800; }
.toast-success .toast-mark { background:#e4f4ea; color:#267346; }
.toast-error .toast-mark { background:#fdebea; color:#b42318; }
.toast-warning .toast-mark { background:#fff4d6; color:#9a6700; }
.toast-info .toast-mark { background:#e9f1f8; color:#3b668a; }
.toast-copy strong { display:block; font-size:12px; }
.demo-label { display:inline-block; margin-left:5px; padding:2px 5px; border-radius:10px; background:#edf3ef; color:#438d75; font-size:7px; letter-spacing:.7px; vertical-align:1px; }
.toast-copy p { margin:3px 0 0; color:#748179; font-size:11px; line-height:1.45; }
.toast button { width:28px; height:28px; border:0; border-radius:7px; background:transparent; color:#7c8982; cursor:pointer; }
.toast button:hover { background:#f1f5f2; }
.toast-enter-active,.toast-leave-active { transition: all .22s ease; }
.toast-enter-from,.toast-leave-to { opacity:0; transform:translateX(18px); }
@media(max-width:760px){ .toast-stack { top:72px; right:16px; } }
</style>
