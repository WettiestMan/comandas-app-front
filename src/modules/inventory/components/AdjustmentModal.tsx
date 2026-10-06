import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Badge, Button, Input, Modal, Select, Spinner, Textarea } from '@/design-system'
import { queryKeys } from '@/constants/queryKeys'
import { useAuth } from '@/hooks/useAuth'
import { InventorySearchSelect } from '@/modules/inventory/components/InventorySearchSelect'
import {
  formatInventoryQty,
  inventoryService,
  newIdempotencyKey,
  parseInventoryNumber,
  todayBusinessDate,
} from '@/modules/inventory/services/inventory.service'
import type { RegisterAdjustmentPayload } from '@/modules/inventory/types/inventory.types'
import { getErrorMessage, getValidationErrors } from '@/utils/errorHandler'

interface AdjustmentModalProps {
  open: boolean
  onClose: () => void
}

export function AdjustmentModal({ open, onClose }: AdjustmentModalProps) {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const metaQuery = useQuery({ queryKey: queryKeys.inventory.meta, queryFn: inventoryService.meta, enabled: open })
  const [occurredOn, setOccurredOn] = useState('')
  const [ingredientId, setIngredientId] = useState('')
  const [expectedStock, setExpectedStock] = useState<number | null>(null)
  const [countedQuantity, setCountedQuantity] = useState('')
  const [reasonId, setReasonId] = useState('')
  const [documentReference, setDocumentReference] = useState('')
  const [justification, setJustification] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const [idempotencyKey, setIdempotencyKey] = useState('')

  useEffect(() => {
    if (!open) return
    setOccurredOn(todayBusinessDate(metaQuery.data?.businessDate))
    setIngredientId('')
    setExpectedStock(null)
    setCountedQuantity('')
    setReasonId('')
    setDocumentReference('')
    setJustification('')
    setFieldErrors({})
    setError('')
    setIdempotencyKey(newIdempotencyKey('adjust'))
  }, [open])

  const ingredient = metaQuery.data?.ingredients.find((item) => item.id === ingredientId)
  const unit = ingredient?.unit
  const systemStock = expectedStock ?? ingredient?.stockCurrent ?? 0
  const counted = parseInventoryNumber(countedQuantity)
  const difference = Number.isFinite(counted) ? counted - systemStock : 0
  const isZeroDiff = Number.isFinite(counted) && Math.abs(difference) <= 0.00005
  const resulting = Number.isFinite(counted) ? counted : systemStock

  const mutation = useMutation({
    mutationFn: (payload: RegisterAdjustmentPayload) => inventoryService.registerAdjustment(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.inventory.all })
      onClose()
    },
    onError: (err) => {
      setFieldErrors(getValidationErrors(err))
      setError(getErrorMessage(err))
    },
  })

  const canSubmit = useMemo(() => {
    return Boolean(
      ingredientId
      && Number.isFinite(counted)
      && counted >= 0
      && !isZeroDiff
      && reasonId
      && documentReference.trim()
      && justification.trim(),
    )
  }, [ingredientId, counted, isZeroDiff, reasonId, documentReference, justification])

  function selectIngredient(nextId: string) {
    setIngredientId(nextId)
    const next = metaQuery.data?.ingredients.find((item) => item.id === nextId)
    setExpectedStock(next ? next.stockCurrent : null)
  }

  function submit() {
    setError('')
    setFieldErrors({})
    if (isZeroDiff) {
      setError('No se requiere ajuste: la cantidad contada coincide con el stock del sistema.')
      return
    }
    mutation.mutate({
      occurredOn,
      ingredientId,
      expectedStock: systemStock,
      countedQuantity: counted,
      adjustmentReasonId: reasonId,
      documentReference: documentReference.trim(),
      justification: justification.trim(),
      idempotencyKey,
    })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        <span className="inventory-modal-title">
          Ajuste
          <Badge variant="warning">Con permiso</Badge>
        </span>
      }
      size="lg"
      closeDisabled={mutation.isPending}
      footer={
        <div className="inventory-modal-foot">
          <p className="inventory-stock-bar">
            Stock: {formatInventoryQty(systemStock, unit)} → {formatInventoryQty(resulting, unit)}
          </p>
          <div className="inventory-modal-foot__actions">
            <Button variant="ghost" onClick={onClose} disabled={mutation.isPending}>
              Cancelar
            </Button>
            <Button onClick={submit} disabled={!canSubmit} loading={mutation.isPending}>
              Registrar ajuste
            </Button>
          </div>
        </div>
      }
    >
      <div className="inventory-modal">
        {metaQuery.isLoading ? <Spinner size="sm" label="Cargando catálogo" /> : null}
        <div className="inventory-modal__grid">
          <Input
            label="Fecha *"
            type="date"
            name="occurredOn"
            value={occurredOn}
            error={fieldErrors.occurredOn}
            onChange={(event) => setOccurredOn(event.target.value)}
          />
          <Input label="Responsable" value={user?.name ?? 'Usuario autenticado'} disabled readOnly />
          <InventorySearchSelect
            label="Insumo *"
            value={ingredientId}
            error={fieldErrors.ingredientId}
            placeholder="Buscar insumo…"
            options={(metaQuery.data?.ingredients ?? []).map((item) => ({ value: item.id, label: `${item.name} · ${item.code}` }))}
            onChange={selectIngredient}
          />
          <Input label="Unidad" value={unit ?? '—'} disabled readOnly />
          <Input
            label="Stock del sistema"
            value={ingredient ? formatInventoryQty(systemStock, unit) : '—'}
            disabled
            readOnly
          />
          <Input
            label={`Cantidad contada *${unit ? ` (${unit})` : ''}`}
            type="number"
            name="countedQuantity"
            min="0"
            step="0.0001"
            value={countedQuantity}
            error={fieldErrors.countedQuantity}
            onChange={(event) => setCountedQuantity(event.target.value)}
          />
          <Input
            label="Diferencia"
            value={Number.isFinite(counted) ? formatInventoryQty(difference, unit) : '—'}
            disabled
            readOnly
          />
          <Select
            label="Motivo *"
            name="adjustmentReasonId"
            value={reasonId}
            error={fieldErrors.adjustmentReasonId}
            options={[
              { value: '', label: 'Selecciona un motivo' },
              ...(metaQuery.data?.adjustmentReasons ?? []).map((item) => ({ value: item.id, label: item.name })),
            ]}
            onChange={(event) => setReasonId(event.target.value)}
          />
          <Input
            label="Referencia *"
            name="documentReference"
            value={documentReference}
            error={fieldErrors.documentReference}
            placeholder="INV-0009"
            onChange={(event) => setDocumentReference(event.target.value)}
          />
        </div>
        <Textarea
          label="Justificación *"
          name="justification"
          placeholder="Describe la diferencia encontrada…"
          rows={2}
          value={justification}
          error={fieldErrors.justification}
          onChange={(event) => setJustification(event.target.value)}
        />
        <dl className="inventory-preview">
          <div>
            <dt>Stock del sistema</dt>
            <dd>{formatInventoryQty(systemStock, unit)}</dd>
          </div>
          <div>
            <dt>Cantidad contada</dt>
            <dd>{Number.isFinite(counted) ? formatInventoryQty(counted, unit) : '—'}</dd>
          </div>
          <div>
            <dt>{difference > 0 ? 'Entrada por ajuste' : difference < 0 ? 'Salida por ajuste' : 'Diferencia'}</dt>
            <dd>{Number.isFinite(counted) ? formatInventoryQty(difference, unit) : '—'}</dd>
          </div>
          <div>
            <dt>Stock resultante</dt>
            <dd>{formatInventoryQty(resulting, unit)}</dd>
          </div>
        </dl>
        {isZeroDiff ? (
          <p className="inventory-footnote">La diferencia es cero. No se registrará un movimiento.</p>
        ) : null}
        {error ? <p className="tables-feedback tables-feedback--error">{error}</p> : null}
      </div>
    </Modal>
  )
}
