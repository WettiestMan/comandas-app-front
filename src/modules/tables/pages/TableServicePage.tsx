import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Button, EmptyState, Spinner } from '@/design-system'
import { PERMISSIONS } from '@/constants/permissions'
import { queryKeys } from '@/constants/queryKeys'
import { ROUTES, tableCatalogPath, tablePaymentPath, tableSplitPath } from '@/constants/routes'
import { Can } from '@/design-system'
import { AccountPanel } from '@/modules/tables/components/AccountPanel/AccountPanel'
import { CloseTableModal } from '@/modules/tables/components/CancelItemModal/CancelItemModal'
import { CancelItemModal } from '@/modules/tables/components/CancelItemModal/CancelItemModal'
import { CommandList } from '@/modules/tables/components/CommandList/CommandList'
import { CreateAccountModal } from '@/modules/tables/components/CreateAccountModal/CreateAccountModal'
import { MoveItemModal } from '@/modules/tables/components/MoveItemModal/MoveItemModal'
import { OpenTableModal } from '@/modules/tables/components/OpenTableModal/OpenTableModal'
import { OrderSummary } from '@/modules/tables/components/OrderSummary/OrderSummary'
import { PreBillModal } from '@/modules/tables/components/PreBill/PreBill'
import { TableServiceHeader } from '@/modules/tables/components/TableServiceHeader/TableServiceHeader'
import { useCloseTableMutation, useOpenTableMutation, useTableServiceQuery, useWaitersQuery } from '@/modules/tables/hooks/useTableQueries'
import { accountsService } from '@/modules/tables/services/accounts.service'
import { ordersService } from '@/modules/tables/services/orders.service'
import { paymentsService } from '@/modules/tables/services/payments.service'
import { kitchenService } from '@/modules/kitchen/services/kitchen.service'
import { tablesService } from '@/modules/tables/services/tables.service'
import { settingsService } from '@/modules/settings/services/settings.service'
import { useTablesUiStore } from '@/modules/tables/store/tables.ui.store'
import type { OrderItem, PreBill } from '@/modules/tables/types'
import { formatDuration } from '@/modules/tables/utils/formatters'
import { useAuth } from '@/hooks/useAuth'
import { formatCurrency } from '@/utils/formatCurrency'
import { formatTime } from '@/utils/formatTime'
import { getErrorMessage } from '@/utils/errorHandler'
import { Armchair } from 'lucide-react'
import '@/styles/tables.css'

