import { memo } from 'react'
import { Badge } from '@/design-system'
import { KITCHEN_STATUS_BADGE, KITCHEN_STATUS_LABELS } from '@/modules/kitchen/constants/kitchen.constants'
import type { KitchenItemStatus } from '@/modules/kitchen/types/kitchen.types'

export const KitchenStatusBadge = memo(function KitchenStatusBadge({ status }: { status: KitchenItemStatus }) {
  return <Badge variant={KITCHEN_STATUS_BADGE[status]}>{KITCHEN_STATUS_LABELS[status]}</Badge>
})
