import { CookingPot } from 'lucide-react'
import type { KitchenAreaRef, KitchenBoardColumn } from '@/modules/kitchen/types/kitchen.types'

interface KitchenFiltersProps {
  areas: KitchenAreaRef[]
  areaId: string | 'all'
  onAreaChange: (areaId: string | 'all') => void
  tab: KitchenBoardColumn
  onTabChange: (tab: KitchenBoardColumn) => void
  pendingCount: number
  preparingCount: number
  readyCount: number
}

export function KitchenFilters({
  areas,
  areaId,
  onAreaChange,
  tab,
  onTabChange,
  pendingCount,
  preparingCount,
  readyCount,
}: KitchenFiltersProps) {
  return (
    <div className="kitchen-toolbar">
      <div className="kitchen-stations-filter" role="tablist" aria-label="Estación de cocina">
        <button
          type="button"
          className={`kitchen-station-pill${areaId === 'all' ? ' kitchen-station-pill--active' : ''}`}
          onClick={() => onAreaChange('all')}
        >
          <CookingPot size={15} aria-hidden />
          Todas las estaciones
        </button>
        {areas.map((area) => (
          <button
            key={area.id}
            type="button"
            className={`kitchen-station-pill kitchen-station-pill--${area.color}${areaId === area.id || areaId === area.slug ? ' kitchen-station-pill--active' : ''}`}
            onClick={() => onAreaChange(area.id)}
          >
            <span className={`kitchen-dot kitchen-dot--${area.color}`} aria-hidden />
            {area.name}
          </button>
        ))}
      </div>
      <div className="kitchen-status-row">
        <div className="kitchen-view-toggle" role="tablist" aria-label="Estado de preparación">
          <button type="button" className={`kitchen-view-btn${tab === 'PENDING' ? ' kitchen-view-btn--active' : ''}`} onClick={() => onTabChange('PENDING')}>
            Pendientes ({pendingCount})
          </button>
          <button type="button" className={`kitchen-view-btn${tab === 'IN_PREPARATION' ? ' kitchen-view-btn--active' : ''}`} onClick={() => onTabChange('IN_PREPARATION')}>
            En preparación ({preparingCount})
          </button>
          <button type="button" className={`kitchen-view-btn${tab === 'READY' ? ' kitchen-view-btn--active' : ''}`} onClick={() => onTabChange('READY')}>
            Preparados ({readyCount})
          </button>
        </div>
        <p className="kitchen-unit-hint">Contadores por unidades</p>
      </div>
    </div>
  )
}
