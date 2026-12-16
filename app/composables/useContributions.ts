
import type { Group } from './useGroups'
import { useGroupWorkspace } from './useGroupWorkspace'

export type MemberPaymentStatus = 'Paid' | 'Unpaid' | 'Overdue'

export interface ContributionMember {
  id: number
  name: string
  status: MemberPaymentStatus
  reminderSent: boolean
}

export interface GroupContributionData {
  title: string
  members: ContributionMember[]
}

const demoMemberNames: Record<number, string> = {
  1: 'Ashley Shanne',
  2: 'John Doe',
  3: 'Maria Cruz',
  4: 'Carlo Reyes',
  5: 'Jamie Santos',
  6: 'Alex Garcia',
  7: 'Taylor Flores',
  8: 'Jordan Dela Cruz',
  9: 'Sam Rivera',
  10: 'Patricia Lim',
  11: 'Miguel Ramos',
  12: 'Nina Bautista',
  13: 'Paolo Mendoza',
  14: 'Angela Torres',
  15: 'Rafael Garcia',
  16: 'Sofia Navarro',
  17: 'Daniel Flores',
  18: 'Isabel Ramos',
  19: 'Gabriel Lim',
  20: 'Chloe Reyes',
  21: 'Nathan Cruz',
  22: 'Mia Santos',
  23: 'Ethan Dela Cruz',
  24: 'Liam Garcia',
  25: 'Zoe Villanueva',
  26: 'Enzo Mercado'
}

function getMemberName(userId: number) {
  return demoMemberNames[userId] ?? `Demo Member ${userId}`
}

function toLocalDate(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function parseLocalDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null

  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, month - 1, day)

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null
  }

  return date
}

function addDays(date: Date, days: number) {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

function monthlyDueDate(anchor: Date, monthOffset: number) {
  const firstDay = new Date(
    anchor.getFullYear(),
    anchor.getMonth() + monthOffset,
    1
  )

  const lastDay = new Date(
    firstDay.getFullYear(),
    firstDay.getMonth() + 1,
    0
  ).getDate()

  return new Date(
    firstDay.getFullYear(),
    firstDay.getMonth(),
    Math.min(anchor.getDate(), lastDay)
  )
}

/**
 * Returns the contribution period currently due.
 */
export function getCurrentContributionPeriod(
  group: Group,
  today = new Date()
) {
  const anchor = parseLocalDate(group.dueDate)

  if (!anchor) {
    return {
      key: '',
      dueDate: '',
      valid: false
    }
  }

  const currentDate = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  )

  let dueDate = new Date(anchor)

  if (group.frequency === 'Weekly') {
    if (currentDate > anchor) {
      const difference = Math.floor(
        (currentDate.getTime() - anchor.getTime()) /
        (7 * 24 * 60 * 60 * 1000)
      )

      dueDate = addDays(anchor, difference * 7)
    }
  } else if (group.frequency === 'Monthly') {
    if (currentDate > anchor) {
      let months =
        (currentDate.getFullYear() - anchor.getFullYear()) * 12 +
        currentDate.getMonth() -
        anchor.getMonth()

      dueDate = monthlyDueDate(anchor, months)

      if (dueDate > currentDate) {
        months--
        dueDate = monthlyDueDate(anchor, months)
      }
    }
  }

  const dateString = toLocalDate(dueDate)

  return {
    key: dateString,
    dueDate: dateString,
    valid: true
  }
}

export const useContributions = () => {
  const contributionData = useState<
    Record<number, GroupContributionData>
  >('nexusbank-contribution-data', () => ({}))

  const { getGroupTransactions } = useGroupWorkspace()

  /**
   * SINGLE SOURCE OF TRUTH FOR PAYMENT STATUS.
   *
   * Only completed contribution transactions count.
   * Withdrawals are excluded.
   *
   * Legacy transactions without periodKey are matched
   * using their transaction date and contribution schedule.
   */
  function getMemberPaymentStatus(
    group: Group,
    memberId: number,
    today = new Date()
  ): MemberPaymentStatus {
    const period = getCurrentContributionPeriod(group, today)

    const payments = getGroupTransactions(group.id).filter(
      transaction =>
        transaction.type === 'Contribution' &&
        transaction.status === 'Completed' &&
        transaction.memberId === memberId &&
        transaction.contributionKind !== 'additional'
    )

    const hasPaid = payments.some(transaction => {
      if (group.frequency === 'One-time') {
        return true
      }

      if (!period.valid) return false

      // New transactions have an explicit period key.
      if (transaction.periodKey) {
        return transaction.periodKey === period.key
      }

      // Legacy transactions are matched using their date.
      const paymentDate = parseLocalDate(transaction.date)

      if (!paymentDate) return false

      const paymentPeriod = getCurrentContributionPeriod(
        group,
        paymentDate
      )

      return (
        paymentPeriod.valid &&
        paymentPeriod.key === period.key
      )
    })

    if (hasPaid) return 'Paid'

    const todayString = toLocalDate(today)

    if (
      period.valid &&
      todayString > period.dueDate
    ) {
      return 'Overdue'
    }

    return 'Unpaid'
  }

  /**
   * Initialize and synchronize group members.
   */
  function getOrCreateGroupData(group: Group) {
    const memberIds = [
      ...new Set(
        [group.ownerId, ...group.memberIds].filter(
          (id): id is number => typeof id === 'number'
        )
      )
    ]

    if (!contributionData.value[group.id]) {
      contributionData.value[group.id] = {
        title: 'Project materials fund',
        members: memberIds.map(id => ({
          id,
          name: getMemberName(id),
          status: 'Unpaid',
          reminderSent: false
        }))
      }
    }

    const data = contributionData.value[group.id]!

    const existingIds = new Set(
      data.members.map(member => member.id)
    )

    for (const id of memberIds) {
      if (!existingIds.has(id)) {
        data.members.push({
          id,
          name: getMemberName(id),
          status: 'Unpaid',
          reminderSent: false
        })
      }
    }

    // Remove members who are no longer approved members.
    data.members = data.members.filter(member =>
      memberIds.includes(member.id)
    )

    // Recalculate every member from the transaction ledger.
    data.members.forEach(member => {
      member.status = getMemberPaymentStatus(
        group,
        member.id
      )
    })

    return data
  }

  return {
    contributionData,
    getOrCreateGroupData,
    getCurrentContributionPeriod,
    getMemberPaymentStatus
  }
}