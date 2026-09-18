import { CookingPot, Truck } from 'lucide-react'
import type { KitchenAreaRef } from '@/modules/kitchen/types/kitchen.types'

interface KitchenFiltersProps {
  areas: KitchenAreaRef[]
  areaId: string | 'all'
  onAreaChange: (areaId: string | 'all') => void
  view: 'active' | 'dispatched'
  onViewChange: (view: 'active' | 'dispatched') => void
  activeCount: number
  dispatchedCount: number
}

export function KitchenFilters({
  areas,
  areaId,
  onAreaChange,
  view,
  onViewChange,
  activeCount,
  dispatchedCount,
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
          Todas las Estaciones
        </button>
        {areas.map((area) => (
          <button
            key={area.id}
            type="button"
            className={`kitchen-station-pill kitchen-station-pill--${area.color}${areaId === area.id || areaId === area.slug ? ' kitchen-station-pill--active' : ''}`}
            onClick={() => onAreaChange(area.id)}
          >
            <span className={`kitchen-dot kitchen-dot--${area.color}`} />
            {area.name}
          </button>
        ))}
      </div>
      <div className="kitchen-view-toggle" role="tablist" aria-label="Vista de cocina">
        <button
          type="button"
          className={`kitchen-view-btn${view === 'active' ? ' kitchen-view-btn--active' : ''}`}
          onClick={() => onViewChange('active')}
        >
          <CookingPot size={15} aria-hidden />
          En Cocina ({activeCount})
        </button>
        <button
          type="button"
          className={`kitchen-view-btn${view === 'dispatched' ? ' kitchen-view-btn--active' : ''}`}
          onClick={() => onViewChange('dispatched')}
        >
          <Truck size={15} aria-hidden />
          Despachados ({dispatchedCount})
        </button>
      </div>
    </div>
  )
}
