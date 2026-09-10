import type { FeedbackMessage } from '@/modules/settings/hooks/useSettingsFeedback'

interface SettingsFeedbackProps {
  feedback: FeedbackMessage | null
}

export function SettingsFeedback({ feedback }: SettingsFeedbackProps) {
  if (!feedback) {
    return null
  }

  return (
    <p className={`settings-banner settings-banner--${feedback.type}`} role="status">
      {feedback.text}
    </p>
  )
}
