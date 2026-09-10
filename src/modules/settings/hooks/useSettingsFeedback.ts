import { useCallback, useState } from 'react'
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { getErrorMessage, getValidationErrors } from '@/utils/errorHandler'

export interface FeedbackMessage {
  type: 'success' | 'error'
  text: string
}

export function useSettingsFeedback() {
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null)

  const showSuccess = useCallback((text: string) => {
    setFeedback({ type: 'success', text })
  }, [])

  const showError = useCallback((text: string) => {
    setFeedback({ type: 'error', text })
  }, [])

  const applyFormErrors = useCallback(
    <T extends FieldValues>(error: unknown, setError: UseFormSetError<T>, fallback: string) => {
      const fields = getValidationErrors(error)
      const entries = Object.entries(fields)
      if (entries.length > 0) {
        for (const [name, message] of entries) {
          setError(name as Path<T>, { type: 'server', message })
        }
      }
      showError(getErrorMessage(error) || fallback)
    },
    [showError],
  )

  return { feedback, showSuccess, showError, applyFormErrors, clearFeedback: () => setFeedback(null) }
}
