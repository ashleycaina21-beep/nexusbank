import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const exists = (path) => existsSync(new URL(`../${path}`, import.meta.url))

test('canonical group withdrawal page enforces minimum membership, two approvals, and no self-approval', () => {
  const page = read('app/pages/groups/withdrawal-requests.vue')
  assert.match(page, /membersCount\.value < 3/)
  assert.match(page, /request\.requestedById === currentUser\.value\.id/)
  assert.match(page, /request\.approvedBy\.length < request\.requiredApprovals/)
  assert.match(page, /GRP-WD-\$\{request\.id\}/)
})

test('all seven instructor feedback areas have an implementation entry point', () => {
  assert.match(read('app/pages/groups/[id]/[section].vue'), /Add Members/)
  assert.match(read('app/pages/groups/index.vue'), /startScanner/)
  assert.match(read('app/pages/groups/[id]/[section].vue'), /Group Analytics/)
  assert.ok(exists('app/pages/groups/[id]/termination.vue'))
  assert.ok(exists('app/pages/admin/access-requests.vue'))
  assert.ok(exists('app/pages/receipts/[id].vue'))
  assert.match(read('app/assets/css/main.css'), /max-width: 480px/)
})

test('the routed group members page exposes the owner Add Person workflow', () => {
  const membersPage = read('app/pages/groups/[id]/members.vue')
  assert.match(membersPage, /class="add-member-button"/)
  assert.match(membersPage, /availableUsers/)
  assert.match(membersPage, /getOrCreateGroupData\(group\.value\)/)
  assert.match(membersPage, /Add Members/)
})

test('group invitation QR links open the join form on the current app origin', () => {
  const membersPage = read('app/pages/groups/[id]/members.vue')
  const groupsPage = read('app/pages/groups/index.vue')
  const sectionPage = read('app/pages/groups/[id]/[section].vue')

  assert.match(membersPage, /new URL\('\/groups', requestUrl\.origin\)/)
  assert.match(groupsPage, /route\.query\.invitationCode/)
  assert.match(groupsPage, /activeModal\.value = 'join'/)
  assert.match(sectionPage, /new URL\('\/groups', requestUrl\.origin\)/)
  assert.doesNotMatch(sectionPage, /nexusbank\.local\/join/)
})

test('dashboard group balances use the transaction ledger and year chart uses calendar months', () => {
  const dashboard = read('app/pages/dashboard.vue')

  assert.match(dashboard, /balance:\s*getGroupBalance\(group\.id\)/)
  assert.match(dashboard, /const firstMonth = isCalendarYear\s*\?\s*0/)
  assert.match(dashboard, /firstMonth \+ index/)
})

test('closed groups retain history but block member invitations and repeat termination', () => {
  const workspace = read('app/composables/useGroupWorkspace.ts')
  const membersPage = read('app/pages/groups/[id]/members.vue')
  const terminationPage = read('app/pages/groups/[id]/termination.vue')

  assert.match(workspace, /group\.status === 'Closed'/)
  assert.match(membersPage, /isGroupOwner && group\.status !== 'Closed'/)
  assert.match(terminationPage, /group\.status === 'Closed'/)
  assert.match(terminationPage, /View transaction history/)
})

test('admin access decisions persist in mock state and note failures are surfaced', () => {
  const requests = read('app/composables/Admin/useAdminAccessRequests.ts')
  const page = read('app/pages/admin/access-requests.vue')

  assert.match(requests, /request\.status = status/)
  assert.match(requests, /request\.adminNote = note\.trim\(\)/)
  assert.match(requests, /request\.requestType === 'Account Reactivation'/)
  assert.match(requests, /reactivateUser\(account\.id\)/)
  assert.match(page, /Unable to save this note/)
  for (const name of ['useAdminUsers', 'useAdminGroups', 'useAdminIssues']) {
    assert.match(
      read(`app/composables/Admin/${name}.ts`),
      /import \{ useAdminAuditLogs \} from '\.\/useAdminAuditLogs'/
    )
  }
})

