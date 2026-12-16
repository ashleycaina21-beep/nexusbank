import test from 'node:test'
import assert from 'node:assert/strict'
import { demoUsers } from '../server/utils/authStore.ts'

test('mock auth API seeds three additional system administrator accounts', () => {
  const admins = demoUsers.filter(user =>
    user.role === 'System Administrator' &&
    user.id >= 100 &&
    user.id <= 102
  )

  assert.deepEqual(
    admins.map(user => user.email),
    [
      'admin2@nexusbank.demo',
      'admin3@nexusbank.demo',
      'admin4@nexusbank.demo'
    ]
  )
  assert.ok(admins.every(user => user.password === 'Admin123!'))
})
