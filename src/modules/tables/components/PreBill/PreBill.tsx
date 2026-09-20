import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Button, Modal } from '@/design-system'
import { queryKeys } from '@/constants/queryKeys'
import { tablePaymentPath } from '@/constants/routes'
import { settingsService } from '@/modules/settings/services/settings.service'
import type { PreBill } from '@/modules/tables/types'
import { formatCurrency } from '@/utils/formatCurrency'
import { appConfig } from '@/config/app.config'
import { Printer, Receipt, Wallet } from 'lucide-react'
import '@/styles/tables.css'

interface PreBillModalProps {
  bill: PreBill | null
  tableId: string
  onClose: () => void
}

function formatMoney(amount: number): string {
  return formatCurrency(Number.isFinite(amount) ? amount : 0)
}

function formatQuantity(quantity: number): string {
  if (!Number.isFinite(quantity)) return '0'
  return Number.isInteger(quantity) ? String(quantity) : String(quantity)
}

function ticketDate(value: string): string {
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return '—'
  return new Intl.DateTimeFormat(appConfig.defaultLocale, {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
  }).format(date)
}

function ticketTime(value: string): string {
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return '—'
  return new Intl.DateTimeFormat(appConfig.defaultLocale, {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  }).format(date)
}

export function PreBillModal({ bill, tableId, onClose }: PreBillModalProps) {
  const navigate = useNavigate()
  const restaurantQuery = useQuery({
    queryKey: queryKeys.settings.restaurant,
    queryFn: settingsService.getRestaurant,
    enabled: Boolean(bill),
  })

  const restaurant = restaurantQuery.data
  const amountDue = bill ? (bill.pendingBalance > 0 ? bill.pendingBalance : bill.total) : 0

  return (
    <Modal
      open={Boolean(bill)}
      onClose={onClose}
      className="tables-prebill-modal"
      size="md"
      title={
        <>
          <span className="tables-prebill__title-icon" aria-hidden>
            <Receipt size={18} />
          </span>
          Pre-cuenta / Ticket de Consumo
        </>
      }
      footer={
        bill ? (
          <div className="tables-prebill__actions">
            <Button variant="secondary" className="tables-prebill__print" onClick={() => window.print()}>
              <Printer size={16} aria-hidden />
              Imprimir Ticket
            </Button>
            <Button
              className="tables-prebill__charge"
              onClick={() => {
                onClose()
                void navigate(tablePaymentPath(tableId))
              }}
            >
              <Wallet size={16} aria-hidden />
              Ir a Cobrar en Caja
            </Button>
          </div>
        ) : null
      }
    >
      {bill ? (
        <article className="tables-prebill-paper">
          <header className="tables-prebill-paper__brand">
            <p className="tables-prebill-paper__commercial">
              {restaurant?.commercialName || appConfig.appName}
            </p>
            {restaurant?.legalName ? <p className="tables-prebill-paper__legal">{restaurant.legalName}</p> : null}
            {restaurant?.taxId ? <p className="tables-prebill-paper__legal">RUC: {restaurant.taxId}</p> : null}
            {restaurant?.address ? <p className="tables-prebill-paper__legal">{restaurant.address}</p> : null}
            <p className="tables-prebill-paper__disclaimer">*** PRE-CUENTA (NO VÁLIDO COMO COMPROBANTE) ***</p>
          </header>

          <div className="tables-prebill-paper__meta">
            <p>
              <span>Mesa:</span> <strong>{bill.tableCode || '—'}</strong>
            </p>
            <p className="tables-prebill-paper__meta-end">
              <span>Cuenta:</span> <strong>{bill.accountName || '—'}</strong>
            </p>
            <p>
              <span>Fecha:</span> {ticketDate(bill.generatedAt)}
            </p>
            <p className="tables-prebill-paper__meta-end">
              <span>Hora:</span> {ticketTime(bill.generatedAt)}
            </p>
          </div>

          <ul className="tables-prebill-paper__items">
            {bill.items.map((item) => (
              <li className="tables-prebill-paper__line" key={item.orderItemId}>
                <div>
                  <p>
                    {formatQuantity(item.quantity)}x {item.name}
                  </p>
                  {item.modifiers.length > 0 ? (
                    <p className="tables-prebill-paper__mods">{item.modifiers.join(', ')}</p>
                  ) : null}
                </div>
                <span>{formatMoney(item.lineTotal)}</span>
              </li>
            ))}
          </ul>

          {bill.serviceCharge > 0 ? (
            <div className="tables-prebill-paper__line tables-prebill-paper__muted">
              <span>Servicio ({bill.serviceChargePercent}%)</span>
              <span>{formatMoney(bill.serviceCharge)}</span>
            </div>
          ) : null}

          <div className="tables-prebill-paper__line tables-prebill-paper__total">
            <strong>TOTAL A PAGAR:</strong>
            <strong>{formatMoney(amountDue)}</strong>
          </div>

          <p className="tables-prebill-paper__thanks">¡Gracias por su preferencia!</p>
        </article>
      ) : null}
    </Modal>
  )
}
