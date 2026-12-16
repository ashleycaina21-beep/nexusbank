import { useAdminAuditLogs } from './useAdminAuditLogs'

export type IssueStatus = 'Open' | 'In Review' | 'Resolved'
export type IssuePriority = 'High' | 'Medium' | 'Low'

export interface AdminIssue {
  id: string
  category: string
  title: string
  reportedBy: string
  date: string
  status: IssueStatus
  priority: IssuePriority
  description: string
  relatedRecord: string
  notes: string[]
}

export function useAdminIssues() {
  const issues = useState<AdminIssue[]>('nexusbank-admin-issues', () => [
    {
      id: '#ISS-1042',
      category: 'Account',
      title: 'Account access problem',
      reportedBy: 'Maria Cruz',
      date: 'May 22, 2025',
      status: 'Open',
      priority: 'High',
      description:
        'Maria Cruz cannot access her account after multiple unsuccessful login attempts.',
      relatedRecord: 'User account #USR-381',
      notes: []
    },
    {
      id: '#ISS-1041',
      category: 'Contribution',
      title: 'Incorrect contribution record',
      reportedBy: 'John Doe',
      date: 'May 21, 2025',
      status: 'In Review',
      priority: 'Medium',
      description:
        'The reported contribution amount does not match the amount displayed in the group records.',
      relatedRecord: 'Transaction #TRX-1041',
      notes: []
    },
    {
      id: '#ISS-1039',
      category: 'Group',
      title: 'Group issue',
      reportedBy: 'Carlo Reyes',
      date: 'May 19, 2025',
      status: 'Resolved',
      priority: 'Low',
      description:
        'A member reported an issue regarding the information displayed in their registered group.',
      relatedRecord: 'Group #GRP-1039',
      notes: []
    }
  ])

  // Connect Issue Management to the shared Audit Logs.
  const { addAuditLog } = useAdminAuditLogs()

  const totalIssues = computed(() => issues.value.length)

  const openIssues = computed(
    () => issues.value.filter(issue => issue.status === 'Open').length
  )

  const issuesInReview = computed(
    () => issues.value.filter(issue => issue.status === 'In Review').length
  )

  const resolvedIssues = computed(
    () => issues.value.filter(issue => issue.status === 'Resolved').length
  )

  function findIssue(issueId: string) {
    return issues.value.find(issue => issue.id === issueId) ?? null
  }

  function addAdminNote(issueId: string, note: string) {
    const issue = findIssue(issueId)
    const cleanNote = note.trim()

    if (!issue || !cleanNote) {
      return false
    }

    issue.notes.push(cleanNote)

    addAuditLog({
      action: 'Added administrator note',
      actionType: 'Issue Activity',
      module: 'Issue Management',
      relatedUser: issue.reportedBy,
      relatedRecord: issue.id,
      description: `Administrator added a note to "${issue.title}" (${issue.id}). Note: ${cleanNote}`
    })

    return true
  }

  function updateIssueStatus(issueId: string, status: IssueStatus) {
    const issue = findIssue(issueId)

    if (!issue) {
      return false
    }

    // Resolved issues cannot be reopened in this demo.
    if (issue.status === 'Resolved' && status !== 'Resolved') {
      return false
    }

    if (issue.status === status) {
      return false
    }

    const previousStatus = issue.status

    issue.status = status

    addAuditLog({
      action: 'Updated issue status',
      actionType: 'Issue Activity',
      module: 'Issue Management',
      relatedUser: issue.reportedBy,
      relatedRecord: issue.id,
      description: `Administrator changed the status of "${issue.title}" from ${previousStatus} to ${status}.`
    })

    return true
  }

  return {
    issues,
    totalIssues,
    openIssues,
    issuesInReview,
    resolvedIssues,
    findIssue,
    addAdminNote,
    updateIssueStatus
  }
}