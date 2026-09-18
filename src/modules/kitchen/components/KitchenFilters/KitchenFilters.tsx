import type { KitchenAreaRef, KitchenBoardColumn, ServiceCourse } from '@/modules/kitchen/types/kitchen.types'
import { COURSE_LABELS } from '@/modules/kitchen/constants/kitchen.constants'

interface KitchenFiltersProps {
  areas: KitchenAreaRef[]
  areaId: string | 'all'
  onAreaChange: (areaId: string | 'all') => void
  tab?: KitchenBoardColumn
  onTabChange?: (tab: KitchenBoardColumn) => void
  course?: ServiceCourse | 'all'
  onCourseChange?: (course: ServiceCourse | 'all') => void
}

export function KitchenFilters({
  areas,
  areaId,
  onAreaChange,
  tab,
  onTabChange,
  course,
  onCourseChange,
}: KitchenFiltersProps) {
  return (
    <>
      {areas.length > 0 ? (
      <div className="kitchen-filters" role="tablist" aria-label="Área de cocina">
        <button type="button" className={`kitchen-chip${areaId === 'all' ? ' kitchen-chip--active' : ''}`} onClick={() => onAreaChange('all')}>
          Todas
        </button>
        {areas.map((area) => (
          <button
            key={area.id}
            type="button"
            className={`kitchen-chip${areaId === area.id || areaId === area.slug ? ' kitchen-chip--active' : ''}`}
            onClick={() => onAreaChange(area.id)}
          >
            {area.name}
          </button>
        ))}
      </div>
      ) : null}
      {onTabChange && tab ? (
        <div className="kitchen-tabs kitchen-filters" role="tablist" aria-label="Estado">
          {(
            [
              ['PENDING', 'Pendientes'],
              ['IN_PREPARATION', 'Preparando'],
              ['READY', 'Listos'],
            ] as const
          ).map(([key, label]) => (
            <button key={key} type="button" className={`kitchen-chip${tab === key ? ' kitchen-chip--active' : ''}`} onClick={() => onTabChange(key)}>
              {label}
            </button>
          ))}
        </div>
      ) : null}
      {onCourseChange && course ? (
        <div className="kitchen-filters" role="tablist" aria-label="Course">
          <button type="button" className={`kitchen-chip${course === 'all' ? ' kitchen-chip--active' : ''}`} onClick={() => onCourseChange('all')}>
            Todos
          </button>
          {(Object.keys(COURSE_LABELS) as ServiceCourse[]).map((key) => (
            <button key={key} type="button" className={`kitchen-chip${course === key ? ' kitchen-chip--active' : ''}`} onClick={() => onCourseChange(key)}>
              {COURSE_LABELS[key]}
            </button>
          ))}
        </div>
      ) : null}
    </>
  )
}
