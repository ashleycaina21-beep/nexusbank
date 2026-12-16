import test from 'node:test'
import assert from 'node:assert/strict'
import {
  getGroupWithdrawalPolicy,
  hasGroupWithdrawalQuorum
} from '../app/utils/groupWithdrawalPolicy.ts'

const createGroup = (adminIds = []) => ({
  ownerId: 1,
  memberIds: [2, 3, 4, 5, 6, 7, 8],
  adminIds
})

test('one admin: regular member requests need one admin and 60% of eligible members', () => {
  const policy = getGroupWithdrawalPolicy({
    ...createGroup(),
    requesterId: 2
  })

  assert.deepEqual(policy, {
    adminCount: 1,
    requesterIsAdmin: false,
    eligibleMemberCount: 7,
    memberApprovalPercent: 60,
    requiredAdminApprovals: 1,
    requiredMemberApprovals: 5
  })
})

test('the sole admin requester cannot self-approve and needs 80% of eligible members', () => {
  const policy = getGroupWithdrawalPolicy({
    ...createGroup(),
    requesterId: 1
  })

  assert.equal(policy?.requiredAdminApprovals, 0)
  assert.equal(policy?.memberApprovalPercent, 80)
  assert.equal(policy?.requiredMemberApprovals, 6)
  assert.equal(policy?.eligibleMemberCount, 7)
})

test('two admins: regular requesters need both admins and 60% of eligible members', () => {
  const policy = getGroupWithdrawalPolicy({
    ...createGroup([2]),
    requesterId: 3
  })

  assert.equal(policy?.requiredAdminApprovals, 2)
  assert.equal(policy?.memberApprovalPercent, 60)
})

test('two admins: admin requesters need one peer admin and 80% of eligible members', () => {
  const policy = getGroupWithdrawalPolicy({
    ...createGroup([2]),
    requesterId: 1
  })

  assert.equal(policy?.requiredAdminApprovals, 1)
  assert.equal(policy?.memberApprovalPercent, 80)
})

test('three admins require two admin approvals; four or more require three', () => {
  const threeAdminPolicy = getGroupWithdrawalPolicy({
    ...createGroup([2, 3]),
    requesterId: 4
  })
  const fourAdminPolicy = getGroupWithdrawalPolicy({
    ...createGroup([2, 3, 4]),
    requesterId: 5
  })

  assert.equal(threeAdminPolicy?.requiredAdminApprovals, 2)
  assert.equal(threeAdminPolicy?.memberApprovalPercent, 60)
  assert.equal(fourAdminPolicy?.requiredAdminApprovals, 3)
  assert.equal(fourAdminPolicy?.memberApprovalPercent, 60)
})

test('member quorum rounds up after excluding the requester', () => {
  const policy = getGroupWithdrawalPolicy({
    ownerId: 1,
    memberIds: [2, 3, 4, 5],
    requesterId: 2
  })

  assert.equal(policy?.eligibleMemberCount, 4)
  assert.equal(policy?.requiredMemberApprovals, 3)
})

test('withdrawal policy is unavailable to nonmembers or groups without an admin', () => {
  assert.equal(
    getGroupWithdrawalPolicy({
      ...createGroup(),
      requesterId: 99
    }),
    null
  )

  assert.equal(
    getGroupWithdrawalPolicy({
      ownerId: null,
      memberIds: [2, 3],
      requesterId: 2
    }),
    null
  )
})

test('both member and admin approval quorums are required', () => {
  const memberQuorum = {
    memberApprovals: 5,
    adminApprovals: 0,
    requiredMemberApprovals: 5,
    requiredAdminApprovals: 1
  }
  const adminQuorum = {
    memberApprovals: 4,
    adminApprovals: 1,
    requiredMemberApprovals: 5,
    requiredAdminApprovals: 1
  }

  assert.equal(hasGroupWithdrawalQuorum(memberQuorum), false)
  assert.equal(hasGroupWithdrawalQuorum(adminQuorum), false)
  assert.equal(hasGroupWithdrawalQuorum({
    ...memberQuorum,
    adminApprovals: 1
  }), true)
})
