import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/constants/queryKeys'
import { kitchenService } from '@/modules/kitchen/services/kitchen.service'
import { COURSE_LABELS } from '@/modules/kitchen/constants/kitchen.constants'
import { useKitchenUiStore } from '@/modules/kitchen/store/kitchen.store'
import type { KitchenReasonPayload, ServiceCourse } from '@/modules/kitchen/types/kitchen.types'

function invalidateKitchen(queryClient: ReturnType<typeof useQueryClient>) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.kitchen.board }),
    queryClient.invalidateQueries({ queryKey: queryKeys.kitchen.coordination }),
    queryClient.invalidateQueries({ queryKey: queryKeys.kitchen.dispatch }),
  ])
}

export function useKitchenBoard(areaId: string | 'all') {
  return useQuery({
    queryKey: queryKeys.kitchen.area(areaId),
    queryFn: () => kitchenService.getKitchenBoard(areaId === 'all' ? undefined : areaId),
    refetchInterval: 5_000,
  })
}

export function useKitchenCoordination(course: ServiceCourse | 'all') {
  return useQuery({
    queryKey: queryKeys.kitchen.coordinationCourse(course),
    queryFn: () => kitchenService.getCoordinationBoard(course),
  })
}

export function useKitchenDispatch() {
  return useQuery({
    queryKey: queryKeys.kitchen.dispatch,
    queryFn: kitchenService.getDispatchBoard,
  })
}

export function useKitchenMutations() {
  const queryClient = useQueryClient()
  const pushToast = useKitchenUiStore((state) => state.pushToast)

  const notifyIfReady = (item: { status: string; tableName: string; serviceCourse: ServiceCourse }) => {
    if (item.status === 'READY_TO_SERVE') {
      pushToast({
        tableName: item.tableName,
        courseLabel: COURSE_LABELS[item.serviceCourse],
        count: 1,
      })
    }
  }

  const start = useMutation({
    mutationFn: kitchenService.startPreparation,
    onSuccess: () => invalidateKitchen(queryClient),
  })
  const ready = useMutation({
    mutationFn: kitchenService.markReady,
    onSuccess: (item) => {
      notifyIfReady(item)
      return invalidateKitchen(queryClient)
    },
  })
  const release = useMutation({
    mutationFn: kitchenService.releaseCoordination,
    onSuccess: (item) => {
      notifyIfReady(item)
      return invalidateKitchen(queryClient)
    },
  })
  const releaseGroup = useMutation({
    mutationFn: ({ tableSessionId, accountId, course }: { tableSessionId: string; accountId: string; course: ServiceCourse }) =>
      kitchenService.releaseGroup(tableSessionId, accountId, course),
    onSuccess: (items) => {
      if (items[0]) notifyIfReady({ ...items[0], status: 'READY_TO_SERVE' })
      return invalidateKitchen(queryClient)
    },
  })
  const serve = useMutation({
    mutationFn: kitchenService.serveItem,
    onSuccess: () => invalidateKitchen(queryClient),
  })
  const serveGroup = useMutation({
    mutationFn: kitchenService.serveGroup,
    onSuccess: () => invalidateKitchen(queryClient),
  })
  const cancel = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: KitchenReasonPayload }) => kitchenService.cancelItem(id, payload),
    onSuccess: () => invalidateKitchen(queryClient),
  })
  const reject = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: KitchenReasonPayload }) => kitchenService.rejectItem(id, payload),
    onSuccess: () => invalidateKitchen(queryClient),
  })

  return { start, ready, release, releaseGroup, serve, serveGroup, cancel, reject }
}
