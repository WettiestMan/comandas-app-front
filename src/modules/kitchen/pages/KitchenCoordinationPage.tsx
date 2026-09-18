import { useState } from 'react'
import { EmptyState, PageHeader, Spinner } from '@/design-system'
import { Layers } from 'lucide-react'
import { CoordinationCard } from '@/modules/kitchen/components/CoordinationCard/CoordinationCard'
import { KitchenFilters } from '@/modules/kitchen/components/KitchenFilters/KitchenFilters'
import { ReleaseCoordinationModal } from '@/modules/kitchen/components/ReleaseCoordinationModal/ReleaseCoordinationModal'
import { useKitchenCoordination, useKitchenMutations } from '@/modules/kitchen/hooks/useKitchen'
import { useKitchenRealtime } from '@/modules/kitchen/hooks/useKitchenRealtime'
import { useKitchenUiStore } from '@/modules/kitchen/store/kitchen.store'
import type { CoordinationGroup, KitchenItem } from '@/modules/kitchen/types/kitchen.types'
import '@/styles/kitchen.css'

export function KitchenCoordinationPage() {
  const course = useKitchenUiStore((state) => state.coordinationCourse)
  const setCourse = useKitchenUiStore((state) => state.setCoordinationCourse)
  const query = useKitchenCoordination(course)
  const mutations = useKitchenMutations()
  useKitchenRealtime(true)
  const [releaseItem, setReleaseItem] = useState<KitchenItem | null>(null)
  const groups = query.data ?? []

  return (
    <section className="kitchen-page">
      <PageHeader title="Coordinación de servicio" description="Pase / expediter. Prioriza mesas con mayor espera por course." />
      <KitchenFilters areas={[]} areaId="all" onAreaChange={() => undefined} course={course} onCourseChange={setCourse} />
      {query.isLoading ? <Spinner size="md" label="Cargando coordinación" /> : null}
      {groups.length === 0 && !query.isLoading ? (
        <EmptyState icon={Layers} title="Sin grupos en coordinación" description="Los fondos y entradas coordinados aparecerán aquí." />
      ) : (
        <div className="kitchen-coord">
          {groups.map((group) => (
            <CoordinationCard
              key={group.key}
              group={group}
              busy={mutations.release.isPending || mutations.releaseGroup.isPending}
              onReleaseItem={setReleaseItem}
              onReleaseGroup={(current: CoordinationGroup) =>
                mutations.releaseGroup.mutate({
                  tableSessionId: current.tableSessionId,
                  accountId: current.accountId,
                  course: current.serviceCourse,
                })
              }
            />
          ))}
        </div>
      )}
      <ReleaseCoordinationModal
        item={releaseItem}
        remaining={
          releaseItem
            ? groups
                .find((group) => group.items.some((item) => item.id === releaseItem.id))
                ?.items.filter((item) => item.id !== releaseItem.id && item.status !== 'READY_TO_SERVE')
                .map((item) => item.product.name) ?? []
            : []
        }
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
