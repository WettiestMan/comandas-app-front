import { useCallback } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/constants/queryKeys'
import { tablesService } from '@/modules/tables/services/tables.service'
import type { OpenTablePayload } from '@/modules/tables/types'

export function useTablesQuery() {
  return useQuery({
    queryKey: queryKeys.tables.all,
    queryFn: tablesService.list,
    refetchInterval: 8_000,
  })
}

export function useTableServiceQuery(tableId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.tables.service(tableId ?? ''),
    queryFn: () => tablesService.getService(tableId as string),
    enabled: Boolean(tableId),
    refetchInterval: 8_000,
  })
}

export function useWaitersQuery() {
  return useQuery({
    queryKey: queryKeys.tables.waiters,
    queryFn: tablesService.listWaiters,
  })
}

export function useInvalidateTable(tableId?: string) {
  const queryClient = useQueryClient()
  return useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.tables.all })
    await queryClient.invalidateQueries({ queryKey: queryKeys.kitchen.pass })
    await queryClient.invalidateQueries({ queryKey: queryKeys.kitchen.board })
    if (tableId) {
      await queryClient.invalidateQueries({ queryKey: queryKeys.tables.service(tableId) })
    }
  }, [queryClient, tableId])
}

export function useOpenTableMutation(tableId: string) {
  const invalidate = useInvalidateTable(tableId)
  return useMutation({
    mutationFn: (payload: OpenTablePayload) => tablesService.open(payload),
    onSuccess: () => invalidate(),
  })
}

export function useCloseTableMutation(tableId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => tablesService.close(tableId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.tables.all })
      await queryClient.removeQueries({ queryKey: queryKeys.tables.service(tableId) })
    },
  })
}
