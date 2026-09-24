import { Badge, Button, Can } from '@/design-system'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PERMISSIONS } from '@/constants/permissions'
import { ROUTES } from '@/constants/routes'
import { SERVICE_MODE_LABELS } from '@/modules/kitchen/constants/kitchen.constants'
import type { ServiceMode } from '@/modules/kitchen/types/kitchen.types'
import type { Table, TableSession } from '@/modules/tables/types'
import type { ReactNode } from 'react'

interface TableServiceHeaderProps {
  table: Table
  session: TableSession | null
  actions?: ReactNode
  onServiceModeChange?: (mode: ServiceMode) => void
}

function tableTitle(code: string): string {
  return /^mesa\b/i.test(code.trim()) ? code : `Mesa ${code}`
}

export function TableServiceHeader({ table, session, actions, onServiceModeChange }: TableServiceHeaderProps) {
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const statusLabel = session
    ? 'Atención abierta'
    : table.status === 'AVAILABLE'
      ? 'Libre'
      : table.status === 'PAYMENT_PENDING'
        ? 'Pendiente de pago'
        : table.status === 'OUT_OF_SERVICE'
          ? 'Fuera de servicio'
          : 'Ocupada'

  return (
    <header className="tables-service__header">
      <div className="tables-service__intro">
        <button type="button" className="tables-link-back" onClick={() => void navigate(ROUTES.tables)}>
          Mesas / Atención
        </button>
        <div className="tables-service__identity">
          <h1 className="tables-service__title">{tableTitle(table.code)}</h1>
        </div>
        {session ? (
          <p className="tables-service__meta">
            <span>
              {session.dinerCount} persona{session.dinerCount === 1 ? '' : 's'}
            </span>
            <span>Mesero: {session.waiterName}</span>
            <span>Servicio: {SERVICE_MODE_LABELS[session.serviceMode] ?? 'Salida coordinada'}</span>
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
          </p>
        ) : null}
      </div>
      <div className="tables-service__aside">
        <Badge variant={session ? 'info' : table.status === 'PAYMENT_PENDING' ? 'info' : 'warning'}>
          {statusLabel}
        </Badge>
        {actions ? <div className="tables-service__actions">{actions}</div> : null}
      </div>
    </header>
  )
}
