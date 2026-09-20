import { useEffect, useMemo, useRef, useState } from 'react'
import { useBlocker, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Badge, Button, Modal, Spinner } from '@/design-system'
import { queryKeys } from '@/constants/queryKeys'
import { tableConfirmPath, tableServicePath } from '@/constants/routes'
import { CurrentOrder } from '@/modules/tables/components/CurrentOrder/CurrentOrder'
import { ProductCatalogPanel } from '@/modules/tables/components/ProductCatalog/ProductCatalog'
import { ProductConfiguration } from '@/modules/tables/components/ProductConfiguration/ProductConfiguration'
import { useTableServiceQuery } from '@/modules/tables/hooks/useTableQueries'
import { ordersService } from '@/modules/tables/services/orders.service'
import { isDraftOrder } from '@/modules/tables/utils/orderStatus'
import { draftCatalogConflicts } from '@/modules/tables/utils/draftCatalogChecks'
import { effectiveOrderServiceMode } from '@/modules/tables/utils/orderDelivery'
import { useTablesUiStore } from '@/modules/tables/store/tables.ui.store'
import type { OrderItem, OrderServiceMode, Product } from '@/modules/tables/types'
import { getErrorMessage } from '@/utils/errorHandler'
import { ArrowLeft } from 'lucide-react'
import '@/styles/tables.css'

