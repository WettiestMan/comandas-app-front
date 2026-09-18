import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import type { FieldValues, Resolver } from 'react-hook-form'

export function tablesResolver<T extends FieldValues>(schema: z.ZodTypeAny): Resolver<T> {
  return zodResolver(schema as never) as unknown as Resolver<T>
}

export const openTableSchema = z.object({
  dinerCount: z.coerce.number().int().min(1, 'Indica al menos 1 comensal'),
  waiterId: z.string().min(1, 'Selecciona el mesero responsable'),
  serviceMode: z.enum(['AS_READY', 'COORDINATED']),
  notes: z.string().max(280, 'Máximo 280 caracteres').optional().or(z.literal('')),
})

export type OpenTableFormValues = z.infer<typeof openTableSchema>

export const createAccountSchema = z.object({
  name: z.string().min(1, 'El nombre de la cuenta es obligatorio').max(60),
  dinerCount: z.coerce.number().int().min(1, 'Indica al menos 1 persona'),
})

export type CreateAccountFormValues = z.infer<typeof createAccountSchema>

export const cancelItemSchema = z.object({
  reasonId: z.string().min(1, 'Selecciona un motivo'),
  note: z.string().max(280).optional().or(z.literal('')),
})

export type CancelItemFormValues = z.infer<typeof cancelItemSchema>
