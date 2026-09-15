export function money(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function sumMoney(values: number[]): number {
  return money(values.reduce((total, value) => total + value, 0))
}

export function formatElapsed(fromIso: string | null | undefined, now = Date.now()): string {
  if (!fromIso) {
    return '—'
  }

  const started = new Date(fromIso).getTime()
  if (Number.isNaN(started)) {
    return '—'
  }

  const diffMs = Math.max(0, now - started)
  const totalMinutes = Math.floor(diffMs / 60_000)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60

  if (hours <= 0) {
    return `${minutes} min`
  }

  return `${hours}h ${minutes.toString().padStart(2, '0')}m`
}

export function formatDuration(fromIso: string, toIso: string): string {
  const from = new Date(fromIso).getTime()
  const to = new Date(toIso).getTime()
  if (Number.isNaN(from) || Number.isNaN(to)) {
    return '—'
  }

  const totalMinutes = Math.max(0, Math.round((to - from) / 60_000))
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60

  if (hours <= 0) {
    return `${minutes} min`
  }

  return `${hours}h ${minutes.toString().padStart(2, '0')}m`
}

export function formatTableCode(name: string): string {
  const digits = name.match(/\d+/g)?.join('') ?? ''
  if (digits) {
    return `M-${digits.padStart(2, '0')}`
  }
  return name.toUpperCase()
}
