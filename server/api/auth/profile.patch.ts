
import { demoUsers } from '../../utils/authStore'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)

  const userId = Number(body.id)
  const name = String(body.name || '').trim()
  const email = String(body.email || '').trim().toLowerCase()

  if (!userId || !name || !email) {
    return {
      success: false,
      message: 'Please provide your name and email address.'
    }
  }

  const user = demoUsers.find(account => account.id === userId)

  if (!user) {
    return {
      success: false,
      message: 'Account not found.'
    }
  }

  const existingUser = demoUsers.find(
    account => account.email.toLowerCase() === email && account.id !== userId
  )

  if (existingUser) {
    return {
      success: false,
      field: 'email',
      message: 'This email address is already registered.'
    }
  }

  user.name = name
  user.email = email

  return {
    success: true,
    message: 'Profile updated successfully.',
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  }
})