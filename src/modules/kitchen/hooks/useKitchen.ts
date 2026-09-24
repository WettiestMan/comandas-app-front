import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/constants/queryKeys'
import { kitchenService } from '@/modules/kitchen/services/kitchen.service'
import type { KitchenReasonPayload, ServiceCourse } from '@/modules/kitchen/types/kitchen.types'

function invalidateKitchen(queryClient: ReturnType<typeof useQueryClient>) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.kitchen.board }),
    queryClient.invalidateQueries({ queryKey: queryKeys.kitchen.coordination }),
    queryClient.invalidateQueries({ queryKey: queryKeys.kitchen.pass }),
    queryClient.invalidateQueries({ queryKey: queryKeys.tables.all }),
  ])
}

export function useKitchenBoard(areaId: string | 'all') {
  return useQuery({
    queryKey: queryKeys.kitchen.area(areaId),
    queryFn: () => kitchenService.getKitchenBoard(areaId === 'all' ? undefined : areaId),
    refetchInterval: 8_000,
  })
}

export function useKitchenPass(page = 1) {
  return useQuery({
    queryKey: [...queryKeys.kitchen.pass, page],
    queryFn: () => kitchenService.getPassBoard(page),
    refetchInterval: 8_000,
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

  const start = useMutation({
    mutationFn: ({ id, quantity, version }: { id: string; quantity?: number; version?: number }) =>
      kitchenService.startPreparation(id, {
        quantity,
        version,
        idempotencyKey: `start-${id}-${quantity ?? 'all'}-${version ?? 0}`,
      }),
    onSuccess: () => invalidateKitchen(queryClient),
  })
  const ready = useMutation({
    mutationFn: ({ id, quantity, version }: { id: string; quantity?: number; version?: number }) =>
      kitchenService.markReady(id, { quantity, version, idempotencyKey: `ready-${id}-${quantity ?? 'all'}-${version ?? 0}` }),
    onSuccess: () => invalidateKitchen(queryClient),
  })
  const release = useMutation({
    mutationFn: ({ id, quantity }: { id: string; quantity?: number }) => kitchenService.releaseCoordination(id, { quantity }),
    onSuccess: () => invalidateKitchen(queryClient),
  })
  const releaseGroup = useMutation({
    mutationFn: ({
      tableSessionId,
      accountId,
      course,
      orderId,
      partial,
      reasonId,
      note,
    }: {
      tableSessionId: string
      accountId: string
      course: ServiceCourse
      orderId?: string
      partial?: boolean
      reasonId?: string
      note?: string
    }) => kitchenService.releaseGroup(tableSessionId, accountId, course, { orderId, partial, reasonId, note }),
    onSuccess: () => invalidateKitchen(queryClient),
  })
  const serve = useMutation({
    mutationFn: ({ id, quantity, version }: { id: string; quantity?: number; version?: number }) =>
      kitchenService.serveItem(id, {
        quantity,
        idempotencyKey: `serve-${id}-${quantity ?? 'all'}-${version ?? 0}`,
      }),
    onSuccess: () => invalidateKitchen(queryClient),
  })
  const serveGroup = useMutation({
    mutationFn: (payload: string[] | { ids: string[]; items?: { id: string; quantity: number }[] }) =>
      Array.isArray(payload)
        ? kitchenService.serveGroup(payload)
        : kitchenService.serveGroup(payload.ids, { items: payload.items }),
    onSuccess: () => invalidateKitchen(queryClient),
  })
  const serveOrder = useMutation({
    mutationFn: ({ orderId, token }: { orderId: string; token: string }) =>
      kitchenService.serveOrder(orderId, { idempotencyKey: `joint-${orderId}-${token}` }),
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

  return { start, ready, release, releaseGroup, serve, serveGroup, serveOrder, cancel, reject }
}
