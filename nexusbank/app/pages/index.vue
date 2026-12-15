
<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useAuth } from '~/composables/useAuth'

definePageMeta({ layout: false })

const { isLoggedIn } = useAuth()

const isScrolled = ref(false)

const handleScroll = () => {
  isScrolled.value = window.scrollY > 20
}

onMounted(() => {
  window.addEventListener('scroll', handleScroll, { passive: true })
  handleScroll()
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', handleScroll)
})

const features = [
  {
    icon: '↓',
    title: 'Personal Wallet',
    text: 'Track your personal deposits and withdrawals in one clear place.'
  },
  {
    icon: '♧',
    title: 'Group Wallets',
    text: 'Manage shared funds, group contributions, and member approvals.'
  },
  {
    icon: '⇄',
    title: 'Transparent Records',
    text: 'Keep personal and group transactions organized and easy to review.'
  }
]
</script>

<template>
  <main class="landing-page">

    <!-- NAVIGATION -->
    <nav class="landing-nav" :class="{ 'nav-scrolled': isScrolled }">
      <div class="nav-inner">

        <NuxtLink to="/" class="brand">
          <span class="brand-logo">N</span>
          <strong>NexusBank</strong>
        </NuxtLink>

        <div class="nav-center">
          <a href="#features">Features</a>
          <a href="#how-it-works">How it works</a>
        </div>

        <div class="nav-actions">
          <NuxtLink to="/login" class="login-link">
            Log in
          </NuxtLink>

          <NuxtLink to="/register" class="signup-link">
            Sign up
          </NuxtLink>
        </div>

      </div>
    </nav>

    <!-- HERO SECTION -->
    <section class="hero">

      <div class="hero-copy">

        <span class="eyebrow">
          ✦ BUILT FOR CSU STUDENT GROUPS
        </span>

        <h1>
          Banking made<br>
          simple.<br>
          <em>
            Connections are<br>
            made stronger.
          </em>
        </h1>

        <p>
          NexusBank helps student organizations, class groups,
          project teams, and friends manage shared funds and
          personal wallet activity in one organized place.
        </p>

        <NuxtLink
          :to="isLoggedIn ? '/dashboard' : '/register'"
          class="get-started"
        >
          {{ isLoggedIn ? 'Go to Dashboard' : 'Get Started' }}
          <span>→</span>
        </NuxtLink>

        <div class="hero-points">
          <span>✓ Clear records</span>
          <span>✓ Group approvals</span>
          <span>✓ Student-friendly</span>
        </div>

      </div>

      <!-- WALLET PREVIEW -->
      <div class="wallet-preview">

        <div class="wallet-top">
          <span>PERSONAL WALLET</span>
          <b>AS</b>
        </div>

        <small>Available balance</small>

        <strong class="wallet-balance">
          ₱12,850.00
        </strong>

        <div class="wallet-actions">
          <span>Deposit</span>
          <span>Withdraw</span>
        </div>

        <div class="mini-group">
          <span class="mini-icon">♧</span>

          <div>
            <small>ITE 18 Project</small>
            <strong>₱8,450.00</strong>
          </div>

          <b>● On track</b>
        </div>

        <div class="mini-activity">
          <span>▣</span>

          <div>
            <strong>Wallet deposit</strong>
            <small>Today, 9:42 AM</small>
          </div>

          <b>+₱1,250.00</b>
        </div>

        <div class="mini-activity">
          <span>♧</span>

          <div>
            <strong>Group contribution</strong>
            <small>Yesterday</small>
          </div>

          <b class="pending">Pending</b>
        </div>

      </div>

    </section>

    <!-- FEATURES SECTION -->
    <section id="features" class="features">

      <span class="eyebrow">
        EVERYTHING IN ONE PLACE
      </span>

      <h2>
        Shared money, made easier to manage.
      </h2>

      <p class="section-intro">
        Designed around how student groups actually collect,
        track, and use funds.
      </p>

      <div class="feature-grid">

        <article
          v-for="feature in features"
          :key="feature.title"
        >
          <span class="feature-icon">
            {{ feature.icon }}
          </span>

          <h3>{{ feature.title }}</h3>

          <p>{{ feature.text }}</p>

          <a href="#how-it-works">
            Learn more →
          </a>
        </article>

      </div>

    </section>

    <!-- HOW IT WORKS -->
    <section id="how-it-works" class="how">

      <span class="eyebrow">
        SIMPLE AND TRANSPARENT
      </span>

      <h2>
        Keep everyone on the same page.
      </h2>

      <p>
        Create or join a group, record contributions,
        and review withdrawal requests through member approvals.
      </p>

      <NuxtLink to="/register" class="get-started">
        Create your NexusBank account →
      </NuxtLink>

    </section>

    <!-- MINIMAL FOOTER -->
    <footer class="landing-footer">

      <div class="footer-inner">

        <NuxtLink to="/" class="brand footer-brand">
          <span class="brand-logo">N</span>
          <strong>NexusBank</strong>
        </NuxtLink>

        <div class="footer-copyright">
          <span>
            © 2026 NexusBank · Caraga State University
          </span>

          <span class="footer-disclaimer">
            Academic demonstration only.
          </span>
        </div>

      </div>

    </footer>

  </main>
