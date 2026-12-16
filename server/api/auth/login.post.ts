import { demoUsers } from '../../utils/authStore'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)

  const email = String(body.email || '').trim().toLowerCase()
  const password = String(body.password || '')

  const user = demoUsers.find(
    account =>
      account.email.toLowerCase() === email &&
      account.password === password
  )

  if (!user) {
    return {
      success: false,
      message: 'Incorrect email address or password.'
    }
  }

  return {
    success: true,
    message: 'Login successful.',
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      address: user.address,
      mobileNumber: user.mobileNumber,
      birthDate: user.birthDate
    }
  }
})