test('administrator pages are protected by the admin route middleware', () => {
  assert.match(read('app/middleware/admin.ts'), /System Administrator/)
  for (const path of ['index.vue','users.vue','groups.vue','transactions.vue','issues.vue','audit-logs.vue','access-requests.vue','settings.vue']) {
    const page = read(`app/pages/admin/${path}`)
    assert.match(page, /middleware: 'admin'/)
    if (page.includes('<AppButton')) {
      assert.match(page, /import AppButton from '~\/components\/buttons\/AppButton\.vue'/)
    }
    if (page.includes('<SummaryCard')) {
      assert.match(page, /import SummaryCard from '~\/components\/dashboard\/SummaryCard\.vue'/)
    }
  }
})

test('personal receipts are printable and warn that demo records are not money transfers', () => {
  const receipt = read('app/pages/receipts/[id].vue')
  assert.match(receipt, /printReceipt/)
  assert.match(receipt, /not proof of an actual money transfer/)
})

test('personal withdrawal preview uses wallet balance and Xendit withdrawals require OTP', () => {
  const page = read('app/pages/withdraw.vue')

  assert.match(page, /balance\.value - withdrawalAmount\.value/)
  assert.match(page, /withdrawalAmount > balance/)
  assert.match(page, /\/accounts\/me\/withdraw\/otp/)
  assert.match(page, /\/accounts\/me\/withdraw'/)
  assert.match(page, /Idempotency-Key/)
  assert.match(page, /showOtpEntry/)
})

test('auth route guards restore the logged-in user after a full-page payment return', () => {
  for (const path of ['app/middleware/auth.ts', 'app/plugins/auth.global.ts']) {
    const source = read(path)
    assert.match(source, /useCookie<unknown \| null>\('nexusbank-session'\)/)
    assert.match(
      source,
      /useState<unknown \| null>\([\s\S]*?'nexusbank-current-user'[\s\S]*?sessionCookie\.value/
    )
  }
})

test('personal and group printable financial reports are available from transaction pages', () => {
  assert.ok(exists('app/pages/transaction-report.vue'))
  assert.ok(exists('app/pages/groups/[id]/report.vue'))
  assert.match(read('app/pages/transactions.vue'), /Personal Transaction Report/)
  assert.match(read('app/pages/groups/[id]/transactions.vue'), /Financial Report/)
  assert.match(read('app/pages/transaction-report.vue'), /window\.print\(\)/)
  assert.match(read('app/pages/groups/[id]/report.vue'), /window\.print\(\)/)
})

test('pages explicitly import app composables for stable SSR bindings', () => {
  const walletPages = [
    'app/pages/deposit.vue',
    'app/pages/transactions.vue',
    'app/pages/transaction-report.vue',
    'app/pages/receipts/[id].vue'
  ]
  const groupPages = [
    'app/pages/groups/contributions.vue',
    'app/pages/groups/group-wallet.vue',
    'app/pages/groups/index.vue',
    'app/pages/groups/withdrawal-requests.vue',
    'app/pages/profile.vue',
    'app/pages/profile.backup.vue',
    'app/pages/groups/[id]/index.vue',
    'app/pages/groups/[id]/members.vue',
    'app/pages/groups/[id]/[section].vue',
    'app/pages/groups/[id]/analytics.vue',
    'app/pages/groups/[id]/report.vue',
    'app/pages/groups/[id]/transactions.vue',
    'app/pages/groups/[id]/termination.vue'
  ]
  const authPages = [
    'app/pages/profile.vue',
    'app/pages/profile.backup.vue',
    'app/pages/transaction-report.vue',
    'app/pages/groups/contributions.vue',
    'app/pages/groups/group-wallet.vue',
    'app/pages/groups/index.vue',
    'app/pages/groups/[id]/index.vue',
    'app/pages/groups/[id]/analytics.vue',
    'app/pages/groups/[id]/members.vue',
    'app/pages/groups/[id]/report.vue',
    'app/pages/groups/[id]/termination.vue',
    'app/pages/groups/[id]/transactions.vue',
    'app/pages/groups/[id]/[section].vue'
  ]
  const workspacePages = [
    'app/pages/groups/contributions.vue',
    'app/pages/groups/group-wallet.vue',
    'app/pages/groups/index.vue',
    'app/pages/groups/[id]/index.vue',
    'app/pages/groups/[id]/analytics.vue',
    'app/pages/groups/[id]/members.vue',
    'app/pages/groups/[id]/report.vue',
    'app/pages/groups/[id]/transactions.vue',
    'app/pages/groups/[id]/[section].vue'
  ]

  for (const page of walletPages) {
    assert.match(read(page), /import \{ useWallet \} from '~\/composables\/useWallet'/, page)
  }
  for (const page of groupPages) {
    assert.match(read(page), /import \{ useGroups \} from '~\/composables\/useGroups'/, page)
  }
  for (const page of authPages) {
    assert.match(read(page), /import \{ useAuth \} from '~\/composables\/useAuth'/, page)
  }
  for (const page of workspacePages) {
    assert.match(read(page), /import \{ useGroupWorkspace \} from '~\/composables\/useGroupWorkspace'/, page)
  }
  assert.match(read('app/composables/useContributions.ts'), /import \{ useGroupWorkspace \} from '\.\/useGroupWorkspace'/)
  assert.match(read('app/layouts/admin.vue'), /import \{ useSidebar \} from '~\/composables\/useSidebar'/)
})


test('closed groups remain available in the archive and group navigation uses group-local pages', () => {
  const groups = read('app/composables/useGroups.ts')
  const archive = read('app/pages/groups/index.vue')
  const nav = read('app/components/groups/GroupNavigation.vue')
  const wallet = read('app/pages/groups/[id]/[section].vue')
  assert.match(groups, /function getUserGroupsIncludingClosed\(userId: number\)/)
  assert.match(archive, /Closed Groups/)
  assert.match(archive, /View Group History/)
  assert.match(nav, /`\/groups\/group-wallet\?groupId=\$\{props\.groupId\}`/)
  assert.match(nav, /`\/groups\/contributions\?groupId=\$\{props\.groupId\}`/)
  assert.match(wallet, /AVAILABLE GROUP BALANCE/)
  assert.match(wallet, /Historical view/)
})

test('group workspace navigation fills one bar and uses the correct group destinations', () => {
  const nav = read('app/components/groups/GroupNavigation.vue')
  const contributions = read('app/pages/groups/contributions.vue')
  const withdrawals = read('app/pages/groups/withdrawal-requests.vue')
  const transactions = read('app/pages/groups/[id]/transactions.vue')
  const analytics = read('app/pages/groups/[id]/analytics.vue')
  const wallet = read('app/pages/groups/group-wallet.vue')

  assert.match(nav, /flex: 1 1 0/)
  assert.match(nav, /group-wallet\?groupId=/)
  assert.match(nav, /groups\/contributions\?groupId=/)
  for (const page of [contributions, withdrawals, transactions, analytics]) {
    assert.match(page, /<GroupNavigation/)
    assert.doesNotMatch(page, /<nav class="group-nav"/)
  }
  assert.match(wallet, /route\.query\.groupId/)
  assert.match(wallet, /GroupNavigation/)
})

test('only the landing page renders a site footer', () => {
  const landing = read('app/pages/index.vue')
  assert.match(landing, /<footer class="landing-footer">/)

  for (const file of [
    'app/layouts/default.vue',
    'app/layouts/admin.vue',
    'app/pages/login.vue',
    'app/pages/register.vue',
    'app/pages/forgot-password.vue',
    'app/pages/transaction-report.vue',
    'app/pages/groups/[id]/report.vue'
  ]) {
    assert.doesNotMatch(read(file), /<footer\b|LayoutAppFooter/, file)
  }
})


test('admin layout content and header respond to expanded and collapsed sidebar widths', () => {
  const layout = read('app/layouts/admin.vue')
  assert.match(layout, /const \{ isCollapsed \} = useSidebar\(\)/)
  assert.match(layout, /sidebar-is-collapsed': isCollapsed/)
  assert.match(layout, /--sidebar-current-width: 220px/)
  assert.match(layout, /--sidebar-current-width: 76px/)
  assert.match(layout, /width: calc\(100% - var\(--sidebar-current-width\)\)/)
  assert.match(layout, /margin-left: var\(--sidebar-current-width\)/)
})

test('admin group and transaction monitoring use the member-facing shared ledgers', () => {
  const groups = read('app/composables/Admin/useAdminGroups.ts')
  const transactions = read('app/composables/Admin/useAdminTransactions.ts')
  assert.match(groups, /import \{ useGroups \} from '~\/composables\/useGroups'/)
  assert.match(groups, /balance: getGroupBalance\(group\.id\)/)
  assert.match(groups, /status: group\.status === 'Closed' \? 'Closed' : 'Active'/)
  assert.match(transactions, /import \{ useWallet \} from '~\/composables\/useWallet'/)
  assert.match(transactions, /import \{ useGroupWorkspace \} from '~\/composables\/useGroupWorkspace'/)
  assert.match(transactions, /personalTransactions\.value\.map/)
  assert.match(transactions, /groupTransactions\.value\.map/)
  const apiMap = read('ADMIN-API-ALIGNMENT.md')
  assert.ok(apiMap.includes('`GET /api/admin/overview`'))
  assert.match(apiMap, /no issue\/ticket endpoint appears/)
})


test('admin profile control stays within admin area and logout returns to login', async () => {
  const header = await read('app/components/layout/AppHeader.vue')
  const sidebar = await read('app/components/layout/AppSidebar.vue')
  assert.match(header, /route\.path\.startsWith\('\/admin'\) \? '\/admin\/settings' : '\/profile'/)
  assert.match(sidebar, /navigateTo\('\/login', \{ replace: true \}\)/)
})

test('group tabs place withdrawal requests on the request management page', async () => {
  const navigation = await read('app/components/groups/GroupNavigation.vue')
  assert.match(navigation, /path === 'withdrawals'.*groups\/withdrawal-requests\?groupId=/)
})

test('group financial pages render breadcrumb before the horizontal group navigation', async () => {
  for (const file of ['app/pages/groups/contributions.vue','app/pages/groups/withdrawal-requests.vue','app/pages/groups/[id]/transactions.vue','app/pages/groups/[id]/analytics.vue']) {
    const source = await read(file)
    const breadcrumb = source.indexOf('class="breadcrumb"')
    const navigation = source.indexOf('<GroupNavigation')
    assert.ok(breadcrumb >= 0 && navigation > breadcrumb, `${file} should render breadcrumb before group navigation`)
  }

  const withdrawals = await read('app/pages/groups/withdrawal-requests.vue')
  assert.match(withdrawals, /\.breadcrumb \{[\s\S]*?display: flex;[\s\S]*?gap: 9px;[\s\S]*?font-size: 11px;/)
  assert.match(withdrawals, /\.breadcrumb a \{[\s\S]*?color: #60766a;[\s\S]*?text-decoration: none;/)
})


test('auth screens stay fixed without footers while landing retains its footer', () => {
  const landing = read('app/pages/index.vue')
  const login = read('app/pages/login.vue')
  const register = read('app/pages/register.vue')
  const forgotPassword = read('app/pages/forgot-password.vue')
  assert.match(landing, /radial-gradient\(circle at 83% 18%/)
  assert.match(landing, /\.how \{[\s\S]*?linear-gradient\(135deg, #19382e/)
  assert.match(landing, /<footer class="landing-footer">/)
  assert.match(login, /background-clip: text;/)
  assert.match(register, /background-clip: text;/)
  for (const page of [login, register, forgotPassword]) {
    assert.doesNotMatch(page, /<footer\b|welcome-footer/)
  }
  for (const page of [login, register]) {
    assert.match(page, /height: 100dvh;/)
    assert.match(page, /auth-static-page/)
    assert.doesNotMatch(page, /position:\s*sticky/)
    assert.doesNotMatch(page, /height:auto; min-height:100dvh; overflow:auto/)
  }
})

test('dashboard uses Lucide icons and preserves balance divider and period dropdown affordance', () => {
  const dashboard = read('app/pages/dashboard.vue')
  assert.match(dashboard, /from '@lucide\/vue'/)
  for (const icon of ['Wallet', 'Users', 'Clock3', 'CalendarDays', 'Eye', 'EyeOff']) {
    assert.match(dashboard, new RegExp(`<${icon}\\b`))
  }
  assert.match(dashboard, /personal-card \.summary-bottom[\s\S]*?border-top: 1px solid/)
  assert.match(dashboard, /background-position: right 11px center/)
})

test('my groups page does not render a false empty state beneath existing groups', () => {
  const groups = read('app/pages/groups/index.vue')
  assert.match(groups, /v-if="!filteredGroups\.length && !closedGroups\.length" class="empty-state"/)
  assert.match(groups, /No active groups match your filters/)
  assert.match(groups, /Your group workspace is ready to begin/)
})

test('withdrawal requests page has a consistent four-state request summary', () => {
  const page = read('app/pages/groups/withdrawal-requests.vue')
  const wallet = read('app/pages/groups/group-wallet.vue')
  assert.match(page, /request-summary-grid/)
  assert.match(page, /\.withdrawal-page \{[\s\S]*?width: 100%;[\s\S]*?max-width: 1500px;[\s\S]*?margin: 0 auto;/)
  assert.match(wallet, /\.group-wallet-page \{[\s\S]*?width: 100%;[\s\S]*?max-width: 1500px;/)
  for (const label of ['Total requests', 'Pending', 'Approved', 'Rejected']) {
    assert.ok(page.includes(label))
  }
  assert.match(page, /grid-template-columns: repeat\(4, minmax\(0, 1fr\)\)/)
})


test('group withdrawal requests reserve pending funds using the shared workspace ledger', () => {
  const workspace = read('app/composables/useGroupWorkspace.ts')
  const page = read('app/pages/groups/withdrawal-requests.vue')
  assert.match(workspace, /getGroupReservedWithdrawalAmount/)
  assert.match(workspace, /request\.status === 'Pending'/)
  assert.match(workspace, /getGroupAvailableBalance/)
  assert.match(page, /getGroupAvailableBalance\(group\.value\.id\)/)
  assert.match(page, /request\.id\s*\)/)
  assert.match(page, /reservedAmount/)
})

test('legacy group withdrawal route redirects to the canonical shared-ledger page', () => {
  const legacy = read('app/pages/groups/[id]/withdrawals.vue')
  assert.match(legacy, /navigateTo\(/)
  assert.match(legacy, /\/groups\/withdrawal-requests/)
  assert.match(legacy, /route\.params\.id/)
  assert.doesNotMatch(legacy, /localStorage|nexusbank-withdrawal-requests-by-group-v2/)
})

test('seeded approved withdrawal request has a matching stable transaction identifier', () => {
  const workspace = read('app/composables/useGroupWorkspace.ts')
  assert.match(workspace, /id: 'GRP-WD-2'/)
  assert.match(workspace, /id: 2,[\s\S]*?status: 'Approved'/)
})
