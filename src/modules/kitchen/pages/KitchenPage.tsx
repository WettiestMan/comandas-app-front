import { useEffect, useMemo } from 'react'
import { EmptyState, PageHeader, Spinner } from '@/design-system'
import { CookingPot } from 'lucide-react'
import { ROLES } from '@/constants/roles'
import { useAuth } from '@/hooks/useAuth'
import { ROLE_DEFAULT_KITCHEN_AREA } from '@/modules/kitchen/constants/kitchen.constants'
import { KitchenStationBoard } from '@/modules/kitchen/components/KitchenStationBoard/KitchenStationBoard'
import { KitchenFilters } from '@/modules/kitchen/components/KitchenFilters/KitchenFilters'
import { useKitchenBoard, useKitchenMutations } from '@/modules/kitchen/hooks/useKitchen'
import { useKitchenUiStore } from '@/modules/kitchen/store/kitchen.store'
import { filterByArea } from '@/modules/kitchen/utils/kitchenStatus'
import { countKitchenUnits, itemMatchesPrepTab } from '@/modules/kitchen/utils/kitchenQuantities'
import { getErrorMessage } from '@/utils/errorHandler'
import '@/styles/kitchen.css'

export function KitchenPage() {
  const { roles } = useAuth()
  const areaId = useKitchenUiStore((state) => state.areaId)
  const setAreaId = useKitchenUiStore((state) => state.setAreaId)
  const boardTab = useKitchenUiStore((state) => state.boardTab)
  const setBoardTab = useKitchenUiStore((state) => state.setBoardTab)

  const boardQuery = useKitchenBoard('all')
  const mutations = useKitchenMutations()

  const items = useMemo(() => boardQuery.data?.items ?? [], [boardQuery.data?.items])
  const areas = useMemo(() => {
    const fromBoard = boardQuery.data?.areas ?? []
    if (fromBoard.length > 0) return fromBoard
    const unique = new Map<string, (typeof items)[number]['kitchenArea']>()
    for (const item of items) {
      const key = item.kitchenArea.id || item.kitchenArea.slug
      if (key) unique.set(key, item.kitchenArea)
    }
    return [...unique.values()]
  }, [boardQuery.data?.areas, items])

  useEffect(() => {
    if (areaId !== 'all' || roles.length === 0 || areas.length === 0) return
    const supervisor = roles.some((role) => role.code === ROLES.ADMIN || role.code === ROLES.SUPERVISOR)
    if (supervisor) return
    const slug = roles.map((role) => ROLE_DEFAULT_KITCHEN_AREA[role.code]).find(Boolean)
    const match = slug ? areas.find((area) => area.slug === slug) : undefined
    if (match) setAreaId(match.id)
  }, [areaId, roles, areas, setAreaId])

  const visible = useMemo(
    () => filterByArea(items, areaId).filter((item) => item.status !== 'CANCELLED' && item.status !== 'REJECTED'),
    [items, areaId],
  )
  const unitCounts = useMemo(() => countKitchenUnits(visible), [visible])
  const boardItems = useMemo(() => visible.filter((item) => itemMatchesPrepTab(item, boardTab)), [visible, boardTab])
  const busy = mutations.start.isPending || mutations.ready.isPending
  const mutationError = mutations.start.error ?? mutations.ready.error

  return (
    <section className="kitchen-page kitchen-page--kds">
      <PageHeader title="Preparación · KDS" description="Pedidos por estación de cocina." />
      <KitchenFilters
        areas={areas}
        areaId={areaId}
        onAreaChange={setAreaId}
        tab={boardTab}
        onTabChange={setBoardTab}
        pendingCount={unitCounts.pending}
        preparingCount={unitCounts.preparing}
        readyCount={unitCounts.ready}
      />
      {boardQuery.isLoading ? <Spinner size="md" label="Cargando preparación" /> : null}
      {boardQuery.isError ? <p className="tables-feedback tables-feedback--error">{getErrorMessage(boardQuery.error)}</p> : null}
      {mutationError ? <p className="tables-feedback tables-feedback--error">{getErrorMessage(mutationError)}</p> : null}
      {!boardQuery.isLoading && boardItems.length === 0 ? (
        <EmptyState
          icon={CookingPot}
          title={boardTab === 'PENDING' ? 'Sin pendientes' : boardTab === 'IN_PREPARATION' ? 'Nada en preparación' : 'Sin preparados'}
          description="Cuando el mesero envíe una comanda, los productos aparecerán aquí. Los borradores no se muestran."
        />
      ) : (
        <KitchenStationBoard
          items={boardItems}
          tab={boardTab}
          busy={busy}
          onStart={(item, quantity) => mutations.start.mutate({ id: item.id, quantity, version: item.kitchenVersion })}
          onReady={(item, quantity) => mutations.ready.mutate({ id: item.id, quantity, version: item.kitchenVersion })}
        />
      )}
    </section>
  )
}
