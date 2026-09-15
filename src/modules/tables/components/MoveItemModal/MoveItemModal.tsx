import { Button, Modal, Select } from '@/design-system'
import type { Account, OrderItem } from '@/modules/tables/types'
import { useState } from 'react'

interface MoveItemModalProps {
  item: OrderItem | null
  accounts: Account[]
  loading?: boolean
  onClose: () => void
  onConfirm: (toAccountId: string) => Promise<void>
}

export function MoveItemModal({ item, accounts, loading, onClose, onConfirm }: MoveItemModalProps) {
  const targets = accounts.filter((account) => account.status !== 'PAID' && account.status !== 'CANCELLED' && account.id !== item?.accountId)
  const [accountId, setAccountId] = useState(targets[0]?.id ?? '')

  return (
    <Modal
      open={Boolean(item)}
      onClose={onClose}
      title="Mover producto"
      description="Solo cambia la asignación de cobro. La comanda y cocina no se modifican."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancelar
          </Button>
          <Button
            loading={loading}
            disabled={!accountId}
            onClick={() => void onConfirm(accountId)}
          >
            Mover
          </Button>
        </>
      }
    >
      {item ? (
        <Select
          label="Cuenta destino"
          value={accountId}
          onChange={(event) => setAccountId(event.target.value)}
          options={targets.map((account) => ({ value: account.id, label: account.name }))}
        />
      ) : null}
    </Modal>
  )
}
