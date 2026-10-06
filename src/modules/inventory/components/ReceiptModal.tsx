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
import type { ReceiptOrigin, RegisterReceiptPayload } from '@/modules/inventory/types/inventory.types'
import { formatCurrency } from '@/utils/formatCurrency'
import { getErrorMessage, getValidationErrors } from '@/utils/errorHandler'

interface ReceiptModalProps {
  open: boolean
  onClose: () => void
}

const EMPTY_ORIGINS = [
  { value: 'PURCHASE', label: 'Compra' },
  { value: 'REPLENISHMENT', label: 'Reposición de proveedor' },
]

export function ReceiptModal({ open, onClose }: ReceiptModalProps) {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const metaQuery = useQuery({ queryKey: queryKeys.inventory.meta, queryFn: inventoryService.meta, enabled: open })
  const [occurredOn, setOccurredOn] = useState('')
  const [origin, setOrigin] = useState<ReceiptOrigin>('PURCHASE')
  const [ingredientId, setIngredientId] = useState('')
  const [supplierId, setSupplierId] = useState('')
  const [documentReference, setDocumentReference] = useState('')
  const [quantity, setQuantity] = useState('')
  const [unitCost, setUnitCost] = useState('')
  const [notes, setNotes] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const [idempotencyKey, setIdempotencyKey] = useState('')

  useEffect(() => {
    if (!open) return
    setOccurredOn(todayBusinessDate(metaQuery.data?.businessDate))
    setOrigin('PURCHASE')
    setIngredientId('')
    setSupplierId('')
    setDocumentReference('')
    setQuantity('')
    setUnitCost('')
    setNotes('')
    setFieldErrors({})
    setError('')
    setIdempotencyKey(newIdempotencyKey('receipt'))
  }, [open])

  const ingredient = metaQuery.data?.ingredients.find((item) => item.id === ingredientId)
  const qty = parseInventoryNumber(quantity)
  const cost = parseInventoryNumber(unitCost)
  const current = ingredient?.stockCurrent ?? 0
  const resulting = Number.isFinite(qty) ? current + qty : current
  const value = Number.isFinite(qty) && Number.isFinite(cost) ? qty * cost : 0
  const unit = ingredient?.unit

  const mutation = useMutation({
    mutationFn: (payload: RegisterReceiptPayload) => inventoryService.registerReceipt(payload),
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
    return Boolean(ingredientId && supplierId && documentReference.trim() && Number.isFinite(qty) && qty > 0 && Number.isFinite(cost) && cost >= 0)
  }, [ingredientId, supplierId, documentReference, qty, cost])

  function submit() {
    setError('')
    setFieldErrors({})
    mutation.mutate({
      occurredOn,
      ingredientId,
      origin,
      supplierId,
      documentReference: documentReference.trim(),
      quantity: qty,
      unitCost: cost,
      notes: notes.trim() || undefined,
      idempotencyKey,
    })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        <span className="inventory-modal-title">
          Ingreso
          <Badge variant="info">Manual</Badge>
        </span>
      }
      size="lg"
      closeDisabled={mutation.isPending}
      footer={
        <div className="inventory-modal-foot">
          <p className="inventory-stock-bar">
            Stock: {formatInventoryQty(current, unit)} → {formatInventoryQty(resulting, unit)}
          </p>
          <div className="inventory-modal-foot__actions">
            <Button variant="ghost" onClick={onClose} disabled={mutation.isPending}>
              Cancelar
            </Button>
            <Button onClick={submit} disabled={!canSubmit} loading={mutation.isPending}>
              Registrar ingreso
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
          <Select
            label="Origen del ingreso *"
            name="origin"
            value={origin}
            error={fieldErrors.origin}
            options={metaQuery.data?.receiptOrigins.length ? metaQuery.data.receiptOrigins : EMPTY_ORIGINS}
            onChange={(event) => setOrigin(event.target.value as ReceiptOrigin)}
          />
          <Input
            label="Stock actual"
            value={ingredient ? formatInventoryQty(current, unit) : '—'}
            disabled
            readOnly
          />
          <InventorySearchSelect
            label="Proveedor *"
            value={supplierId}
            error={fieldErrors.supplierId}
            placeholder="Buscar proveedor…"
            options={(metaQuery.data?.suppliers ?? []).map((item) => ({ value: item.id, label: item.name }))}
            onChange={setSupplierId}
          />
          <Input
            label="Documento *"
            name="documentReference"
            value={documentReference}
            error={fieldErrors.documentReference}
            placeholder="Guía, factura o referencia"
            onChange={(event) => setDocumentReference(event.target.value)}
          />
          <InventorySearchSelect
            label="Insumo *"
            value={ingredientId}
            error={fieldErrors.ingredientId}
            placeholder="Buscar insumo…"
            options={(metaQuery.data?.ingredients ?? []).map((item) => ({ value: item.id, label: `${item.name} · ${item.code}` }))}
            onChange={setIngredientId}
          />
          <Input label="Unidad" value={unit ?? '—'} disabled readOnly />
          <Input
            label={`Cantidad recibida *${unit ? ` (${unit})` : ''}`}
            type="number"
            name="quantity"
            min="0"
            step="0.0001"
            value={quantity}
            error={fieldErrors.quantity}
            onChange={(event) => setQuantity(event.target.value)}
          />
          <Input
            label={`Costo unitario *${unit ? ` (S/ / ${unit})` : ' (S/)'}`}
            type="number"
            name="unitCost"
            min="0"
            step="0.0001"
            value={unitCost}
            error={fieldErrors.unitCost}
            onChange={(event) => setUnitCost(event.target.value)}
          />
        </div>
        <Textarea
          label="Observaciones"
          name="notes"
          placeholder="Recepción conforme…"
          rows={2}
          value={notes}
          error={fieldErrors.notes}
          onChange={(event) => setNotes(event.target.value)}
        />
        <dl className="inventory-preview">
          <div>
            <dt>Stock actual</dt>
            <dd>{formatInventoryQty(current, unit)}</dd>
          </div>
          <div>
            <dt>Cantidad a ingresar</dt>
            <dd>{Number.isFinite(qty) ? formatInventoryQty(qty, unit) : '—'}</dd>
          </div>
          <div>
            <dt>Stock resultante</dt>
            <dd>{formatInventoryQty(resulting, unit)}</dd>
          </div>
          <div>
            <dt>Valor del ingreso</dt>
            <dd>{formatCurrency(value)}</dd>
          </div>
        </dl>
        {error ? <p className="tables-feedback tables-feedback--error">{error}</p> : null}
      </div>
    </Modal>
  )
}
