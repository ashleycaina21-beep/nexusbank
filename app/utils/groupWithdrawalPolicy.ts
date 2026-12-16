export interface GroupWithdrawalPolicyInput {
  ownerId: number | null
  memberIds: readonly number[]
  adminIds?: readonly number[]
  requesterId: number
}

export interface GroupWithdrawalPolicy {
  adminCount: number
  requesterIsAdmin: boolean
  eligibleMemberCount: number
  memberApprovalPercent: 60 | 80
  requiredAdminApprovals: number
  requiredMemberApprovals: number
}

export interface GroupWithdrawalQuorumInput {
  memberApprovals: number
  adminApprovals: number
  requiredMemberApprovals: number
  requiredAdminApprovals: number
}

export function getGroupWithdrawalPolicy(
  input: GroupWithdrawalPolicyInput
): GroupWithdrawalPolicy | null {
  const memberIds = new Set(input.memberIds)
  if (input.ownerId !== null) memberIds.add(input.ownerId)
  if (!memberIds.has(input.requesterId)) return null

  const adminIds = new Set<number>()
  if (input.ownerId !== null && memberIds.has(input.ownerId)) {
    adminIds.add(input.ownerId)
  }

  for (const adminId of input.adminIds ?? []) {
    if (memberIds.has(adminId)) adminIds.add(adminId)
  }

  const adminCount = adminIds.size
  if (adminCount === 0) return null

  const requesterIsAdmin = adminIds.has(input.requesterId)
  let requiredAdminApprovals: number
  let memberApprovalPercent: 60 | 80

  if (adminCount === 1) {
    requiredAdminApprovals = requesterIsAdmin ? 0 : 1
    memberApprovalPercent = requesterIsAdmin ? 80 : 60
  } else if (adminCount === 2) {
    requiredAdminApprovals = requesterIsAdmin ? 1 : 2
    memberApprovalPercent = requesterIsAdmin ? 80 : 60
  } else if (adminCount === 3) {
    requiredAdminApprovals = 2
    memberApprovalPercent = 60
  } else {
    requiredAdminApprovals = 3
    memberApprovalPercent = 60
  }

  const eligibleMemberCount = memberIds.size - 1

  return {
    adminCount,
    requesterIsAdmin,
    eligibleMemberCount,
    memberApprovalPercent,
    requiredAdminApprovals,
    requiredMemberApprovals: Math.ceil(
      eligibleMemberCount * memberApprovalPercent / 100
    )
  }
}

export function hasGroupWithdrawalQuorum(
  input: GroupWithdrawalQuorumInput
) {
  return (
    input.memberApprovals >= input.requiredMemberApprovals &&
    input.adminApprovals >= input.requiredAdminApprovals
  )
}
