<script setup lang="ts">
import { useWallet } from '~/composables/useWallet'
import { computed } from 'vue'
const route = useRoute()
const { transactions } = useWallet()
const id = computed(() => decodeURIComponent(String(route.params.id)))
const transaction = computed(() => transactions.value.find(item => item.id === id.value) ?? null)
const money = (n:number) => `${n < 0 ? '−' : ''}₱${Math.abs(n).toLocaleString('en-PH',{minimumFractionDigits:2,maximumFractionDigits:2})}`
function printReceipt(){ if (import.meta.client) window.print() }
const date = computed(() => transaction.value ? new Date(`${transaction.value.date}T00:00:00`).toLocaleDateString('en-PH',{year:'numeric',month:'long',day:'numeric'}) : '')
</script>
<template>
  <main class="receipt-page">
    <header><NuxtLink to="/transactions">← Back to Transactions</NuxtLink><span>NEXUSBANK · DIGITAL RECEIPT</span></header>
    <section v-if="transaction" class="receipt-card">
      <div class="success-mark">✓</div><h1>Transaction Receipt</h1><p class="sub">Your transaction details are shown below.</p>
      <div class="receipt-status">{{ transaction.status }}</div>
      <div class="amount">{{ money(transaction.amount) }}</div><p class="sub">{{ transaction.name }}</p>
      <dl>
        <div><dt>NexusBank transaction ID</dt><dd>{{ transaction.id }}</dd></div>
        <div><dt>Date</dt><dd>{{ date }}</dd></div>
        <div><dt>Type</dt><dd>{{ transaction.type }}</dd></div>
        <div v-if="transaction.account"><dt>Account</dt><dd>{{ transaction.account }}</dd></div>
        <div v-if="transaction.recipient && !transaction.ewalletProvider">
          <dt>Recipient</dt><dd>{{ transaction.recipient }}</dd>
        </div>
        <div v-if="transaction.ewalletProvider">
          <dt>E-Wallet provider</dt><dd>{{ transaction.ewalletProvider }}</dd>
        </div>
        <div v-if="transaction.recipientName">
          <dt>Recipient name</dt><dd>{{ transaction.recipientName }}</dd>
        </div>
        <div v-if="transaction.recipientMobile">
          <dt>Recipient mobile number</dt><dd>{{ transaction.recipientMobile }}</dd>
        </div>
        <div v-if="transaction.recipientReference">
          <dt>Recipient reference</dt><dd>{{ transaction.recipientReference }}</dd>
        </div>
        <div><dt>Description</dt><dd>{{ transaction.description || '—' }}</dd></div>
      </dl>
      <p class="disclaimer">Demonstration receipt generated from NexusBank sample frontend data. It is not proof of an actual money transfer.</p>
      <button @click="printReceipt">Print Receipt</button>
    </section>
    <section v-else class="receipt-card"><h1>Receipt not found</h1><p>This transaction is not available in the current demo session.</p><NuxtLink to="/transactions">Return to transactions</NuxtLink></section>
  </main>
</template>
<style scoped>
.receipt-page{max-width:760px;margin:0 auto;color:#263a33}.receipt-page header{display:flex;justify-content:space-between;gap:12px;align-items:center;margin-bottom:24px;font-size:14px;color:#668075}.receipt-page a{color:#34765e;text-decoration:none}.receipt-card{max-width:560px;margin:0 auto;background:#fff;border:1px solid #e2eae4;border-radius:18px;padding:32px;box-shadow:0 12px 40px #17382b0d;text-align:center}.success-mark{margin:auto;width:48px;height:48px;border-radius:50%;display:grid;place-items:center;background:#e4f5e9;color:#26724a;font-size:25px}.receipt-card h1{font-size:22px;margin:14px 0 5px}.sub{color:#819087;font-size:15px}.receipt-status{display:inline-block;margin-top:18px;padding:6px 14px;border-radius:20px;background:#e6f5eb;color:#26724a;font-size:14px;font-weight:700}.amount{font-size:32px;font-weight:800;color:#1a312c;margin-top:14px}.receipt-card dl{margin:24px 0;text-align:left;border-top:1px solid #e8eee9}.receipt-card dl div{display:flex;justify-content:space-between;gap:20px;padding:13px 0;border-bottom:1px solid #e8eee9;font-size:15px}.receipt-card dt{color:#849188}.receipt-card dd{margin:0;text-align:right;font-weight:650;overflow-wrap:anywhere}.disclaimer{padding:12px;background:#f5f8f5;border-radius:8px;color:#77857d;font-size:13px;line-height:1.5}.receipt-card button{margin-top:12px;border:0;border-radius:8px;background:#1a312c;color:white;padding:11px 22px;font-size:14px;font-weight:700;cursor:pointer}@media(max-width:520px){.receipt-card{padding:22px 16px}.receipt-page header{align-items:flex-start;flex-direction:column}.receipt-card dl div{flex-direction:column;gap:5px}.receipt-card dd{text-align:left}}@media print{.receipt-page header,.receipt-card button{display:none}.receipt-card{box-shadow:none;border:0}}
</style>
