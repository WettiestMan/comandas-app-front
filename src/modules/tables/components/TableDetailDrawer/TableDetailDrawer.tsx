import { Badge, Button, EmptyState } from '@/design-system'
import { PERMISSIONS } from '@/constants/permissions'
import { tablePaymentPath, tableServicePath } from '@/constants/routes'
import { Can } from '@/design-system'
import { TABLE_STATUS_BADGE, TABLE_STATUS_LABELS } from '@/modules/tables/constants/labels'
import { useElapsedTime } from '@/modules/tables/hooks/useElapsedTime'
import type { Table } from '@/modules/tables/types'
import { formatCurrency } from '@/utils/formatCurrency'
import { formatTime } from '@/utils/formatTime'
import { Armchair } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

interface TableDetailDrawerProps {
  table: Table | null
  onOpen: (table: Table) => void
}

export function TableDetailDrawer({ table, onOpen }: TableDetailDrawerProps) {
  const navigate = useNavigate()
  const elapsed = useElapsedTime(table?.occupiedSince)

  if (!table) {
    return (
      <aside className="tables-drawer">
        <EmptyState
          icon={Armchair}
          title="Selecciona una mesa"
          description="Toca una tarjeta para ver su estado y continuar la atención."
        />
      </aside>
    )
  }

  return (
    <aside className="tables-drawer">
      <p className="tables-drawer__kicker">Detalle de mesa</p>
      <h2 className="tables-drawer__title">{table.code}</h2>
      <Badge variant={TABLE_STATUS_BADGE[table.status]}>{TABLE_STATUS_LABELS[table.status]}</Badge>
      <div className="tables-drawer__list">
        <div className="tables-drawer__row">
          <span>Capacidad</span>
          <span>{table.capacity} personas</span>
        </div>
        {table.dinerCount ? (
          <div className="tables-drawer__row">
            <span>Comensales</span>
            <span>{table.dinerCount}</span>
          </div>
        ) : null}
        {table.waiterName ? (
          <div className="tables-drawer__row">
            <span>Mesero</span>
            <span>{table.waiterName}</span>
          </div>
        ) : null}
        {table.occupiedSince ? (
          <div className="tables-drawer__row">
            <span>Apertura</span>
            <span>
              {formatTime(table.occupiedSince)} · {elapsed}
            </span>
          </div>
        ) : null}
        {table.pendingBalance > 0 ? (
          <div className="tables-drawer__row">
            <span>Saldo</span>
            <span>{formatCurrency(table.pendingBalance)}</span>
          </div>
        ) : null}
      </div>
      <div className="tables-drawer__actions">
        {table.status === 'AVAILABLE' ? (
          <Can permission={PERMISSIONS.MESAS_SESION}>
            <Button size="lg" onClick={() => onOpen(table)}>
              Abrir mesa
            </Button>
          </Can>
        ) : null}
        {table.status === 'OCCUPIED' ? (
          <Button size="lg" onClick={() => void navigate(tableServicePath(table.id))}>
            Ver mesa
          </Button>
        ) : null}
        {table.status === 'PAYMENT_PENDING' ? (
          <Can
            permission={PERMISSIONS.VENTAS_COBRAR}
            fallback={
              <Button size="lg" onClick={() => void navigate(tableServicePath(table.id))}>
                Ver mesa
              </Button>
            }
          >
            <Button size="lg" onClick={() => void navigate(tablePaymentPath(table.id))}>
              Ir a cobrar
            </Button>
          </Can>
        ) : null}
      </div>
    </aside>
  )
}