</template>

<style scoped>
/* ========================================
   GLOBAL PAGE
======================================== */

.landing-page {
  min-height: 100vh;
  background: #f5f8f5;
  color: #1d382e;
  font-family: var(--font-primary, 'DM Sans', 'Segoe UI', Arial, sans-serif);
}

* {
  box-sizing: border-box;
}

/* ========================================
   NAVIGATION BAR
======================================== */

.landing-nav {
  position: sticky;
  top: 0;
  z-index: 100;
  width: 100%;
  height: 72px;

  background: rgba(255, 255, 255, 0.97);
  border-bottom: 1px solid #e8eee9;

  transition:
    background 0.3s ease,
    border-color 0.3s ease,
    box-shadow 0.3s ease;
}

.landing-nav.nav-scrolled {
  background: rgba(255,255,255,.97);
  border-bottom-color: #e8eee9;
  box-shadow: 0 4px 18px rgba(20, 52, 40, 0.07);
}

.nav-inner {
  width: min(1120px, calc(100% - 64px));
  height: 100%;
  margin: 0 auto;

  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 25px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;

  color: #203a30;
  text-decoration: none;
  font-size: 15px;
  flex-shrink: 0;
}

.brand-logo {
  display: grid;
  place-items: center;

  width: 32px;
  height: 32px;

  border-radius: 9px;
  background: #91d9ba;
  color: #19382e;

  font-size: 17px;
  font-weight: 800;
}

.landing-nav.nav-scrolled .brand {
  color: #ffffff;
}

.nav-center,
.nav-actions {
  display: flex;
  align-items: center;
  gap: 28px;
}

.nav-center a,
.login-link {
  color: #40534a;
  text-decoration: none;
  font-size: 12px;
  transition: color 0.3s ease;
}

.landing-nav.nav-scrolled .nav-center a,
.landing-nav.nav-scrolled .login-link {
  color: #ffffff;
}

.nav-center a:hover,
.login-link:hover {
  color: #78c9a5;
}

.signup-link {
  padding: 11px 18px;
  border-radius: 9px;

  background: #19382e;
  color: #ffffff;

  text-decoration: none;
  font-size: 12px;
  font-weight: 700;

  transition: 0.3s ease;
}

.signup-link:hover {
  background: #39775f;
}

.landing-nav.nav-scrolled .signup-link {
  background: #91d9ba;
  color: #19382e;
}

/* ========================================
   HERO SECTION
======================================== */

.hero {
  width: min(1120px, 100%);
  min-height: 540px;
  margin: 0 auto;
  padding: 65px 6%;

  display: grid;
  grid-template-columns: 1fr 1fr;
  align-items: center;
  gap: 60px;
}

.eyebrow {
  display: inline-block;
  color: #438d75;

  font-size: 10px;
  font-weight: 800;
  letter-spacing: 1.2px;
}

