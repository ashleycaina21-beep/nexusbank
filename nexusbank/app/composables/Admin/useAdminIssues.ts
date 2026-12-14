import { computed } from 'vue'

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
  const issues = useState<AdminIssue[]>('nexusbank-admin-issues', () => [])
  const backendError = 'Issue management is not configured in the backend.'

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

  function addAdminNote(_issueId: string, _note: string) {
    return false
  }

  function updateIssueStatus(_issueId: string, _status: IssueStatus) {
    return false
  }

  return {
    issues,
    totalIssues,
    openIssues,
    issuesInReview,
    resolvedIssues,
    findIssue,
    addAdminNote,
    updateIssueStatus,
    backendError
  }
}