export function TableServicePage() {
  const { tableId = '' } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const serviceQuery = useTableServiceQuery(tableId)
  const waitersQuery = useWaitersQuery()
  const selectedAccountId = useTablesUiStore((state) => state.selectedAccountId)
  const setSelectedAccountId = useTablesUiStore((state) => state.setSelectedAccountId)
  const [createOpen, setCreateOpen] = useState(false)
  const [openTable, setOpenTable] = useState(false)
  const [closeOpen, setCloseOpen] = useState(false)
  const [preBill, setPreBill] = useState<PreBill | null>(null)
  const [cancelItem, setCancelItem] = useState<OrderItem | null>(null)
  const [moveItem, setMoveItem] = useState<OrderItem | null>(null)
  const [error, setError] = useState<string | null>(null)

  const snapshot = serviceQuery.data
  const accounts = useMemo(() => snapshot?.accounts ?? [], [snapshot?.accounts])
  const selectedAccount =
    accounts.find((account) => account.id === selectedAccountId) ?? accounts.find((account) => account.isGeneral) ?? accounts[0] ?? null

  useEffect(() => {
    if (selectedAccount && selectedAccount.id !== selectedAccountId) {
      setSelectedAccountId(selectedAccount.id)
    }
  }, [selectedAccount, selectedAccountId, setSelectedAccountId])

  const reasonsQuery = useQuery({
    queryKey: queryKeys.settings.reasons,
    queryFn: () => settingsService.listReasons('cancellation'),
  })

  const invalidate = serviceQuery.refetch
  const openMutation = useOpenTableMutation(tableId)
  const closeMutation = useCloseTableMutation(tableId)

  const createAccountMutation = useMutation({
    mutationFn: accountsService.create,
    onSuccess: async (account) => {
      setSelectedAccountId(account.id)
      setCreateOpen(false)
      await invalidate()
    },
  })

  const removeItemMutation = useMutation({
    mutationFn: ordersService.removeItem,
    onSuccess: () => invalidate(),
  })

  const cancelMutation = useMutation({
    mutationFn: ordersService.cancelItem,
    onSuccess: async () => {
      setCancelItem(null)
      await invalidate()
    },
  })

  const moveMutation = useMutation({
    mutationFn: ({ itemId, toAccountId }: { itemId: string; toAccountId: string }) =>
      accountsService.moveItem(itemId, toAccountId),
    onSuccess: async () => {
      setMoveItem(null)
      await invalidate()
    },
  })

  const serveMutation = useMutation({
    mutationFn: ordersService.markItemServed,
    onSuccess: () => invalidate(),
  })

  const preBillMutation = useMutation({
    mutationFn: paymentsService.generatePreBill,
    onSuccess: async (bill) => {
      setPreBill(bill)
      await invalidate()
    },
  })

  const canClose = useMemo(() => {
    if (!snapshot?.session) {
      return false
    }
    return accounts.every((account) => account.status === 'PAID' || account.status === 'CANCELLED' || account.pendingBalance <= 0)
  }, [accounts, snapshot?.session])

  if (serviceQuery.isLoading) {
    return (
      <section className="tables-service">
        <Spinner size="md" label="Cargando mesa" />
      </section>
    )
  }

  if (!snapshot) {
    return (
      <EmptyState
        icon={Armchair}
        title="Mesa no encontrada"
        action={<Button onClick={() => void navigate(ROUTES.tables)}>Volver al salón</Button>}
      />
    )
  }

  const { table, session } = snapshot

  return (
    <section className="tables-service tables-page tables-page--wide">
      {error ? <p className="tables-feedback tables-feedback--error">{error}</p> : null}
      <TableServiceHeader
        table={table}
        session={session}
        onServiceModeChange={(mode) => {
          if (!session) return
          void Promise.all([
            tablesService.updateServiceMode(session.id, mode),
            kitchenService.updateServiceMode(session.id, mode),
          ])
            .then(() => invalidate())
            .catch((err) => setError(getErrorMessage(err)))
        }}
        actions={
          session ? (
            <>
              <Can permission={PERMISSIONS.CUENTAS_GESTIONAR}>
                <Button variant="secondary" onClick={() => setCreateOpen(true)}>
                  + Nueva cuenta
                </Button>
              </Can>
              <Can permission={PERMISSIONS.COMANDAS_CREAR}>
                <Button onClick={() => void navigate(tableCatalogPath(table.id))}>+ Agregar pedido</Button>
              </Can>
            </>
          ) : (
            <Can permission={PERMISSIONS.MESAS_SESION}>
              <Button onClick={() => setOpenTable(true)}>Abrir mesa</Button>
            </Can>
          )
        }
      />

      {!session ? (
        <EmptyState
          icon={Armchair}
          title={table.status === 'OUT_OF_SERVICE' ? 'Mesa fuera de servicio' : 'Mesa libre'}
          description="Ábrela para registrar comensales y crear la cuenta general."
        />
      ) : (
        <div className="tables-service__layout">
          <AccountPanel
            accounts={accounts}
            selectedAccountId={selectedAccount?.id ?? null}
            onSelect={(account) => setSelectedAccountId(account.id)}
            onCreate={() => setCreateOpen(true)}
          />
          <CommandList
            orders={snapshot.orders}
            accounts={accounts}
            onAddOrder={() => void navigate(tableCatalogPath(table.id))}
            onRemoveItem={(item) => {
              void removeItemMutation.mutateAsync(item.id).catch((err) => setError(getErrorMessage(err)))
            }}
            onCancelItem={setCancelItem}
            onMoveItem={setMoveItem}
            onServeItem={(item) => {
              void serveMutation.mutateAsync(item.id).catch((err) => setError(getErrorMessage(err)))
            }}
          />
          <OrderSummary
            account={selectedAccount}
            taxPercent={snapshot.taxPercent}
            includeTaxInPrices={snapshot.includeTaxInPrices}
            canCloseTable={canClose}
            onPreBill={() => {
              if (selectedAccount) {
                void preBillMutation.mutateAsync(selectedAccount.id).catch((err) => setError(getErrorMessage(err)))
              }
            }}
            onSplit={() => void navigate(tableSplitPath(table.id))}
            onCharge={() => void navigate(tablePaymentPath(table.id))}
            onCloseTable={() => setCloseOpen(true)}
          />
        </div>
      )}

      <CreateAccountModal
        open={createOpen}
        loading={createAccountMutation.isPending}
        onClose={() => setCreateOpen(false)}
        onSubmit={async (values) => {
          if (!session) {
            return
          }
          await createAccountMutation.mutateAsync({
            sessionId: session.id,
            name: values.name,
            dinerCount: Number(values.dinerCount),
          })
        }}
      />

      <OpenTableModal
        table={table}
        open={openTable}
        loading={openMutation.isPending}
        waiters={waitersQuery.data ?? []}
        currentWaiter={user ? { id: String(user.id), name: user.name } : undefined}
        onClose={() => setOpenTable(false)}
        onSubmit={async (values) => {
          await openMutation.mutateAsync({
            tableId: table.id,
            dinerCount: Number(values.dinerCount),
            waiterId: values.waiterId,
            waiterName: values.waiterName,
            notes: values.notes,
            serviceMode: values.serviceMode,
          })
          setOpenTable(false)
          await invalidate()
        }}
      />

      <PreBillModal bill={preBill} onClose={() => setPreBill(null)} />

      <CancelItemModal
        item={cancelItem}
        reasons={reasonsQuery.data ?? []}
        loading={cancelMutation.isPending}
        onClose={() => setCancelItem(null)}
        onConfirm={async (values) => {
          if (!cancelItem) {
            return
          }
          await cancelMutation.mutateAsync({ itemId: cancelItem.id, reasonId: values.reasonId, note: values.note })
        }}
      />

      <MoveItemModal
        item={moveItem}
        accounts={accounts}
        loading={moveMutation.isPending}
        onClose={() => setMoveItem(null)}
        onConfirm={async (toAccountId) => {
          if (!moveItem) {
            return
          }
          await moveMutation.mutateAsync({ itemId: moveItem.id, toAccountId })
        }}
      />

      <CloseTableModal
        open={closeOpen}
        loading={closeMutation.isPending}
        summary={
          session
            ? {
                openedAt: formatTime(session.openedAt),
                closedPreview: formatCurrency(session.consumedTotal),
                duration: formatDuration(session.openedAt, new Date().toISOString()),
                dinerCount: session.dinerCount,
                total: session.consumedTotal,
                commands: session.commandCount,
              }
            : null
        }
        onClose={() => setCloseOpen(false)}
        onConfirm={() => {
          void closeMutation
            .mutateAsync()
            .then(() => navigate(ROUTES.tables))
            .catch((err) => {
              setError(getErrorMessage(err))
              setCloseOpen(false)
            })
        }}
      />
    </section>
  )
}
