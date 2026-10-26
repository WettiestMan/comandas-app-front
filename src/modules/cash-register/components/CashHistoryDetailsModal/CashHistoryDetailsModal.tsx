import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button, Modal, Table } from '@/design-system'
import { cashRegisterService } from '@/modules/cash-register/services/cash-register.service'
import type { CashSessionSale, CashSessionWithUsername } from '@/modules/cash-register/types/cash-register.types'
import { formatCurrency } from '@/utils/formatCurrency'
import { getErrorMessage } from '@/utils/errorHandler'

const PAGE_SIZE = 10

interface CashHistoryDetailsModalProps {
  open: boolean
  session: CashSessionWithUsername
  onClose: () => void
}

function handlePrint(): void {
}

function formatDateTime(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' })
}

export function CashHistoryDetailsModal({ open, session, onClose }: CashHistoryDetailsModalProps) {
  const paginationKey = `${session.id}:${open}`
  const [pagination, setPagination] = useState({ key: paginationKey, page: 1 })
  const page = pagination.key === paginationKey ? pagination.page : 1
  const cashSessionWithSales = useQuery({
    queryKey: ['cash-register', 'session-with-sales', session.id],
    queryFn: () => cashRegisterService.one(session.id),
    enabled: open,
  })

  const sales = cashSessionWithSales.data?.sales ?? []
  const totalPages = Math.max(1, Math.ceil(sales.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pageSales = sales.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const columns = [
    {
      key: 'saleNumber',
      header: 'Venta',
      render: (sale: CashSessionSale) => <strong>{sale.saleNumber || sale.id}</strong>,
    },
    {
      key: 'total',
      header: 'Total',
      render: (sale: CashSessionSale) => formatCurrency(sale.total),
    },
    {
      key: 'createdAt',
      header: 'Fecha / hora',
      render: (sale: CashSessionSale) => formatDateTime(sale.createdAt),
    },
    {
      key: 'payments',
      header: 'Pagos',
      render: (sale: CashSessionSale) => (
        <div className="cash-history-details__payments">
          {sale.payments.map((payment) => (
            <span key={payment.id}>
              {payment.paymentMethod.name}: {formatCurrency(payment.amount)}
              {payment.receivedAmount !== payment.amount
                ? ` · Recibido ${formatCurrency(payment.receivedAmount)}`
                : ''}
              {payment.changeAmount > 0 ? ` · Vuelto ${formatCurrency(payment.changeAmount)}` : ''}
            </span>
          ))}
        </div>
      ),
    },
  ]

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Detalles de la sesión de caja"
      description={`Detalles de la sesión de caja del cajero ${session.username}.`}
      size="lg"
      footer={
        <>
          <Button
            variant="primary"
            onClick={() => {
              if (cashSessionWithSales.data) handlePrint()
            }}
            disabled={!cashSessionWithSales.data}
          >
            Imprimir
          </Button>
          <Button variant="secondary" onClick={onClose}>
            Cerrar
          </Button>
        </>
      }
    >
      <div className="cash-history-details">
        <dl className="cash-history-details__summary">
          <div>
            <dt>Monto inicial</dt>
            <dd>{formatCurrency(session.openingAmount)}</dd>
          </div>
          <div>
            <dt>Monto reportado</dt>
            <dd>{session.countedAmount === null ? '—' : formatCurrency(session.countedAmount)}</dd>
          </div>
          <div>
            <dt>Monto esperado</dt>
            <dd>{session.expectedAmount === null ? '—' : formatCurrency(session.expectedAmount)}</dd>
          </div>
          <div>
            <dt>Discrepancia</dt>
            <dd>{session.discrepancy === null ? '—' : formatCurrency(session.discrepancy)}</dd>
          </div>
        </dl>

        {cashSessionWithSales.isError ? (
          <p className="cash-feedback cash-feedback--error" role="alert">
            {getErrorMessage(cashSessionWithSales.error)}
            <Button size="sm" variant="secondary" onClick={() => void cashSessionWithSales.refetch()}>
              Reintentar
            </Button>
          </p>
        ) : null}

        <Table
          columns={columns}
          data={pageSales}
          getRowId={(sale) => sale.id}
          isLoading={cashSessionWithSales.isLoading}
          emptyTitle="Sin ventas en este turno"
          emptyDescription="No se registraron ventas durante la duración de este turno."
        />

        {sales.length > 0 ? (
          <div className="cash-history-details__pager">
            <span>
              Mostrando {(currentPage - 1) * PAGE_SIZE + 1}–
              {Math.min(currentPage * PAGE_SIZE, sales.length)} de {sales.length} venta
              {sales.length === 1 ? '' : 's'}
            </span>
            <div>
              <Button
                variant="secondary"
                size="sm"
                disabled={currentPage <= 1}
                onClick={() => setPagination({ key: paginationKey, page: Math.max(1, currentPage - 1) })}
              >
                Anterior
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={currentPage >= totalPages}
                onClick={() => setPagination({ key: paginationKey, page: Math.min(totalPages, currentPage + 1) })}
              >
                Siguiente
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </Modal>
  )
}
