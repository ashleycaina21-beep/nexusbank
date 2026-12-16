export default defineEventHandler(() => {
  return {
    success: true,
    message: 'NexusBank API is running!',
    mode: 'mock',
    timestamp: new Date().toISOString()
  }
})