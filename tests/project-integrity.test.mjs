import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const exists = (path) => existsSync(new URL(`../${path}`, import.meta.url))

test('canonical group withdrawal page requires both member and admin approval quorums', () => {
  const page = read('app/pages/groups/withdrawal-requests.vue')
  assert.match(page, /membersCount\.value < 3/)
  assert.match(page, /request\.requestedById === currentUser\.value\.id/)
  assert.match(page, /memberApprovals: request\.approvedBy\.length/)
  assert.match(page, /adminApprovals: request\.adminApprovedBy\.length/)
  assert.match(page, /if \(approverIsAdmin\) request\.adminApprovedBy\.push\(approverId\)/)
  assert.match(page, /GRP-WD-\$\{request\.id\}/)
})

test('group withdrawal submissions are direct while approvals require a single-use simulated OTP', () => {
  const page = read('app/pages/groups/withdrawal-requests.vue')
  assert.match(page, /function submitRequest\(\)[\s\S]*?executeSubmitRequest\(\)/)
  assert.doesNotMatch(page, /submitRequest\(\)[\s\S]*?requestSecurity/)
  assert.match(page, /SIMULATED OTP — DEMONSTRATION ONLY/)
  assert.match(page, /no OTP was[\s\S]*?delivered/)
  assert.match(page, /generatedOtp\.value = String\(Math\.floor/)
  assert.match(page, /otpExpiresAt\.value = Date\.now\(\) \+ 5 \* 60 \* 1000/)
  assert.match(page, /Invalid simulated OTP/)
  assert.match(page, /has expired/)
  assert.match(page, /Consume the code before approval logic/)
  assert.doesNotMatch(page.slice(page.indexOf('function reject('), page.indexOf('// --------------------------------------------------', page.indexOf('function reject('))), /requestApprovalOtp/)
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

test('administrator demo accounts remain in mock auth data but are hidden from login UI', () => {
  const auth = read('app/composables/useAuth.ts')
  const serverAccounts = read('server/utils/authStore.ts')
  const login = read('app/pages/login.vue')

  for (const email of [
    'admin@nexusbank.demo',
    'admin2@nexusbank.demo',
    'admin3@nexusbank.demo',
    'admin4@nexusbank.demo'
  ]) {
    for (const source of [auth, serverAccounts]) {
      assert.ok(source.includes(email), `${email} should be available in ${source}`)
    }
    assert.ok(!login.includes(email), `${email} should not be displayed on the login page`)
  }
  assert.match(auth, /role: 'System Administrator'/)
  assert.match(serverAccounts, /role: 'System Administrator'/)
  assert.match(auth, /Admin123!/)
  assert.match(serverAccounts, /Admin123!/)
  assert.doesNotMatch(login, /Admin123!|Nexus123!/)
  assert.doesNotMatch(login, /Password: Admin123!/)
  assert.match(auth, /function verifyCredentials/)
})

test('personal receipts are printable and warn that demo records are not money transfers', () => {
  const receipt = read('app/pages/receipts/[id].vue')
  assert.match(receipt, /printReceipt/)
  assert.match(receipt, /not proof of an actual money transfer/)
})

test('personal withdrawal preview and insufficient-balance feedback use wallet balance', () => {
  const page = read('app/pages/withdraw.vue')

  assert.match(page, /balance\.value - withdrawalAmount\.value/)
  assert.match(page, /withdrawalAmount > balance/)
  assert.match(page, /recordWithdrawal\(/)
  assert.match(page, /withdrawalMethod = ref<'identifier' \| 'ewallet'>/)
  assert.match(page, /isValidRecipient/)
  assert.match(page, /09\\d\{9\}/)
  assert.match(page, /\\\+\[1-9\]\\d\{7,14\}/)
  assert.match(page, /recipientIdentifier\.value\.trim\(\)/)
  assert.match(page, /Email Address \/ Mobile Number/)
  assert.match(page, /GCash[\s\S]*Maya[\s\S]*GrabPay[\s\S]*ShopeePay[\s\S]*GoTyme[\s\S]*Coins\.ph[\s\S]*PalawanPay[\s\S]*DiskarTech/)
  assert.match(page, /v-model="recipientName"[\s\S]*v-model="recipientMobile"[\s\S]*v-model="recipientReference"/)
  assert.match(page, /E-Wallet provider/)
  assert.match(page, /withdrawalRecipient\.value/)
  assert.match(page, /E-Wallet/)
  const wallet = read('app/stores/wallet.ts')
  assert.match(wallet, /recipient: recipient\.trim\(\)/)
  assert.match(wallet, /recipientDetails\?: WithdrawalRecipientDetails/)
  assert.match(wallet, /recipientReference\?: string/)
  assert.match(read('app/pages/receipts/[id].vue'), /transaction\.recipient/)
  assert.match(read('app/pages/receipts/[id].vue'), /transaction\.recipientReference/)
  assert.match(read('app/pages/transactions.vue'), /Recipient reference/)
})

test('profile uses the shared heading and readable mobile typography', () => {
  const profile = read('app/pages/profile.vue')

  assert.match(profile, /<LayoutAppPageHeader[\s\S]*title="Profile"[\s\S]*description="Manage your personal information and account security\."/)
  assert.match(profile, /@media \(max-width: 550px\)[\s\S]*\.profile-basic-info p\s*\{\s*font-size: 14px;/)
  assert.match(profile, /\.form-group input\s*\{\s*height: 44px;\s*font-size: 16px;/)
})

test('profile address, mobile number, and birthdate persist through the mock profile API', () => {
  const profile = read('app/pages/profile.vue')
  const auth = read('app/composables/useAuth.ts')
  const api = read('server/api/auth/profile.patch.ts')
  const login = read('server/api/auth/login.post.ts')

  assert.match(auth, /address\?: string[\s\S]*mobileNumber\?: string[\s\S]*birthDate\?: string/)
  assert.match(profile, /v-model\.trim="editForm\.address"/)
  assert.match(profile, /v-model\.trim="editForm\.mobileNumber"/)
  assert.match(profile, /v-model="editForm\.birthDate"[\s\S]*type="date"/)
  assert.match(profile, /address: editForm\.value\.address\.trim\(\)/)
  assert.match(profile, /mobileNumber: editForm\.value\.mobileNumber\.trim\(\)/)
  assert.match(profile, /birthDate: editForm\.value\.birthDate/)
  assert.match(auth, /address: updatedDetails\.address \?\? currentUser\.value\.address \?\? ''/)
  assert.match(auth, /mobileNumber: updatedDetails\.mobileNumber \?\? currentUser\.value\.mobileNumber \?\? ''/)
  assert.match(auth, /birthDate: updatedDetails\.birthDate \?\? currentUser\.value\.birthDate \?\? ''/)
  assert.match(api, /user\.address = address/)
  assert.match(api, /user\.mobileNumber = mobileNumber/)
  assert.match(api, /user\.birthDate = birthDate/)
  assert.match(login, /address: user\.address[\s\S]*mobileNumber: user\.mobileNumber[\s\S]*birthDate: user\.birthDate/)
})

test('personal and group printable financial reports are available from transaction pages', () => {
  assert.ok(exists('app/pages/transaction-report.vue'))
  assert.ok(exists('app/pages/groups/[id]/report.vue'))
  assert.match(read('app/pages/transactions.vue'), /Personal Transaction Report/)
  assert.match(read('app/pages/groups/[id]/transactions.vue'), /Financial Report/)
  assert.match(read('app/pages/transaction-report.vue'), /window\.print\(\)/)
  assert.match(read('app/pages/groups/[id]/report.vue'), /window\.print\(\)/)
})

test('deposit workflow offers mock funding sources and records the selected source', () => {
  const deposit = read('app/pages/deposit.vue')
  const wallet = read('app/stores/wallet.ts')

  for (const source of ['Bank transfer', 'E-wallet', 'Cash deposit', 'Other demo source']) {
    assert.match(deposit, new RegExp(source.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
  }
  assert.match(deposit, /role="radiogroup"/)
  assert.match(deposit, /recordDeposit\(/)
  assert.match(deposit, /personal wallet/)
  assert.doesNotMatch(deposit, /Third-party Reference|deposit-reference|externalReference|Personal savings|savingsBalance/)

  const depositMethod = wallet.slice(
    wallet.indexOf('function recordDeposit'),
    wallet.indexOf('function recordWithdrawal')
  )
  assert.match(depositMethod, /balance\.value \+= amount/)
  assert.match(depositMethod, /Source: \$\{source\.trim\(\)\}/)
  assert.doesNotMatch(depositMethod, /savingsBalance|savingsTransactions/)
})

test('personal transactions omit the redundant count card but retain table filters and detail view', () => {
  const page = read('app/pages/transactions.vue')

  assert.doesNotMatch(page, /transaction-overview|Total recorded transactions|Transactions in your demo wallet history/)
  assert.match(page, /class="table-wrapper"/)
  assert.match(page, /v-model="searchQuery"/)
  assert.match(page, /selectedType/)
  assert.match(page, /viewDetails\(transaction\)/)
})

test('termination blocks unsettled finances and requires an expiring one-use simulated code', () => {
  const page = read('app/pages/groups/[id]/termination.vue')
  const settlement = read('app/composables/useGroupSettlement.ts')
  const adminGroups = read('app/composables/Admin/useAdminGroups.ts')

  for (const check of ['contributions', 'overdue', 'pending-contributions', 'withdrawal-requests', 'balance', 'collection', 'reconciliation']) {
    assert.match(settlement, new RegExp(`key: '${check}'`))
  }
  assert.match(page, /!currentSettlement\.canTerminate/)
  assert.match(page, /Date\.now\(\) \+ 5 \* 60 \* 1000/)
  assert.match(page, /consumedCodes\.value\.includes/)
  assert.match(page, /enteredCode\.value\.trim\(\) !== terminationCode\.value/)
  assert.match(page, /confirmationChecked\.value/)
  assert.match(page, /invalidateConfirmation\(\)/)
  assert.match(adminGroups, /getSettlement\(source\)\.canTerminate/)
  assert.doesNotMatch(page, /group\.value\.balance\s*=\s*0/)
})

test('members page keeps payment summaries and filters without redundant contribution columns', () => {
  const page = read('app/pages/groups/[id]/members.vue')

  assert.doesNotMatch(page, /CONTRIBUTION MONITORING|Group Payment Progress|members paid/)
  assert.match(page, /aria-label="Filter members by payment status"/)
  assert.doesNotMatch(page, /<th>CONTRIBUTION<\/th>|<th>PAYMENT STATUS<\/th>/)
})

test('group wallet page is removed and old wallet URLs redirect to the group dashboard', () => {
  const legacyPage = read('app/pages/groups/group-wallet.vue')
  const legacySection = read('app/pages/groups/[id]/[section].vue')
  const navigation = read('app/components/groups/GroupNavigation.vue')
  const sidebar = read('app/components/layout/AppSidebar.vue')

  assert.match(legacyPage, /middleware: \(to\) =>[\s\S]*Number\(to\.query\.groupId\)[\s\S]*navigateTo\(destination/)
  assert.match(legacySection, /to\.params\.section === 'wallet'[\s\S]*navigateTo\(`\/groups\/\$\{to\.params\.id\}`/)
  assert.doesNotMatch(navigation, /group-wallet|label: 'Wallet'/)
  assert.doesNotMatch(sidebar, /Group Wallet|\/groups\/group-wallet/)
  assert.match(navigation, /label: 'Dashboard', value: 'overview'/)
})

test('group member payment statuses show fifteen entries with an expand control', () => {
  const page = read('app/pages/groups/[id]/members.vue')

  assert.match(page, /displayedMembers = computed\(\(\) =>[\s\S]*?filteredMembers\.value\.slice\(0, 15\)/)
  assert.match(page, /v-for="member in displayedMembers"/)
  assert.match(page, /filteredMembers\.length > 15/)
  assert.match(page, /View all \$\{filteredMembers\.length\} members/)
  assert.match(page, /aria-label="Filter members by payment status"/)
  assert.match(page, /<option value="Paid">Paid<\/option>/)
  assert.doesNotMatch(page, /<th>CONTRIBUTION<\/th>|<th>PAYMENT STATUS<\/th>/)
})

test('members page places summaries below invitation and approval requests beside the directory', () => {
  const page = read('app/pages/groups/[id]/members.vue')

  assert.ok(page.indexOf('Invite Someone to Your Group') < page.indexOf('<section class="summary-grid">'))
  assert.ok(page.indexOf('<section class="summary-grid">') < page.indexOf('class="approval-card"'))
  assert.ok(page.indexOf('class="directory-card"') < page.indexOf('class="approval-card"'))
  assert.match(page, /member-management-grid\.has-owner-controls\s*\{\s*grid-template-columns: minmax\(0, 1\.7fr\) minmax\(270px, \.85fr\);/)
  assert.doesNotMatch(page, /No matching members|Try changing your search or filter|Clear Filters/)
  assert.match(page, /No members to display\./)
  assert.match(page, /v-if="!filteredMembers\.length"[\s\S]*class="empty-state"/)
})

test('group transactions page removes duplicate financial summary and group information panels', () => {
  const page = read('app/pages/groups/[id]/transactions.vue')

  assert.doesNotMatch(page, /Net Group Balance|Total Contributions|Total Withdrawals|Total Transactions/)
  assert.doesNotMatch(page, /GROUP INFORMATION|Financial Overview|group-information|summary-grid|balance-information/)
  assert.match(page, /Transaction Records/)
  assert.match(page, /v-for="item in filteredTransactions"/)
})

test('group overview includes required insights without a separate analytics tab', () => {
  const navigation = read('app/components/groups/GroupNavigation.vue')
  const overview = read('app/pages/groups/[id]/index.vue')

  assert.doesNotMatch(navigation, /label: 'Analytics'/)
  assert.doesNotMatch(overview, /Net Transaction Total/)
  assert.match(overview, /const totalContributions = computed/)
  assert.match(overview, /const totalWithdrawals = computed/)
  assert.match(overview, /const availableBalance = computed/)
  assert.match(overview, /Remaining Collection/)
  assert.match(overview, /Contribution Collection/)
  assert.match(overview, /Recent Group Transactions/)
  assert.ok(exists('app/pages/groups/[id]/analytics.vue'))
})

test('My Groups cards have compact layouts and responsive viewport breakpoints', () => {
  const page = read('app/pages/groups/index.vue')

  assert.match(page, /\.group-card\s*\{[\s\S]*?padding:\s*14px/)
  assert.match(page, /\.groups-grid\s*\{[\s\S]*?grid-template-columns:\s*repeat\(3/)
  assert.match(page, /@media \(max-width: 650px\)[\s\S]*?\.groups-grid,[\s\S]*?grid-template-columns: 1fr/)
  assert.match(page, /@media \(max-width: 380px\)/)
  assert.match(page, /closed-groups-section/)
})

test('additional group contributions update group funds without satisfying scheduled dues', () => {
  const page = read('app/pages/groups/contributions.vue')
  const contributionStatus = read('app/composables/useContributions.ts')

  assert.match(page, /contributionKind: 'scheduled'/)
  assert.match(page, /contributionKind: 'additional'/)
  assert.match(page, /Confirm Additional Contribution/)
  assert.match(page, /does not debit your personal wallet/)
  assert.match(contributionStatus, /transaction\.contributionKind !== 'additional'/)
})

test('group overview and members headers omit group-initial badges', () => {
  const overview = read('app/pages/groups/[id]/index.vue')
  const members = read('app/pages/groups/[id]/members.vue')

  assert.doesNotMatch(overview, /class="group-avatar"/)
  assert.doesNotMatch(members, /class="group-avatar"/)
})

test('shared application typography uses the documented DM Sans and Playfair Display scales', () => {
  const styles = read('app/assets/css/main.css')

  assert.match(styles, /--font-primary:\s*'DM Sans',\s*sans-serif/)
  assert.match(styles, /--font-display:\s*'Playfair Display',\s*Georgia,\s*serif/)
  assert.match(styles, /--text-base:\s*15px/)
  assert.match(styles, /font-size:\s*24px\s*!important/)
})

test('workspace page headings and group breadcrumbs share the design system', () => {
  const styles = read('app/assets/css/main.css')
  const savings = read('app/pages/savings.vue')
  const groups = read('app/pages/groups/index.vue')
  const members = read('app/pages/groups/[id]/members.vue')
  const groupPages = [
    'app/pages/groups/group-wallet.vue',
    'app/pages/groups/contributions.vue',
    'app/pages/groups/withdrawal-requests.vue',
    'app/pages/groups/[id]/analytics.vue',
    'app/pages/groups/[id]/transactions.vue',
    'app/pages/groups/[id]/[section].vue'
  ].map(read)

  assert.match(styles, /font-size:\s*22px\s*!important/)
  assert.match(styles, /\.app-shell \.page-content \.breadcrumb/)
  assert.doesNotMatch(savings, /PERSONAL FUNDS/)
  assert.doesNotMatch(groups, /NEXUSBANK \/ WORKSPACE/)
  assert.doesNotMatch(members, /GROUP MANAGEMENT/)
  for (const page of groupPages) {
    assert.doesNotMatch(page, /NEXUSBANK \/ GROUP FUNDS|GROUP FINANCIAL MANAGEMENT|GROUP FINANCIAL REPORT|GROUP PREFERENCES/)
  }
  assert.match(read('app/pages/groups/withdrawal-requests.vue'), /page-heading-actions/)
})

test('collapsed sidebar previews expanded navigation on desktop hover', () => {
  const sidebar = read('app/components/layout/AppSidebar.vue')
  const composable = read('app/composables/useSidebar.ts')
  const defaultLayout = read('app/layouts/default.vue')
  const adminLayout = read('app/layouts/admin.vue')

  assert.match(composable, /nexus-sidebar-hover-expanded/)
  assert.match(sidebar, /@mouseenter="handleSidebarMouseEnter"/)
  assert.match(sidebar, /@mouseleave="handleSidebarMouseLeave"/)
  assert.match(sidebar, /matchMedia\('\(hover: hover\) and \(pointer: fine\)'\)/)
  assert.match(defaultLayout, /isCollapsed && !isHoverExpanded/)
  assert.match(adminLayout, /isCollapsed && !isHoverExpanded/)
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
    'app/pages/groups/index.vue',
    'app/pages/groups/withdrawal-requests.vue',
    'app/pages/profile.vue',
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
    'app/pages/transaction-report.vue',
    'app/pages/groups/contributions.vue',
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
  const legacySection = read('app/pages/groups/[id]/[section].vue')
  assert.match(groups, /function getUserGroupsIncludingClosed\(userId: number\)/)
  assert.match(archive, /Closed Groups/)
  assert.match(archive, /View Group History/)
  assert.match(nav, /label: 'Dashboard', value: 'overview'/)
  assert.doesNotMatch(nav, /group-wallet|label: 'Wallet'/)
  assert.match(nav, /`\/groups\/contributions\?groupId=\$\{props\.groupId\}`/)
  assert.match(legacySection, /to\.params\.section === 'wallet'/)
})

test('group workspace navigation fills one bar and uses the correct group destinations', () => {
  const nav = read('app/components/groups/GroupNavigation.vue')
  const sidebar = read('app/components/layout/AppSidebar.vue')
  const dashboard = read('app/pages/groups/[id]/index.vue')
  const contributions = read('app/pages/groups/contributions.vue')
  const withdrawals = read('app/pages/groups/withdrawal-requests.vue')
  const transactions = read('app/pages/groups/[id]/transactions.vue')
  const analytics = read('app/pages/groups/[id]/analytics.vue')

  assert.match(nav, /flex: 1 1 0/)
  assert.match(nav, /label: 'Dashboard', value: 'overview'/)
  assert.doesNotMatch(nav, /group-wallet|label: 'Overview'|label: 'Wallet'/)
  assert.doesNotMatch(sidebar, /Group Wallet|\/groups\/group-wallet/)
  assert.match(dashboard, /Group Dashboard/)
  assert.match(nav, /groups\/contributions\?groupId=/)
  for (const page of [contributions, withdrawals, transactions, analytics]) {
    assert.match(page, /<GroupNavigation/)
    assert.doesNotMatch(page, /<nav class="group-nav"/)
  }
})

test('mobile group navigation opens all workspace sections from the overview without horizontal scrolling', () => {
  const nav = read('app/components/groups/GroupNavigation.vue')

  assert.match(nav, /class="mobile-overview-shortcuts"/)
  assert.match(nav, /v-if="activeTab === 'overview'"/)
  assert.match(nav, /class="mobile-overview-link"/)
  assert.match(nav, /mobile-shortcuts-grid/)
  assert.match(nav, /label: 'Dashboard', value: 'overview'/)
  assert.doesNotMatch(nav, /group-wallet|label: 'Wallet'/)
  assert.match(nav, /Back to Group Dashboard/)
  assert.match(nav, /`\/groups\/contributions\?groupId=\$\{props\.groupId\}`/)
  assert.match(nav, /@media \(max-width: 600px\)[\s\S]*\.desktop-navigation\s*\{\s*display: none;/)
  assert.match(nav, /grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/)
  const narrowPhoneStyles = nav.slice(nav.indexOf('@media (max-width: 350px)'))
  assert.match(narrowPhoneStyles, /grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/)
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
  assert.match(layout, /const \{ isCollapsed, isHoverExpanded \} = useSidebar\(\)/)
  assert.match(layout, /sidebar-is-collapsed': isCollapsed && !isHoverExpanded/)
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
    assert.doesNotMatch(page, /position:\s*sticky/)
    assert.doesNotMatch(page, /height:auto; min-height:100dvh; overflow:auto/)
  }
  assert.match(login, /auth-static-page/)
  assert.match(register, /register-static-page/)
  assert.match(register, /overflow: clip;/)
  assert.doesNotMatch(register, /overflow-y:\s*auto/)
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
  assert.match(page, /request-summary-grid/)
  assert.match(page, /\.withdrawal-page \{[\s\S]*?width: 100%;[\s\S]*?max-width: 1500px;[\s\S]*?margin: 0 auto;/)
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
