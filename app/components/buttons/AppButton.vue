<script setup lang="ts">
withDefaults(defineProps<{
  variant?: 'primary' | 'secondary' | 'danger' | 'outline' | 'success'
  size?: 'small' | 'medium' | 'large'
  type?: 'button' | 'submit' | 'reset'
  disabled?: boolean
  loading?: boolean
  iconOnly?: boolean
}>(), {
  variant: 'primary',
  size: 'medium',
  type: 'button',
  disabled: false,
  loading: false,
  iconOnly: false
})

const emit = defineEmits<{
  click: [event: MouseEvent]
}>()
</script>

<template>
  <button
    :type="type"
    :disabled="disabled || loading"
    :class="[
      'app-button',
      `app-button--${variant}`,
      `app-button--${size}`,
      { 'app-button--icon-only': iconOnly }
    ]"
    @click="emit('click', $event)"
  >
    <span v-if="loading" class="app-button__loader"></span>
    <slot />
  </button>
</template>

<style scoped>
.app-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: 1px solid transparent;
  border-radius: 8px;
  font-family: var(--font-primary, 'DM Sans', sans-serif);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: background .2s ease, border-color .2s ease,
    color .2s ease, transform .2s ease;
}

.app-button:active:not(:disabled) {
  transform: translateY(1px);
}

.app-button:disabled {
  opacity: .55;
  cursor: not-allowed;
}

.app-button--small {
  min-height: 32px;
  padding: 7px 11px;
}

.app-button--medium {
  min-height: 38px;
  padding: 9px 15px;
}

.app-button--large {
  min-height: 44px;
  padding: 11px 19px;
}

.app-button--icon-only {
  width: 32px;
  min-width: 32px;
  height: 32px;
  min-height: 32px;
  padding: 0;
  font-size: 18px;
}

.app-button--primary {
  color: #fff;
  background: #19352e;
}

.app-button--primary:hover:not(:disabled) {
  background: #25483e;
}

.app-button--secondary {
  color: #19352e;
  background: #edf3ef;
  border-color: #dce7df;
}

.app-button--secondary:hover:not(:disabled) {
  background: #e1ebe4;
}

.app-button--danger {
  color: #fff;
  background: #b42318;
}

.app-button--danger:hover:not(:disabled) {
  background: #941b12;
}

.app-button--outline {
  color: #19352e;
  background: #fff;
  border-color: #d5dfd9;
}

.app-button--outline:hover:not(:disabled) {
  background: #f4f7f5;
  border-color: #19352e;
}

.app-button--success {
  color: #fff;
  background: #23804b;
}

.app-button--success:hover:not(:disabled) {
  background: #19683c;
}

.app-button__loader {
  width: 13px;
  height: 13px;
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: button-spin .7s linear infinite;
}

@keyframes button-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>