import { useEffect, useMemo, useState } from 'react'
import { EmptyState, Spinner } from '@/design-system'
import { CookingPot } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/constants/queryKeys'
import { ROLES } from '@/constants/roles'
import { useAuth } from '@/hooks/useAuth'
import { ROLE_DEFAULT_KITCHEN_AREA } from '@/modules/kitchen/constants/kitchen.constants'
import { KitchenBoardView } from '@/modules/kitchen/components/KitchenBoard/KitchenBoard'
import { CancelKitchenItemModal } from '@/modules/kitchen/components/CancelKitchenItemModal/CancelKitchenItemModal'
import { KitchenFilters } from '@/modules/kitchen/components/KitchenFilters/KitchenFilters'
import { KitchenHeader, KitchenMetricsRow } from '@/modules/kitchen/components/KitchenHeader/KitchenHeader'
import { ItemTimeline } from '@/modules/kitchen/components/ItemTimeline/ItemTimeline'
import { ReleaseCoordinationModal } from '@/modules/kitchen/components/ReleaseCoordinationModal/ReleaseCoordinationModal'
import { useKitchenBoard, useKitchenMutations } from '@/modules/kitchen/hooks/useKitchen'
import { useKitchenRealtime } from '@/modules/kitchen/hooks/useKitchenRealtime'
import { useKitchenUiStore } from '@/modules/kitchen/store/kitchen.store'
import { kitchenService } from '@/modules/kitchen/services/kitchen.service'
import { filterByArea } from '@/modules/kitchen/utils/kitchenStatus'
import type { KitchenItem, KitchenItemHistory } from '@/modules/kitchen/types/kitchen.types'
import { settingsService } from '@/modules/settings/services/settings.service'
import { getErrorMessage } from '@/utils/errorHandler'
import '@/styles/kitchen.css'

export function KitchenPage() {
  const { roles } = useAuth()
  const areaId = useKitchenUiStore((state) => state.areaId)
  const setAreaId = useKitchenUiStore((state) => state.setAreaId)
  const boardTab = useKitchenUiStore((state) => state.boardTab)
  const setBoardTab = useKitchenUiStore((state) => state.setBoardTab)
  const fullscreen = useKitchenUiStore((state) => state.fullscreen)
  const toggleFullscreen = useKitchenUiStore((state) => state.toggleFullscreen)
  const toasts = useKitchenUiStore((state) => state.toasts)
  const dismissToast = useKitchenUiStore((state) => state.dismissToast)
  const [history, setHistory] = useState<KitchenItemHistory | null>(null)
  const [cancelItem, setCancelItem] = useState<{ item: KitchenItem; mode: 'cancel' | 'reject' } | null>(null)
  const [releaseItem, setReleaseItem] = useState<KitchenItem | null>(null)

  const boardQuery = useKitchenBoard(areaId)
  const mutations = useKitchenMutations()
  useKitchenRealtime(true)

  const reasonsQuery = useQuery({
    queryKey: queryKeys.settings.reasons,
    queryFn: () => settingsService.listReasons('cancellation'),
  })

  const items = useMemo(() => boardQuery.data?.items ?? [], [boardQuery.data?.items])
  const areas = useMemo(() => boardQuery.data?.areas ?? [], [boardQuery.data?.areas])

  useEffect(() => {
    if (areaId !== 'all' || roles.length === 0 || areas.length === 0) return
    const supervisor = roles.some((role) => role.code === ROLES.ADMIN || role.code === ROLES.SUPERVISOR)
    if (supervisor) return
    const slug = roles.map((role) => ROLE_DEFAULT_KITCHEN_AREA[role.code]).find(Boolean)
    const match = slug ? areas.find((area) => area.slug === slug) : undefined
    if (match) setAreaId(match.id)
  }, [areaId, roles, areas, setAreaId])

  const visible = useMemo(() => filterByArea(items, areaId), [items, areaId])
  const pendingOrders = useMemo(
    () => new Set(visible.filter((item) => item.status === 'PENDING').map((item) => item.orderId)).size,
    [visible],
  )
  const busy = Object.values(mutations).some((mutation) => mutation.isPending)
  const remaining = releaseItem
    ? visible
        .filter(
          (item) =>
            item.tableSessionId === releaseItem.tableSessionId &&
            item.accountId === releaseItem.accountId &&
            item.serviceCourse === releaseItem.serviceCourse &&
            item.id !== releaseItem.id &&
            item.status !== 'READY' &&
            item.status !== 'WAITING_COORDINATION' &&
            item.status !== 'READY_TO_SERVE',
        )
        .map((item) => item.product.name)
    : []

  return (
    <section className="kitchen-page">
      <KitchenHeader
        shiftLabel={boardQuery.data?.shiftLabel ?? 'Turno activo'}
        pendingOrders={pendingOrders}
        preparing={visible.filter((item) => item.status === 'IN_PREPARATION').length}
        delayed={boardQuery.data?.metrics.delayed ?? 0}
        fullscreen={fullscreen}
        toasts={toasts}
        onToggleFullscreen={toggleFullscreen}
        onDismissToast={dismissToast}
      />
      <KitchenMetricsRow items={visible} />
      <KitchenFilters areas={areas} areaId={areaId} onAreaChange={setAreaId} tab={boardTab} onTabChange={setBoardTab} />
      {boardQuery.isLoading ? <Spinner size="md" label="Cargando KDS" /> : null}
      {boardQuery.isError ? <p className="tables-feedback tables-feedback--error">{getErrorMessage(boardQuery.error)}</p> : null}
      {!boardQuery.isLoading && visible.length === 0 ? (
        <EmptyState icon={CookingPot} title="Sin comandas en esta estación" description="Cuando el mesero envíe una comanda, los platos aparecerán aquí." />
      ) : (
        <KitchenBoardView
          items={visible}
          activeTab={boardTab}
          busy={busy}
          onStart={(item) => mutations.start.mutate(item.id)}
          onReady={(item) => mutations.ready.mutate(item.id)}
          onRelease={setReleaseItem}
          onServe={(item) => mutations.serve.mutate(item.id)}
          onCancel={(item) => setCancelItem({ item, mode: 'cancel' })}
          onReject={(item) => setCancelItem({ item, mode: 'reject' })}
          onOpenHistory={(item) => {
            void kitchenService.getItemHistory(item.id).then(setHistory)
          }}
        />
      )}

      <ItemTimeline history={history} onClose={() => setHistory(null)} />
      <CancelKitchenItemModal
        item={cancelItem?.item ?? null}
        mode={cancelItem?.mode ?? 'cancel'}
        reasons={reasonsQuery.data ?? []}
        loading={mutations.cancel.isPending || mutations.reject.isPending}
        onClose={() => setCancelItem(null)}
        onConfirm={async (values) => {
          if (!cancelItem) return
          const payload = { reasonId: values.reasonId, reasonName: values.reasonName, note: values.note }
          if (cancelItem.mode === 'reject') {
            await mutations.reject.mutateAsync({ id: cancelItem.item.id, payload })
          } else {
            await mutations.cancel.mutateAsync({ id: cancelItem.item.id, payload })
          }
          setCancelItem(null)
        }}
      />
      <ReleaseCoordinationModal
        item={releaseItem}
        remaining={remaining}
        loading={mutations.release.isPending}
        onCancel={() => setReleaseItem(null)}
        onConfirm={() => {
          if (!releaseItem) return
          mutations.release.mutate(releaseItem.id, { onSettled: () => setReleaseItem(null) })
        }}
      />
    </section>
  )
}
