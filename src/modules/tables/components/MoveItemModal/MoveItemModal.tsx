import { Button, Modal, Select } from '@/design-system'
import type { Account, AccountItemAllocation, OrderItem } from '@/modules/tables/types'
import { movableQuantity } from '@/modules/tables/utils/accountLines'
import { useEffect, useMemo, useState } from 'react'

interface MoveItemModalProps {
  item: OrderItem | null
  accounts: Account[]
  allocations: AccountItemAllocation[]
  loading?: boolean
  onClose: () => void
  onConfirm: (toAccountId: string, quantity: number) => Promise<void>
}

export function MoveItemModal({ item, accounts, allocations, loading, onClose, onConfirm }: MoveItemModalProps) {
  const targets = useMemo(
    () =>
      accounts.filter(
        (account) => account.status !== 'PAID' && account.status !== 'CANCELLED' && account.id !== item?.accountId,
      ),
    [accounts, item?.accountId],
  )
  const maxQuantity = item ? movableQuantity(item, allocations) : 1
  const [accountId, setAccountId] = useState('')
  const [quantity, setQuantity] = useState(1)

  useEffect(() => {
    if (!item) {
      setAccountId('')
      setQuantity(1)
      return
    }
    const nextTargets = accounts.filter(
      (account) => account.status !== 'PAID' && account.status !== 'CANCELLED' && account.id !== item.accountId,
    )
    setAccountId(nextTargets[0]?.id ?? '')
    const max = movableQuantity(item, allocations)
    setQuantity(max > 1 ? 1 : max)
    // Reinitialize only when the product being moved changes, not on live refreshes.
  }, [item?.id])

  return (
    <Modal
      open={Boolean(item)}
      onClose={onClose}
      title="Separar consumo"
      description={item?.productName}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancelar
          </Button>
          <Button
            loading={loading}
            disabled={!accountId || quantity < 1}
            onClick={() => void onConfirm(accountId, quantity)}
          >
            Confirmar traslado
          </Button>
        </>
      }
    >
      {item ? (
        <div className="auth-form">
          {maxQuantity > 1 ? (
            <Select
              label="Cantidad"
              value={String(quantity)}
              onChange={(event) => setQuantity(Number(event.target.value))}
              options={Array.from({ length: maxQuantity }, (_, index) => {
                const value = index + 1
                return { value: String(value), label: String(value) }
              })}
            />
          ) : null}
          <Select
            label="Cuenta destino"
            value={accountId}
            onChange={(event) => setAccountId(event.target.value)}
            options={targets.map((account) => ({ value: account.id, label: account.name }))}
          />
          <p className="tables-card__meta">Conserva la comanda y el estado de entrega.</p>
        </div>
      ) : null}
    </Modal>
  )
}
