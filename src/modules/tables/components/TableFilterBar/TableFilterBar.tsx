import { TABLE_FILTER_LABELS } from '@/modules/tables/constants/labels'
import { TABLE_STATUS_FILTERS, type Table, type TableStatusFilter } from '@/modules/tables/types'

interface TableFilterBarProps {
  tables: Table[]
  value: TableStatusFilter
  onChange: (value: TableStatusFilter) => void
}

export function TableFilterBar({ tables, value, onChange }: TableFilterBarProps) {
  return (
    <div className="tables-filters" role="tablist" aria-label="Filtrar mesas">
      {TABLE_STATUS_FILTERS.map((filter) => {
        const count =
          filter === 'ALL' ? tables.length : tables.filter((table) => table.status === filter).length
        return (
          <button
            key={filter}
            type="button"
            className={`tables-filter${value === filter ? ' tables-filter--active' : ''}`}
            onClick={() => onChange(filter)}
          >
            {TABLE_FILTER_LABELS[filter]}
            <span className="tables-filter__count">{count}</span>
          </button>
        )
      })}
    </div>
  )
}
