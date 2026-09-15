import { Button, Modal } from '@/design-system'
import type { PreBill } from '@/modules/tables/types'
import { formatCurrency } from '@/utils/formatCurrency'
import { formatTime } from '@/utils/formatTime'

interface PreBillModalProps {
  bill: PreBill | null
  onClose: () => void
}

export function PreBillModal({ bill, onClose }: PreBillModalProps) {
  return (
    <Modal
      open={Boolean(bill)}
      onClose={onClose}
      title="Pre-cuenta"
      description="Documento informativo. No cierra la cuenta ni libera la mesa."
      size="lg"
      footer={
        <Button variant="secondary" onClick={onClose}>
          Cerrar
        </Button>
      }
    >
      {bill ? (
        <div className="tables-summary__rows">
          <div className="tables-summary__row">
            <span>{bill.tableCode}</span>
            <span>{bill.accountName}</span>
          </div>
          <div className="tables-summary__row">
            <span>{bill.dinerCount} personas</span>
            <span>{formatTime(bill.generatedAt)}</span>
          </div>
          {bill.items.map((item) => (
            <div className="tables-summary__row" key={item.orderItemId}>
              <span>
                {item.quantity}× {item.name}
                {item.modifiers.length > 0 ? ` (${item.modifiers.join(', ')})` : ''}
              </span>
              <span>{formatCurrency(item.lineTotal)}</span>
            </div>
          ))}
          <div className="tables-summary__row">
            <span>Subtotal</span>
            <span>{formatCurrency(bill.subtotal)}</span>
          </div>
          <div className="tables-summary__row">
            <span>IGV ({bill.taxPercent}%){bill.includeTaxInPrices ? ' incluido' : ''}</span>
            <span>{formatCurrency(bill.taxAmount)}</span>
          </div>
          {bill.serviceCharge > 0 ? (
            <div className="tables-summary__row">
              <span>Servicio ({bill.serviceChargePercent}%)</span>
              <span>{formatCurrency(bill.serviceCharge)}</span>
            </div>
          ) : null}
          <div className="tables-summary__row">
            <strong>Total</strong>
            <strong>{formatCurrency(bill.total)}</strong>
          </div>
        </div>
      ) : null}
    </Modal>
  )
}
