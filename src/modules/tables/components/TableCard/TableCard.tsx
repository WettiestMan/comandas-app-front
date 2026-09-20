import { Badge } from '@/design-system'
import { TABLE_STATUS_BADGE, TABLE_STATUS_LABELS } from '@/modules/tables/constants/labels'
import { useElapsedTime } from '@/modules/tables/hooks/useElapsedTime'
import type { Table } from '@/modules/tables/types'

interface TableCardProps {
  table: Table
  selected?: boolean
  onSelect: (table: Table) => void
}

export function TableCard({ table, selected, onSelect }: TableCardProps) {
  const elapsed = useElapsedTime(table.occupiedSince)

  return (
    <button
      type="button"
      className={`tables-card tables-card--${table.status}${selected ? ' tables-card--selected' : ''}`}
      onClick={() => onSelect(table)}
    >
      <strong className="tables-card__code">{table.code}</strong>
      <span className="tables-card__meta">Capacidad: {table.capacity}</span>
      {table.status === 'OCCUPIED' || table.status === 'PAYMENT_PENDING' ? (
        <span className="tables-card__meta">
          {table.dinerCount ?? 0} comensal{table.dinerCount === 1 ? '' : 'es'} · {elapsed}
        </span>
      ) : null}
      <div className="tables-card__footer">
        <Badge variant={TABLE_STATUS_BADGE[table.status]}>{TABLE_STATUS_LABELS[table.status]}</Badge>
        {table.readyToServeQty > 0 ? (
          <span className="tables-card__ready">{table.readyToServeQty} listos para entregar</span>
        ) : table.pendingPrepQty > 0 || table.preparingQty > 0 ? (
          <span className="tables-card__prep">Preparación pendiente</span>
        ) : null}
      </div>
    </button>
  )
}
