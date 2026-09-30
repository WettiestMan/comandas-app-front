import { useMemo, useState, type DragEvent } from 'react'
import { Button, Input, Select } from '@/design-system'
import type { Account, OrderItem, SplitStrategy } from '@/modules/tables/types'
import { formatCurrency } from '@/utils/formatCurrency'
import { money } from '@/modules/tables/utils/formatters'
import { newAccountProductIds } from '@/modules/tables/utils/splitAccount'

interface SplitAccountPanelProps {
  accounts: Account[]
  items: OrderItem[]
  sourceAccountId: string
  loading?: boolean
  onSourceChange: (accountId: string) => void
  onSplitProducts: (payload: {
    sourceAccountId: string
    targets: Array<{ name?: string; dinerCount?: number; allocations: Array<{ orderItemId: string }> }>
  }) => Promise<void>
  onSplitAmount: (payload: {
    sourceAccountId: string
    targets: Array<{ name: string; dinerCount: number; amount: number }>
  }) => Promise<void>
  onSplitEqual: (payload: { sourceAccountId: string; parts: number }) => Promise<void>
}

export function SplitAccountPanel({
  accounts,
  items,
  sourceAccountId,
  loading,
  onSourceChange,
  onSplitProducts,
  onSplitAmount,
  onSplitEqual,
}: SplitAccountPanelProps) {
  const [strategy, setStrategy] = useState<SplitStrategy>('BY_PRODUCTS')
  const [stayItemIds, setStayItemIds] = useState<string[]>([])
  const [newName, setNewName] = useState('Cuenta 2')
  const [amount, setAmount] = useState(0)
  const [parts, setParts] = useState(2)
  const [over, setOver] = useState<string | null>(null)

  const sourceItems = useMemo(
    () => items.filter((item) => item.accountId === sourceAccountId && item.status !== 'CANCELLED' && item.status !== 'DRAFT'),
    [items, sourceAccountId],
  )

  function onDragStart(event: DragEvent<HTMLElement>, itemId: string) {
    event.dataTransfer.setData('text/plain', itemId)
  }

  function onDrop(bucket: 'A' | 'B') {
    return (event: DragEvent<HTMLElement>) => {
      event.preventDefault()
      const itemId = event.dataTransfer.getData('text/plain')
      setOver(null)
      if (!itemId) {
        return
      }
      if (bucket === 'A') {
        setStayItemIds((current) => (current.includes(itemId) ? current : [...current, itemId]))
      } else {
        setStayItemIds((current) => current.filter((id) => id !== itemId))
      }
    }
  }

  function discardDraft() {
    setStayItemIds([])
    setNewName('Cuenta 2')
    setAmount(0)
    setParts(2)
    setOver(null)
  }

  return (
    <div>
      <div className="tables-filters">
        {(
          [
            ['BY_PRODUCTS', 'Por productos'],
            ['BY_AMOUNT', 'Por monto'],
            ['EQUAL_PARTS', 'Partes iguales'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={`tables-filter${strategy === key ? ' tables-filter--active' : ''}`}
            onClick={() => setStrategy(key)}
          >
            {label}
          </button>
        ))}
      </div>

      <Select
        label="Cuenta original"
        value={sourceAccountId}
        onChange={(event) => onSourceChange(event.target.value)}
        options={accounts
          .filter((account) => account.status !== 'PAID' && account.status !== 'CANCELLED')
          .map((account) => ({ value: account.id, label: `${account.name} · ${formatCurrency(account.total)}` }))}
      />

      {strategy === 'BY_PRODUCTS' ? (
        <div className="tables-split" style={{ marginTop: '1rem' }}>
          <section>
            <h3 className="tables-panel__title">Productos de la cuenta</h3>
            <p className="tables-card__meta">Arrastra aquí para revisar; todo producto que no marques como “Se queda” pasará a la nueva cuenta.</p>
            {sourceItems.map((item) => (
              <article
                key={item.id}
                className="tables-command"
                draggable
                onDragStart={(event) => onDragStart(event, item.id)}
              >
                {item.quantity}× {item.productName} · {formatCurrency(item.lineTotal)}
              </article>
            ))}
          </section>
          <section
            className={`tables-drop${over === 'A' ? ' tables-drop--over' : ''}`}
            onDragOver={(event) => {
              event.preventDefault()
              setOver('A')
            }}
            onDragLeave={() => setOver(null)}
            onDrop={onDrop('A')}
          >
            <h3 className="tables-panel__title">Se quedan aquí</h3>
            {sourceItems
              .filter((item) => stayItemIds.includes(item.id))
              .map((item) => (
                <p key={item.id}>
                  {item.quantity}× {item.productName}
                </p>
              ))}
          </section>
          <section
            className={`tables-drop${over === 'B' ? ' tables-drop--over' : ''}`}
            onDragOver={(event) => {
              event.preventDefault()
              setOver('B')
            }}
            onDragLeave={() => setOver(null)}
            onDrop={onDrop('B')}
          >
            <h3 className="tables-panel__title">Nueva cuenta</h3>
            <Input label="Nombre" value={newName} onChange={(event) => setNewName(event.target.value)} />
            {sourceItems
              .filter((item) => !stayItemIds.includes(item.id))
              .map((item) => (
                <p key={item.id}>
                  {item.quantity}× {item.productName}
                </p>
              ))}
          </section>
        </div>
      ) : null}

      {strategy === 'BY_AMOUNT' ? (
        <div className="auth-form" style={{ marginTop: '1rem' }}>
          <Input label="Nombre de la nueva cuenta" value={newName} onChange={(event) => setNewName(event.target.value)} />
          <Input
            label="Monto a separar"
            type="number"
            min={0}
            step="0.1"
            value={amount}
            onChange={(event) => setAmount(Number(event.target.value))}
          />
        </div>
      ) : null}

      {strategy === 'EQUAL_PARTS' ? (
        <div className="auth-form" style={{ marginTop: '1rem' }}>
          <Input
            label="Número de partes"
            type="number"
            min={2}
            value={parts}
            onChange={(event) => setParts(Number(event.target.value))}
          />
        </div>
      ) : null}

      <div className="tables-split__actions">
        <Button
          loading={loading}
          onClick={() => {
            if (strategy === 'BY_PRODUCTS') {
              const movingItemIds = newAccountProductIds(sourceItems.map((item) => item.id), stayItemIds)
              void onSplitProducts({
                sourceAccountId,
                targets: [
                  {
                    name: newName,
                    dinerCount: 1,
                    allocations: movingItemIds.map((orderItemId) => ({ orderItemId })),
                  },
                ],
              })
              return
            }
            if (strategy === 'BY_AMOUNT') {
              void onSplitAmount({
                sourceAccountId,
                targets: [{ name: newName, dinerCount: 1, amount: money(amount) }],
              })
              return
            }
            void onSplitEqual({ sourceAccountId, parts })
          }}
        >
          Aplicar división
        </Button>
        <Button variant="secondary" disabled={loading} onClick={discardDraft}>
          Descartar cambios
        </Button>
      </div>
      <p className="tables-card__meta" style={{ marginTop: '0.75rem' }}>
        La arquitectura permite dividir el valor de un mismo producto entre cuentas (account_item_allocation), sin duplicar el ítem de comanda.
      </p>
    </div>
  )
}
