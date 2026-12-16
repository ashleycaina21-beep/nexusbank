import { demoUsers } from '../../utils/authStore'

export default defineEventHandler(async (event) => {
  const body = await readBody<{ id?: number }>(event)
  const userId = Number(body?.id)

  if (!Number.isInteger(userId) || userId <= 0) {
    throw createError({ statusCode: 400, statusMessage: 'A valid account ID is required.' })
  }

  const index = demoUsers.findIndex(user => user.id === userId)
  if (index === -1) {
    throw createError({ statusCode: 404, statusMessage: 'Demo account was not found.' })
  }

  demoUsers.splice(index, 1)
  return { success: true, message: 'Demo account removed from in-memory authentication records.' }
})
