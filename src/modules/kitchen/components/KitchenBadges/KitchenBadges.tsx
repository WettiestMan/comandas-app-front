import { memo } from 'react'
import { Badge } from '@/design-system'
import { COURSE_LABELS, SERVICE_MODE_LABELS } from '@/modules/kitchen/constants/kitchen.constants'
import type { KitchenAreaRef, ServiceCourse, ServiceMode } from '@/modules/kitchen/types/kitchen.types'

export const CourseBadge = memo(function CourseBadge({ course }: { course: ServiceCourse }) {
  return <Badge>{COURSE_LABELS[course]}</Badge>
})

export const ServiceModeBadge = memo(function ServiceModeBadge({ mode }: { mode: ServiceMode }) {
  return <Badge variant={mode === 'COORDINATED' ? 'info' : 'default'}>{SERVICE_MODE_LABELS[mode]}</Badge>
})

export const KitchenAreaBadge = memo(function KitchenAreaBadge({ area }: { area: KitchenAreaRef }) {
  return <Badge variant="info">{area.name}</Badge>
})
