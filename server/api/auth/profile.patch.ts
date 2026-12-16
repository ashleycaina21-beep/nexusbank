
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

  const address = typeof body.address === 'string'
    ? body.address.trim()
    : user.address ?? ''
  const mobileNumber = typeof body.mobileNumber === 'string'
    ? body.mobileNumber.trim()
    : user.mobileNumber ?? ''
  const birthDate = typeof body.birthDate === 'string'
    ? body.birthDate.trim()
    : user.birthDate ?? ''
  const parsedBirthDate = new Date(`${birthDate}T00:00:00.000Z`)
  const isValidBirthDate =
    !birthDate ||
    (
      /^\d{4}-\d{2}-\d{2}$/.test(birthDate) &&
      !Number.isNaN(parsedBirthDate.getTime()) &&
      parsedBirthDate.toISOString().slice(0, 10) === birthDate
    )

  if (!isValidBirthDate) {
    return {
      success: false,
      message: 'Please provide a valid birthdate.'
    }
  }

  user.name = name
  user.email = email
  user.address = address
  user.mobileNumber = mobileNumber
  user.birthDate = birthDate

  return {
    success: true,
    message: 'Profile updated successfully.',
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