.hero-copy h1 {
  margin: 18px 0;

  color: #19382e;
  font-family: Georgia, serif;

  font-size: clamp(40px, 5vw, 57px);
  line-height: 1.02;
  letter-spacing: -2px;
}

.hero-copy h1 em {
  color: #4b8b76;
  font-style: normal;
}

.hero-copy > p {
  max-width: 470px;
  color: #78867e;

  font-size: 14px;
  line-height: 1.8;
}

.get-started {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 22px;

  margin-top: 15px;
  padding: 15px 19px;

  border-radius: 9px;
  background: #19382e;
  color: #ffffff;

  text-decoration: none;
  font-size: 12px;
  font-weight: 700;

  transition: 0.3s ease;
}

.get-started:hover {
  background: #39775f;
  transform: translateY(-2px);
}

.hero-points {
  display: flex;
  flex-wrap: wrap;
  gap: 17px;

  margin-top: 25px;
  color: #63766b;
  font-size: 11px;
}

/* ========================================
   WALLET PREVIEW
======================================== */

.wallet-preview {
  width: min(100%, 410px);
  justify-self: center;

  padding: 28px;
  border-radius: 20px;

  background: #19382e;
  color: #ffffff;

  box-shadow: 0 20px 50px rgba(25, 56, 46, 0.15);

  transform: rotate(1deg);
  transition: transform 0.3s ease;
}

.wallet-preview:hover {
  transform: rotate(0deg) translateY(-4px);
}

.wallet-top {
  display: flex;
  align-items: center;
  justify-content: space-between;

  color: #a9d9c4;
  font-size: 10px;
  letter-spacing: 1px;
}

.wallet-top b {
  display: grid;
  place-items: center;

  width: 32px;
  height: 32px;

  border-radius: 50%;
  background: #91d9ba;
  color: #19382e;

  font-size: 10px;
}

.wallet-preview > small {
  display: block;
  margin-top: 15px;

  color: #c0d1c8;
  font-size: 11px;
}

.wallet-balance {
  display: block;
  margin: 10px 0 20px;

  font-size: 31px;
  letter-spacing: -1px;
}

.wallet-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 9px;
}

.wallet-actions span {
  padding: 12px;

  border: 1px solid #45665a;
  border-radius: 8px;

  text-align: center;
  font-size: 11px;
}

.wallet-actions span:first-child {
  background: #91d9ba;
  color: #19382e;
  border-color: #91d9ba;
}

.mini-group {
  display: flex;
  align-items: center;
  gap: 11px;

  margin-top: 17px;
  padding: 13px;

  border-radius: 10px;
  background: #ffffff;
  color: #213b30;
}

.mini-icon {
  display: grid;
  place-items: center;

  width: 32px;
  height: 32px;

  border-radius: 8px;
  background: #e3f4eb;
  color: #34775c;
}

.mini-group div,
.mini-activity div {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 5px;
}

.mini-group small,
.mini-activity small {
  color: #87938c;
  font-size: 9px;
}

.mini-group strong {
  font-size: 12px;
}

.mini-group > b {
  padding: 6px 8px;
  border-radius: 20px;

  background: #e4f5eb;
  color: #28724a;

  font-size: 9px;
}

.mini-activity {
  display: flex;
  align-items: center;
  gap: 11px;

  margin-top: 16px;
}

.mini-activity > span {
  display: grid;
  place-items: center;

  width: 31px;
  height: 31px;

  border-radius: 8px;
  background: #315448;
  color: #a9d9c4;
}

.mini-activity strong {
  font-size: 10px;
}

.mini-activity > b {
  color: #73c79d;
  font-size: 9px;
}

.mini-activity .pending {
  padding: 6px 8px;
  border-radius: 20px;

  background: #fff0d5;
  color: #9a6b21;
}

/* ========================================
   FEATURES SECTION
======================================== */

.features {
  padding: 65px max(calc((100% - 1120px) / 2 + 6%), 5%);
  background: #ffffff;
}

.features h2,
.how h2 {
  margin: 12px 0;

  color: #243d32;
  font-size: clamp(23px, 3vw, 29px);
  letter-spacing: -0.8px;
}

