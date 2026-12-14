export type ToastType = 'success' | 'error' | 'warning' | 'info'

export interface ToastItem {
  id: number
  type: ToastType
  title: string
  message: string
  demo: true
}

export const useToast = () => {
  const toasts = useState<ToastItem[]>('nexusbank-toasts', () => [])

  function dismiss(id: number) {
    toasts.value = toasts.value.filter(toast => toast.id !== id)
  }

  function notify(type: ToastType, title: string, message = '', duration = 4200) {
    const id = Date.now() + Math.floor(Math.random() * 1000)
    toasts.value = [...toasts.value.slice(-4), { id, type, title, message, demo: true }]

    if (typeof window !== 'undefined') {
      window.setTimeout(() => dismiss(id), duration)
    }
  }

  return {
    toasts,
    dismiss,
    success: (title: string, message = '', duration?: number) =>
      notify('success', title, message, duration),
    error: (title: string, message = '', duration?: number) =>
      notify('error', title, message, duration),
    warning: (title: string, message = '', duration?: number) =>
      notify('warning', title, message, duration),
    info: (title: string, message = '', duration?: number) =>
      notify('info', title, message, duration)
  }
}
