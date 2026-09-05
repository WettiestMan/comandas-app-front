import type { ComponentType, SVGProps } from 'react'

export type StatusVariant = 'default' | 'success' | 'warning' | 'danger' | 'info'

export type Nullable<T> = T | null

export type Optional<T> = T | undefined

/** Compatible with lucide-react icon components without depending on their internal types. */
export type IconComponent = ComponentType<SVGProps<SVGSVGElement> & { size?: string | number }>