.section-intro,
.how > p {
  color: #829087;
  font-size: 13px;
  line-height: 1.8;
}

.feature-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 18px;

  margin-top: 30px;
}

.feature-grid article {
  padding: 24px;

  border: 1px solid #e6ece7;
  border-radius: 13px;

  background: #f8faf8;
  transition: 0.3s ease;
}

.feature-grid article:hover {
  transform: translateY(-4px);
  border-color: #a8d9c0;
  box-shadow: 0 10px 25px rgba(25, 56, 46, 0.06);
}

.feature-icon {
  display: grid;
  place-items: center;

  width: 38px;
  height: 38px;

  border-radius: 9px;
  background: #e1f3e9;
  color: #43866d;

  font-size: 19px;
}

.feature-grid h3 {
  margin: 16px 0 8px;
  font-size: 14px;
}

.feature-grid p {
  min-height: 48px;

  color: #7d8b82;
  font-size: 12px;
  line-height: 1.7;
}

.feature-grid a {
  color: #39775f;
  text-decoration: none;

  font-size: 11px;
  font-weight: 700;
}

/* ========================================
   HOW IT WORKS
======================================== */

.how {
  padding: 70px 8%;
  text-align: center;
}

.how > p {
  max-width: 620px;
  margin: 0 auto;
}

/* ========================================
   MINIMAL FOOTER
======================================== */

.landing-footer {
  width: 100%;
  padding: 17px 0;

  background: #ffffff;
  border-top: 1px solid #e7ece8;
}

.footer-inner {
  width: min(1080px, calc(100% - 64px));
  min-height: 36px;
  margin: 0 auto;

  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}

.footer-brand {
  flex-shrink: 0;
}

.footer-brand .brand-logo {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  font-size: 15px;
}

.footer-brand strong {
  font-size: 13px;
}

.footer-copyright {
  display: flex;
  align-items: center;
  gap: 16px;

  color: #87928b;
  font-size: 10px;
}

.footer-disclaimer {
  padding-left: 16px;
  border-left: 1px solid #e5ece7;
}

/* ========================================
   TABLET RESPONSIVENESS
======================================== */

@media (max-width: 900px) {
  .hero {
    gap: 35px;
  }

  .hero-copy h1 {
    font-size: 43px;
  }

  .wallet-preview {
    padding: 23px;
  }

  .feature-grid {
    gap: 12px;
  }
}

/* ========================================
   MOBILE RESPONSIVENESS
======================================== */

@media (max-width: 700px) {

  .landing-nav {
    height: 64px;
  }

  .nav-inner {
    width: calc(100% - 36px);
  }

  .nav-center {
    display: none;
  }

  .nav-actions {
    gap: 15px;
  }

  .login-link,
  .signup-link {
    font-size: 11px;
  }

  .signup-link {
    padding: 10px 13px;
  }

  .hero {
    grid-template-columns: 1fr;
    gap: 40px;

    padding: 48px 22px;
  }

  .hero-copy h1 {
    font-size: clamp(39px, 10vw, 48px);
  }

  .hero-copy > p {
    font-size: 13px;
  }

  .hero-points {
    gap: 12px;
  }

  .wallet-preview {
    width: 100%;
    max-width: 420px;
    padding: 24px;
  }

  .features {
    padding: 48px 20px;
  }

  .features h2,
  .how h2 {
    font-size: 24px;
  }

  .feature-grid {
    grid-template-columns: 1fr;
  }

  .feature-grid article {
    padding: 22px;
  }

  .feature-grid p {
    min-height: 0;
  }

  .how {
    padding: 55px 22px;
  }

  .landing-footer {
    padding: 17px 0;
  }

  .footer-inner {
    width: calc(100% - 40px);

    align-items: flex-start;
    flex-direction: column;
    gap: 13px;
  }

  .footer-copyright {
    flex-wrap: wrap;
    gap: 7px;

    font-size: 9px;
  }

  .footer-disclaimer {
    padding-left: 0;
    border-left: none;
  }
}

