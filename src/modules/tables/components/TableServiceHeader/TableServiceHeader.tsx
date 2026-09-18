import { Badge, Button, Can } from '@/design-system'
import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PERMISSIONS } from '@/constants/permissions'
import { ROUTES } from '@/constants/routes'
import { SERVICE_MODE_LABELS } from '@/modules/kitchen/constants/kitchen.constants'
import type { ServiceMode } from '@/modules/kitchen/types/kitchen.types'
import { useElapsedTime } from '@/modules/tables/hooks/useElapsedTime'
import type { Table, TableSession } from '@/modules/tables/types'
import { formatTime } from '@/utils/formatTime'
import type { ReactNode } from 'react'

interface TableServiceHeaderProps {
  table: Table
  session: TableSession | null
  actions?: ReactNode
  onServiceModeChange?: (mode: ServiceMode) => void
}

export function TableServiceHeader({ table, session, actions, onServiceModeChange }: TableServiceHeaderProps) {
  const navigate = useNavigate()
  const elapsed = useElapsedTime(session?.openedAt ?? table.occupiedSince)
  const [editing, setEditing] = useState(false)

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
            <span>Servicio: {SERVICE_MODE_LABELS[session.serviceMode] ?? 'Servicio coordinado'}</span>
            {onServiceModeChange ? (
              <Can permission={PERMISSIONS.MESAS_SESION}>
                {editing ? (
                  <span className="kitchen-filters">
                    {(Object.keys(SERVICE_MODE_LABELS) as ServiceMode[]).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        className={`kitchen-chip${session.serviceMode === mode ? ' kitchen-chip--active' : ''}`}
                        onClick={() => {
                          onServiceModeChange(mode)
                          setEditing(false)
                        }}
                      >
                        {mode === 'AS_READY' ? 'Al estar listo' : 'Coordinado'}
                      </button>
                    ))}
                  </span>
                ) : (
                  <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>
                    Cambiar
                  </Button>
                )}
              </Can>
            ) : null}
          </div>
        ) : null}
      </div>
      {actions ? <div className="tables-service__actions">{actions}</div> : null}
    </header>
  )
}