export function TableCatalogPage() {
  const { tableId = '' } = useParams()
  const navigate = useNavigate()
  const serviceQuery = useTableServiceQuery(tableId)
  const selectedAccountId = useTablesUiStore((state) => state.selectedAccountId)
  const setSelectedAccountId = useTablesUiStore((state) => state.setSelectedAccountId)
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState('all')
  const [configuring, setConfiguring] = useState<Product | null>(null)
  const [editingItem, setEditingItem] = useState<OrderItem | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [modeOverride, setModeOverride] = useState<OrderServiceMode | null>(null)
  const [leaveOpen, setLeaveOpen] = useState(false)
  const skipBlockRef = useRef(false)

  const catalogQuery = useQuery({
    queryKey: queryKeys.tables.catalog,
    queryFn: ordersService.getCatalog,
  })

  const snapshot = serviceQuery.data
  const session = snapshot?.session
  const accounts = snapshot?.accounts ?? []
  const account =
    accounts.find((item) => item.id === selectedAccountId && item.status !== 'PAID' && item.status !== 'CANCELLED') ??
    accounts.find((item) => item.isGeneral && item.status !== 'CANCELLED') ??
    accounts.find((item) => item.status !== 'PAID' && item.status !== 'CANCELLED')
  const draft = snapshot?.orders.find(isDraftOrder)
  const draftItems = useMemo(() => draft?.items.filter((item) => item.status === 'DRAFT') ?? [], [draft])
  const inherited = modeOverride === null && !draft?.serviceMode
  const serviceMode = modeOverride ?? effectiveOrderServiceMode(draft, session)

  useEffect(() => {
    if (draft?.serviceMode && modeOverride && draft.serviceMode === modeOverride) {
      setModeOverride(null)
    }
  }, [draft?.serviceMode, modeOverride])

  const ensureDraft = useMutation({
    mutationFn: () => ordersService.getOrCreateDraft(session?.id as string),
    onSuccess: () => serviceQuery.refetch(),
  })

  const addMutation = useMutation({
    mutationFn: ordersService.addItem,
    onSuccess: () => {
      setConfiguring(null)
      setEditingItem(null)
      void serviceQuery.refetch()
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ itemId, payload }: { itemId: string; payload: Parameters<typeof ordersService.updateItem>[1] }) =>
      ordersService.updateItem(itemId, payload),
    onSuccess: () => {
      setConfiguring(null)
      setEditingItem(null)
      void serviceQuery.refetch()
    },
  })

  const removeMutation = useMutation({
    mutationFn: ordersService.removeItem,
    onSuccess: () => serviceQuery.refetch(),
  })

  const draftMutation = useMutation({
    mutationFn: ({ orderId, serviceMode: mode }: { orderId: string; serviceMode: OrderServiceMode }) =>
      ordersService.updateDraft(orderId, { serviceMode: mode }),
    onSuccess: () => serviceQuery.refetch(),
  })

  const busy =
    ensureDraft.isPending ||
    addMutation.isPending ||
    updateMutation.isPending ||
    removeMutation.isPending ||
    draftMutation.isPending

  const dirty = Boolean(configuring) || modeOverride !== null || draftItems.length > 0
  const blocker = useBlocker(({ currentLocation, nextLocation }) => {
    if (skipBlockRef.current) {
      return false
    }
    if (nextLocation.pathname === currentLocation.pathname) {
      return false
    }
    if (nextLocation.pathname.includes('/confirm')) {
      return false
    }
    return dirty
  })

  useEffect(() => {
    if (blocker.state === 'blocked') {
      setLeaveOpen(true)
    }
  }, [blocker.state])

  useEffect(() => {
    function onBeforeUnload(event: BeforeUnloadEvent) {
      if (!dirty) {
        return
      }
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty])

  async function resolveDraftId(): Promise<string> {
    if (draft) {
      return draft.id
    }
    const created = await ensureDraft.mutateAsync()
    return created.id
  }

  async function persistMode(orderId: string, mode: OrderServiceMode) {
    await draftMutation.mutateAsync({ orderId, serviceMode: mode })
    setModeOverride(mode)
  }

  async function addProduct(product: Product) {
    if (!account || !session || !product.available) {
      return
    }
    setError(null)
    try {
      await resolveDraftId()
      setEditingItem(null)
      setConfiguring(product)
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  function requestLeave() {
    if (!dirty) {
      skipBlockRef.current = true
      void navigate(tableServicePath(tableId))
      return
    }
    setLeaveOpen(true)
  }

  async function saveDraftAndLeave() {
    if (!session) {
      return
    }
    setError(null)
    try {
      const orderId = await resolveDraftId()
      await persistMode(orderId, serviceMode)
      skipBlockRef.current = true
      blocker.proceed?.()
      setLeaveOpen(false)
      void navigate(tableServicePath(tableId))
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  async function discardDraftAndLeave() {
    setError(null)
    try {
      for (const item of draftItems) {
        await ordersService.removeItem(item.id)
      }
      await serviceQuery.refetch()
      skipBlockRef.current = true
      blocker.proceed?.()
      setLeaveOpen(false)
      void navigate(tableServicePath(tableId))
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  function stayEditing() {
    setLeaveOpen(false)
    blocker.reset?.()
  }

  async function reviewAndSend() {
    if (!session || !account || !catalogQuery.data) {
      return
    }
    setError(null)
    if (session.status !== 'OPEN') {
      setError('La mesa ya no está abierta.')
      return
    }
    const conflicts = draftCatalogConflicts(draftItems, catalogQuery.data)
    if (conflicts.length > 0) {
      setError(conflicts.join(' '))
      void catalogQuery.refetch()
      void serviceQuery.refetch()
      return
    }
    try {
      const orderId = await resolveDraftId()
      try {
        await persistMode(orderId, serviceMode)
      } catch {
        setModeOverride(serviceMode)
      }
      skipBlockRef.current = true
      void navigate(tableConfirmPath(tableId), { state: { serviceMode } })
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  if (serviceQuery.isLoading || !snapshot?.table) {
    return <Spinner size="md" label="Cargando catálogo" />
  }

  if (!session || session.status !== 'OPEN' || !account) {
    return (
      <section className="tables-service tables-page tables-page--wide">
        <p className="tables-feedback tables-feedback--error">La mesa no tiene una atención abierta para registrar pedidos.</p>
        <Button variant="secondary" onClick={() => void navigate(tableServicePath(tableId))}>
          Volver a la mesa
        </Button>
      </section>
    )
  }

  const dinerLabel = `${session.dinerCount} persona${session.dinerCount === 1 ? '' : 's'}`

  return (
    <section className="tables-service tables-page tables-page--wide">
      <header className="tables-service__header">
        <div className="tables-service__intro">
          <button type="button" className="tables-link-back" onClick={requestLeave}>
            <ArrowLeft size={16} aria-hidden /> Volver a la mesa
          </button>
          <h1 className="tables-service__title">Agregar pedido</h1>
          <p className="tables-service__meta">
            <span>
              Mesa {snapshot.table.code} · {dinerLabel} · {session.waiterName} · {account.name}
            </span>
          </p>
        </div>
        <div className="tables-service__aside">
          <Badge variant="info">Atención abierta</Badge>
        </div>
      </header>
      {error ? <p className="tables-feedback tables-feedback--error">{error}</p> : null}
      <div className="tables-catalog">
        {configuring && catalogQuery.data ? (
          <ProductConfiguration
            key={`${configuring.id}:${editingItem?.id ?? 'new'}`}
            product={configuring}
            item={editingItem}
            groups={catalogQuery.data.modifierGroups}
            allergens={catalogQuery.data.allergens}
            loading={addMutation.isPending || updateMutation.isPending}
            onClose={() => {
              setConfiguring(null)
              setEditingItem(null)
            }}
            onSubmit={async (payload) => {
              try {
                const orderId = await resolveDraftId()
                if (editingItem) {
                  await updateMutation.mutateAsync({ itemId: editingItem.id, payload })
                  return
                }
                await addMutation.mutateAsync({
                  ...payload,
                  orderId,
                  accountId: account.id,
                  productId: configuring.id,
                })
              } catch (err) {
                setError(getErrorMessage(err))
              }
            }}
          />
        ) : (
          <ProductCatalogPanel
            catalog={catalogQuery.data}
            search={search}
            categoryId={categoryId}
            loading={catalogQuery.isLoading}
            error={catalogQuery.isError ? getErrorMessage(catalogQuery.error) : null}
            onSearch={setSearch}
            onCategory={setCategoryId}
            onAdd={(product) => {
              void addProduct(product)
            }}
            onRetry={() => void catalogQuery.refetch()}
          />
        )}
        <CurrentOrder
          order={draft ?? null}
          tableCode={snapshot.table.code}
          accounts={accounts}
          account={account}
          allergens={catalogQuery.data?.allergens ?? []}
          serviceMode={serviceMode}
          inherited={inherited}
          includeTaxInPrices={snapshot.includeTaxInPrices}
          taxPercent={snapshot.taxPercent}
          busy={busy}
          saving={draftMutation.isPending}
          onAccountChange={(accountId) => {
            setSelectedAccountId(accountId)
            for (const item of draftItems) {
              if (item.accountId !== accountId) {
                void updateMutation.mutateAsync({ itemId: item.id, payload: { accountId } }).catch((err) => setError(getErrorMessage(err)))
              }
            }
          }}
          onServiceModeChange={(mode) => {
            setModeOverride(mode)
            void (async () => {
              try {
                const orderId = await resolveDraftId()
                await persistMode(orderId, mode)
              } catch (err) {
                setError(getErrorMessage(err))
              }
            })()
          }}
          onChangeQty={(itemId, quantity) => {
            if (quantity < 1) {
              return
            }
            void updateMutation.mutateAsync({ itemId, payload: { quantity } }).catch((err) => setError(getErrorMessage(err)))
          }}
          onEdit={(item) => {
            const product = catalogQuery.data?.products.find((row) => row.id === item.productId)
            if (!product) {
              setError(`${item.productName} ya no está en el catálogo.`)
              return
            }
            setEditingItem(item)
            setConfiguring(product)
          }}
          onRemove={(itemId) => {
            void removeMutation.mutateAsync(itemId).catch((err) => setError(getErrorMessage(err)))
          }}
          onSaveDraft={() => {
            void saveDraftAndLeave()
          }}
          onReview={() => {
            void reviewAndSend()
          }}
        />
      </div>
      <a className="tables-catalog__cart-jump" href="#tables-current">
        Ver pedido · {draftItems.reduce((sum, item) => sum + item.quantity, 0)}{' '}
        {draftItems.reduce((sum, item) => sum + item.quantity, 0) === 1 ? 'unidad' : 'unidades'}
      </a>

      <Modal
        open={leaveOpen}
        onClose={stayEditing}
        title="Hay cambios en este pedido"
        description="Puedes guardar el borrador, descartar los productos o seguir editando. El pedido no se elimina en silencio."
        footer={
          <>
            <Button variant="secondary" onClick={stayEditing}>
              Seguir editando
            </Button>
            <Button variant="danger" onClick={() => void discardDraftAndLeave()} disabled={busy}>
              Descartar
            </Button>
            <Button onClick={() => void saveDraftAndLeave()} loading={draftMutation.isPending}>
              Guardar
            </Button>
          </>
        }
      />
    </section>
  )
}