/* ========================================
   SMALL MOBILE DEVICES
======================================== */

@media (max-width: 380px) {
  .brand {
    font-size: 13px;
  }

  .nav-actions {
    gap: 10px;
  }

  .hero-copy h1 {
    font-size: 37px;
  }

  .wallet-balance {
    font-size: 27px;
  }

  .mini-group > b {
    font-size: 8px;
  }
}
</style>

<style>
/* Landing navigation keeps the same light appearance before and after scrolling. */
.landing-nav.nav-scrolled { background:rgba(255,255,255,.97) !important; border-bottom-color:#e8eee9 !important; }
.landing-nav.nav-scrolled .brand, .landing-nav.nav-scrolled .nav-center a, .landing-nav.nav-scrolled .login-link { color:#203a30 !important; }
.landing-nav.nav-scrolled .signup-link { background:#19382e !important; color:#fff !important; }
.landing-nav .brand-logo { width:36px; height:36px; border-radius:10px; background:#89d7b7; color:#19352e; font-weight:800; }
</style>


<style scoped>
/* Final visual polish: layered green hero, clearer page rhythm and responsive cards. */
.hero {
  position: relative;
  isolation: isolate;
  width: 100%;
  max-width: none;
  padding-left: max(calc((100% - 1120px) / 2 + 6%), 5%);
  padding-right: max(calc((100% - 1120px) / 2 + 6%), 5%);
  background:
    radial-gradient(circle at 83% 18%, rgba(137, 215, 183, .28), transparent 24%),
    radial-gradient(circle at 8% 90%, rgba(216, 239, 225, .75), transparent 28%),
    linear-gradient(125deg, #f7fbf8 0%, #eef7f1 52%, #e2f1e8 100%);
}
.hero::before,
.hero::after {
  content: "";
  position: absolute;
  z-index: -1;
  pointer-events: none;
  border: 1px solid rgba(63, 132, 101, .13);
  border-radius: 50%;
}
.hero::before {
  width: 430px;
  height: 430px;
  right: 4%;
  top: 5%;
}
.hero::after {
  width: 310px;
  height: 310px;
  right: 9%;
  top: 15%;
}
.hero-copy { position: relative; z-index: 1; }
.hero-copy h1 { text-wrap: balance; }
.wallet-preview {
  position: relative;
  z-index: 1;
  border: 1px solid rgba(255,255,255,.12);
  background: linear-gradient(145deg, #214b3d 0%, #142f28 100%);
  box-shadow: 0 28px 70px rgba(25, 56, 46, .22);
}
.features {
  position: relative;
  background: #fff;
}
.features::before {
  content: "";
  display: block;
  width: 54px;
  height: 4px;
  margin-bottom: 20px;
  border-radius: 99px;
  background: #89d7b7;
}
.feature-grid article {
  min-height: 218px;
  background: linear-gradient(160deg, #fff 0%, #f6faf7 100%);
  box-shadow: 0 8px 25px rgba(25, 56, 46, .035);
}
.feature-icon {
  box-shadow: inset 0 0 0 1px rgba(67, 134, 109, .08);
}
.how {
  position: relative;
  overflow: hidden;
  background:
    radial-gradient(circle at 15% 20%, rgba(137,215,183,.12), transparent 28%),
    linear-gradient(135deg, #19382e 0%, #245542 100%);
  color: #fff;
}
.how .eyebrow { color: #9ce0c0; }
.how h2 { color: #fff; }
.how > p { color: #d0e0d7; }
.how .get-started {
  margin-top: 24px;
  background: #91d9ba;
  color: #19382e;
}
.how .get-started:hover { background: #b4ebd0; }
.landing-footer { background: #f8fbf8; }
@media (max-width: 760px) {
  .hero {
    padding: 48px 22px;
    gap: 36px;
  }
  .hero::before { width: 300px; height: 300px; right: -90px; }
  .hero::after { width: 220px; height: 220px; right: -45px; }
  .feature-grid { grid-template-columns: 1fr; }
  .feature-grid article { min-height: 0; }
}
</style>
