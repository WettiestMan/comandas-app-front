import { EmptyState, PageHeader, Spinner } from '@/design-system'
import { Truck } from 'lucide-react'
import { DispatchCard } from '@/modules/kitchen/components/DispatchCard/DispatchCard'
import { useKitchenDispatch, useKitchenMutations } from '@/modules/kitchen/hooks/useKitchen'
import { useKitchenRealtime } from '@/modules/kitchen/hooks/useKitchenRealtime'
import '@/styles/kitchen.css'

export function KitchenDispatchPage() {
  const query = useKitchenDispatch()
  const mutations = useKitchenMutations()
  useKitchenRealtime(true)
  const groups = query.data ?? []

  return (
    <section className="kitchen-page">
      <PageHeader title="Listos para servir" description="Despacho agrupado por mesa y course. El mesero o expediter marca servido." />
      {query.isLoading ? <Spinner size="md" label="Cargando despacho" /> : null}
      {groups.length === 0 && !query.isLoading ? (
        <EmptyState icon={Truck} title="Nada listo para servir" description="Cuando un grupo o plato AS_READY esté completo, aparecerá aquí." />
      ) : (
        <div className="kitchen-dispatch">
          {groups.map((group) => (
            <DispatchCard
              key={group.key}
              group={group}
              busy={mutations.serveGroup.isPending}
              onServe={(ids) => mutations.serveGroup.mutate(ids)}
            />
          ))}
        </div>
      )}
    </section>
  )
}
