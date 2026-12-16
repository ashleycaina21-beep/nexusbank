import {
  demoUsers,
  getNextUserId
} from '../../utils/authStore'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)

  const name = String(body.name || '').trim()
  const email = String(body.email || '').trim().toLowerCase()
  const password = String(body.password || '')

  if (!name || !email || !password) {
    return {
      success: false,
      message: 'Please complete all required fields.'
    }
  }

  const existingUser = demoUsers.some(
    user => user.email.toLowerCase() === email
  )

  if (existingUser) {
    return {
      success: false,
      field: 'email',
      message: 'This email address is already registered.'
    }
  }

  const newUser = {
    id: getNextUserId(),
    name,
    email,
    password,
    role: 'User' as const
  }

  demoUsers.push(newUser)

  return {
    success: true,
    message: 'Demo account created successfully.',
    user: {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      address: newUser.address ?? '',
      mobileNumber: newUser.mobileNumber ?? '',
      birthDate: newUser.birthDate ?? ''
    }
  }
})