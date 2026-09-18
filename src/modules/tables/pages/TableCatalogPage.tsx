import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Spinner } from '@/design-system'
import { queryKeys } from '@/constants/queryKeys'
import { tableConfirmPath, tableServicePath } from '@/constants/routes'
import { CurrentOrder } from '@/modules/tables/components/CurrentOrder/CurrentOrder'
import { ProductCatalogPanel } from '@/modules/tables/components/ProductCatalog/ProductCatalog'
import { ProductConfiguration } from '@/modules/tables/components/ProductConfiguration/ProductConfiguration'
import { TableServiceHeader } from '@/modules/tables/components/TableServiceHeader/TableServiceHeader'
import { useTableServiceQuery } from '@/modules/tables/hooks/useTableQueries'
import { ordersService } from '@/modules/tables/services/orders.service'
import { isDraftOrder } from '@/modules/tables/utils/orderStatus'
import { useTablesUiStore } from '@/modules/tables/store/tables.ui.store'
import type { Product } from '@/modules/tables/types'
import { getErrorMessage } from '@/utils/errorHandler'
import { ArrowLeft } from 'lucide-react'
import '@/styles/tables.css'

export function TableCatalogPage() {
  const { tableId = '' } = useParams()
  const navigate = useNavigate()
  const serviceQuery = useTableServiceQuery(tableId)
  const selectedAccountId = useTablesUiStore((state) => state.selectedAccountId)
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState('all')
  const [configuring, setConfiguring] = useState<Product | null>(null)
  const [error, setError] = useState<string | null>(null)

  const catalogQuery = useQuery({
    queryKey: queryKeys.tables.catalog,
    queryFn: ordersService.getCatalog,
  })

  const snapshot = serviceQuery.data
  const session = snapshot?.session
  const account =
    snapshot?.accounts.find((item) => item.id === selectedAccountId) ??
    snapshot?.accounts.find((item) => item.isGeneral) ??
    snapshot?.accounts[0]
  const draft = snapshot?.orders.find(isDraftOrder)

  const ensureDraft = useMutation({
    mutationFn: () => ordersService.getOrCreateDraft(session?.id as string),
    onSuccess: () => serviceQuery.refetch(),
  })

  const addMutation = useMutation({
    mutationFn: ordersService.addItem,
    onSuccess: () => {
      setConfiguring(null)
      void serviceQuery.refetch()
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ itemId, quantity }: { itemId: string; quantity: number }) =>
      ordersService.updateItem(itemId, { quantity }),
    onSuccess: () => serviceQuery.refetch(),
  })

  const removeMutation = useMutation({
    mutationFn: ordersService.removeItem,
    onSuccess: () => serviceQuery.refetch(),
  })

  async function resolveDraftId(): Promise<string> {
    if (draft) {
      return draft.id
    }
    const created = await ensureDraft.mutateAsync()
    return created.id
  }

  async function addProduct(product: Product) {
    if (!account || !session) {
      return
    }
    try {
      const orderId = await resolveDraftId()
      if ((product.modifierGroupIds?.length ?? 0) > 0 || (product.allergenIds?.length ?? 0) > 0) {
        setConfiguring(product)
        return
      }
      await addMutation.mutateAsync({
        orderId,
        accountId: account.id,
        productId: product.id,
        quantity: 1,
        modifiers: [],
        removedIngredients: [],
        allergenIds: [],
      })
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  if (serviceQuery.isLoading || catalogQuery.isLoading || !snapshot?.table) {
    return <Spinner size="md" label="Cargando catálogo" />
  }

  if (!session || !account || !catalogQuery.data) {
    void navigate(tableServicePath(tableId))
    return null
  }

  return (
    <section className="tables-service tables-page tables-page--wide">
      <button type="button" className="tables-link-back" onClick={() => void navigate(tableServicePath(tableId))}>
        <ArrowLeft size={16} aria-hidden /> Volver a la mesa
      </button>
      <TableServiceHeader table={snapshot.table} session={session} />
      {error ? <p className="tables-feedback tables-feedback--error">{error}</p> : null}
      <div className="tables-catalog">
        <ProductCatalogPanel
          catalog={catalogQuery.data}
          search={search}
          categoryId={categoryId}
          onSearch={setSearch}
          onCategory={setCategoryId}
          onAdd={(product) => {
            void addProduct(product)
          }}
        />
        <CurrentOrder
          order={draft ?? null}
          accountName={account.name}
          onChangeQty={(itemId, quantity) => {
            if (quantity < 1) {
              return
            }
            void updateMutation.mutateAsync({ itemId, quantity }).catch((err) => setError(getErrorMessage(err)))
          }}
          onRemove={(itemId) => {
            void removeMutation.mutateAsync(itemId).catch((err) => setError(getErrorMessage(err)))
          }}
          onConfirm={() => void navigate(tableConfirmPath(tableId))}
        />
      </div>

      <ProductConfiguration
        product={configuring}
        groups={catalogQuery.data.modifierGroups}
        allergens={catalogQuery.data.allergens}
        loading={addMutation.isPending}
        onClose={() => setConfiguring(null)}
        onAdd={async (payload) => {
          if (!configuring) {
            return
          }
          try {
            const orderId = await resolveDraftId()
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
    </section>
  )
}
