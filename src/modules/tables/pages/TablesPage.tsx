import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { EmptyState, PageHeader, Spinner } from '@/design-system'
import { tableServicePath } from '@/constants/routes'
import { TableDetailDrawer } from '@/modules/tables/components/TableDetailDrawer/TableDetailDrawer'
import { TableFilterBar } from '@/modules/tables/components/TableFilterBar/TableFilterBar'
import { TableGrid } from '@/modules/tables/components/TableGrid/TableGrid'
import { OpenTableModal } from '@/modules/tables/components/OpenTableModal/OpenTableModal'
import { useOpenTableMutation, useTablesQuery, useWaitersQuery } from '@/modules/tables/hooks/useTableQueries'
import { useTablesUiStore } from '@/modules/tables/store/tables.ui.store'
import type { Table } from '@/modules/tables/types'
import { useAuth } from '@/hooks/useAuth'
import { getErrorMessage } from '@/utils/errorHandler'
import { Armchair } from 'lucide-react'
import '@/styles/tables.css'

export function TablesPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const statusFilter = useTablesUiStore((state) => state.statusFilter)
  const selectedTableId = useTablesUiStore((state) => state.selectedTableId)
  const mineOnly = useTablesUiStore((state) => state.mineOnly)
  const setStatusFilter = useTablesUiStore((state) => state.setStatusFilter)
  const setSelectedTableId = useTablesUiStore((state) => state.setSelectedTableId)
  const setMineOnly = useTablesUiStore((state) => state.setMineOnly)
  const [opening, setOpening] = useState<Table | null>(null)
  const [error, setError] = useState<string | null>(null)

  const tablesQuery = useTablesQuery()
  const waitersQuery = useWaitersQuery()
  const openMutation = useOpenTableMutation(opening?.id ?? '')

  const tables = useMemo(() => tablesQuery.data ?? [], [tablesQuery.data])
  const selected = tables.find((table) => table.id === selectedTableId) ?? null
  const scoped = useMemo(
    () => (mineOnly && user ? tables.filter((table) => table.waiterId === String(user.id)) : tables),
    [mineOnly, tables, user],
  )
  const visible = useMemo(
    () => (statusFilter === 'ALL' ? scoped : scoped.filter((table) => table.status === statusFilter)),
    [statusFilter, scoped],
  )

  return (
    <section className="page-shell tables-page">
      <PageHeader
        title="Mesas"
        description="Ocupación del salón en tiempo real. Una sola sede, sin zonas operativas."
      />
      {error ? <p className="tables-feedback tables-feedback--error">{error}</p> : null}
      {tablesQuery.isError ? (
        <p className="tables-feedback tables-feedback--error">No se pudo cargar el salón. Inténtalo de nuevo.</p>
      ) : null}

      {tablesQuery.isLoading ? (
        <div className="tables-skeleton" aria-hidden>
          {Array.from({ length: 8 }).map((_, index) => (
            <div className="tables-skeleton__card" key={index} />
          ))}
        </div>
      ) : (
        <>
          <TableFilterBar tables={scoped} value={statusFilter} onChange={setStatusFilter} />
          <label className="tables-filter">
            <input type="checkbox" checked={mineOnly} onChange={(event) => setMineOnly(event.target.checked)} />
            Mis mesas
          </label>
          <div className="tables-floor">
            {visible.length === 0 ? (
              <EmptyState
                icon={Armchair}
                title="No hay mesas en este filtro"
                description="Cambia el filtro superior o abre una mesa libre."
              />
            ) : (
              <TableGrid
                tables={visible}
                selectedTableId={selectedTableId}
                onSelect={(table) => {
                  setSelectedTableId(table.id)
                  setError(null)
                }}
              />
            )}
            <TableDetailDrawer table={selected} onOpen={setOpening} />
          </div>
        </>
      )}

      {tablesQuery.isLoading ? <Spinner size="md" label="Cargando mesas" /> : null}

      <OpenTableModal
        table={opening}
        open={Boolean(opening)}
        loading={openMutation.isPending}
        waiters={waitersQuery.data ?? []}
        currentWaiter={user ? { id: String(user.id), name: user.name } : undefined}
        onClose={() => setOpening(null)}
        onSubmit={async (values) => {
          if (!opening) {
            return
          }
          try {
            await openMutation.mutateAsync({
              tableId: opening.id,
              dinerCount: Number(values.dinerCount),
              waiterId: values.waiterId,
            waiterName: values.waiterName,
            notes: values.notes,
            serviceMode: values.serviceMode,
          })
            const id = opening.id
            setOpening(null)
            void navigate(tableServicePath(id))
          } catch (err) {
            setError(getErrorMessage(err))
            throw err
          }
        }}
      />
    </section>
  )
}
