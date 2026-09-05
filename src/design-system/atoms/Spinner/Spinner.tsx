export type SpinnerSize = 'sm' | 'md' | 'lg'

export interface SpinnerProps {
  size?: SpinnerSize
  label?: string
  className?: string
}

const sizeClassName: Record<SpinnerSize, string> = {
  sm: 'ds-spinner--sm',
  md: 'ds-spinner--md',
  lg: 'ds-spinner--lg',
}

export function Spinner({
  size = 'md',
  label = 'Cargando',
  className = '',
}: SpinnerProps) {
  return (
    <span
      className={`ds-spinner ${sizeClassName[size]} ${className}`.trim()}
      role="status"
      aria-live="polite"
      aria-label={label}
    />
  )
}
