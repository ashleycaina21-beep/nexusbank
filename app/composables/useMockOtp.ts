export const useMockOtp = () => {
  const otpCode = useState<string>('nexusbank-mock-otp-code', () => '')
  const otpExpiresAt = useState<number>('nexusbank-mock-otp-expires-at', () => 0)

  function generate(length = 6) {
    otpCode.value = Array.from({ length }, () =>
      Math.floor(Math.random() * 10)
    ).join('')
    otpExpiresAt.value = Date.now() + 5 * 60 * 1000
    return otpCode.value
  }

  function verify(entered: string) {
    if (!otpCode.value) {
      return { success: false, message: 'Generate an OTP before continuing.' }
    }

    if (Date.now() >= otpExpiresAt.value) {
      return { success: false, message: 'The OTP has expired. Request a new one.' }
    }

    if (entered.trim() !== otpCode.value) {
      return { success: false, message: 'Invalid OTP. Please try again.' }
    }

    return { success: true, message: 'OTP verified successfully.' }
  }

  function clear() {
    otpCode.value = ''
    otpExpiresAt.value = 0
  }

  function remainingSeconds() {
    return Math.max(0, Math.ceil((otpExpiresAt.value - Date.now()) / 1000))
  }

  return { otpCode, otpExpiresAt, generate, verify, clear, remainingSeconds }
}
