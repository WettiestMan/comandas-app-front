import { Badge } from '@/design-system'
import { ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import { useElapsedTime } from '@/modules/tables/hooks/useElapsedTime'
import type { Table, TableSession } from '@/modules/tables/types'
import { formatTime } from '@/utils/formatTime'
import type { ReactNode } from 'react'

interface TableServiceHeaderProps {
  table: Table
  session: TableSession | null
  actions?: ReactNode
}

export function TableServiceHeader({ table, session, actions }: TableServiceHeaderProps) {
  const navigate = useNavigate()
  const elapsed = useElapsedTime(session?.openedAt ?? table.occupiedSince)

  return (
    <header className="tables-service__header">
      <div>
        <button type="button" className="tables-link-back" onClick={() => void navigate(ROUTES.tables)}>
          <ArrowLeft size={16} aria-hidden /> Salón
        </button>
        <div className="tables-service__identity">
          <h1 className="tables-service__title">{table.code}</h1>
          <Badge variant={table.status === 'PAYMENT_PENDING' ? 'info' : 'warning'}>
            {session ? 'Abierta' : table.status === 'AVAILABLE' ? 'Libre' : 'Fuera de servicio'}
          </Badge>
        </div>
        {session ? (
          <div className="tables-service__meta">
            <span>{session.dinerCount} comensales</span>
            <span>Mesero: {session.waiterName}</span>
            <span>Apertura: {formatTime(session.openedAt)}</span>
            <span>Tiempo: {elapsed}</span>
          </div>
        ) : null}
      </div>
      {actions ? <div className="tables-service__actions">{actions}</div> : null}
    </header>
  )
}
