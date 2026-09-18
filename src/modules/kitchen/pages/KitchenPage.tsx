import { useEffect, useMemo } from 'react'
import { EmptyState, Spinner } from '@/design-system'
import { CookingPot } from 'lucide-react'
import { ROLES } from '@/constants/roles'
import { useAuth } from '@/hooks/useAuth'
import { ROLE_DEFAULT_KITCHEN_AREA } from '@/modules/kitchen/constants/kitchen.constants'
import { KitchenStationBoard } from '@/modules/kitchen/components/KitchenStationBoard/KitchenStationBoard'
import { KitchenFilters } from '@/modules/kitchen/components/KitchenFilters/KitchenFilters'
import { useKitchenBoard, useKitchenMutations } from '@/modules/kitchen/hooks/useKitchen'
import { useKitchenRealtime } from '@/modules/kitchen/hooks/useKitchenRealtime'
import { useKitchenUiStore } from '@/modules/kitchen/store/kitchen.store'
import { filterByArea, isActiveKitchenStatus } from '@/modules/kitchen/utils/kitchenStatus'
import { getErrorMessage } from '@/utils/errorHandler'
import '@/styles/kitchen.css'

export function KitchenPage() {
  const { roles } = useAuth()
  const areaId = useKitchenUiStore((state) => state.areaId)
  const setAreaId = useKitchenUiStore((state) => state.setAreaId)
  const boardView = useKitchenUiStore((state) => state.boardView)
  const setBoardView = useKitchenUiStore((state) => state.setBoardView)

  const boardQuery = useKitchenBoard(areaId)
  const mutations = useKitchenMutations()
  useKitchenRealtime(true)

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

  const visible = useMemo(() => filterByArea(items, areaId), [items, areaId])
  const activeItems = useMemo(() => visible.filter((item) => isActiveKitchenStatus(item.status)), [visible])
  const dispatchedItems = useMemo(() => visible.filter((item) => item.status === 'SERVED'), [visible])
  const boardItems = boardView === 'dispatched' ? dispatchedItems : activeItems
  const busy = Object.values(mutations).some((mutation) => mutation.isPending)

  return (
    <section className="kitchen-page">
      <KitchenFilters
        areas={areas}
        areaId={areaId}
        onAreaChange={setAreaId}
        view={boardView}
        onViewChange={setBoardView}
        activeCount={activeItems.length}
        dispatchedCount={dispatchedItems.length}
      />
      {boardQuery.isLoading ? <Spinner size="md" label="Cargando cocina" /> : null}
      {boardQuery.isError ? <p className="tables-feedback tables-feedback--error">{getErrorMessage(boardQuery.error)}</p> : null}
      {!boardQuery.isLoading && boardItems.length === 0 ? (
        <EmptyState
          icon={CookingPot}
          title={boardView === 'dispatched' ? 'Sin platos despachados' : 'Sin comandas en esta estación'}
          description={
            boardView === 'dispatched'
              ? 'Cuando un plato se marque como servido, aparecerá aquí.'
              : 'Cuando el mesero envíe una comanda, los platos de esa mesa aparecerán aquí.'
          }
        />
      ) : (
        <KitchenStationBoard
          items={boardItems}
          dispatched={boardView === 'dispatched'}
          busy={busy}
          onStart={(item) => mutations.start.mutate(item.id)}
          onReady={(item) => mutations.ready.mutate(item.id)}
        />
      )}
    </section>
  )
}
