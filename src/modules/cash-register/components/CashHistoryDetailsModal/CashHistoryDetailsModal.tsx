import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button, Modal, Table } from '@/design-system'
import { cashRegisterService } from '@/modules/cash-register/services/cash-register.service'
import type { CashSessionSale, CashSessionWithUsername } from '@/modules/cash-register/types/cash-register.types'
import { formatCurrency } from '@/utils/formatCurrency'
import { getErrorMessage } from '@/utils/errorHandler'
import { Printer } from 'lucide-react'

const PAGE_SIZE = 10

interface CashHistoryDetailsModalProps {
  open: boolean
  session: CashSessionWithUsername
  onClose: () => void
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
            onClick={() => window.print()}
            disabled={!cashSessionWithSales.data}
          >
            <Printer size={16} aria-hidden />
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
      {cashSessionWithSales.data ? (
        <article className="cash-history-print" aria-label="Reporte imprimible de sesión de caja">
          <header className="cash-history-print__header">
            <div>
              <p className="cash-history-print__eyebrow">Reporte de caja</p>
              <h1>Sesión de caja</h1>
              <p>Cajero: {cashSessionWithSales.data.username}</p>
            </div>
            <dl>
              <div>
                <dt>Sesión</dt>
                <dd>{cashSessionWithSales.data.id}</dd>
              </div>
              <div>
                <dt>Estado</dt>
                <dd>{cashSessionWithSales.data.status}</dd>
              </div>
            </dl>
          </header>

          <section className="cash-history-print__section">
            <h2>Resumen del turno</h2>
            <dl className="cash-history-print__summary">
              <div>
                <dt>Fondo inicial</dt>
                <dd>{formatCurrency(cashSessionWithSales.data.openingAmount)}</dd>
              </div>
              <div>
                <dt>Monto esperado</dt>
                <dd>
                  {cashSessionWithSales.data.expectedAmount === null
                    ? '—'
                    : formatCurrency(cashSessionWithSales.data.expectedAmount)}
                </dd>
              </div>
              <div>
                <dt>Monto contado</dt>
                <dd>
                  {cashSessionWithSales.data.countedAmount === null
                    ? '—'
                    : formatCurrency(cashSessionWithSales.data.countedAmount)}
                </dd>
              </div>
              <div>
                <dt>Diferencia</dt>
                <dd>
                  {cashSessionWithSales.data.discrepancy === null
                    ? '—'
                    : formatCurrency(cashSessionWithSales.data.discrepancy)}
                </dd>
              </div>
              <div>
                <dt>Apertura</dt>
                <dd>{formatDateTime(cashSessionWithSales.data.openedAt)}</dd>
              </div>
              <div>
                <dt>Cierre</dt>
                <dd>
                  {cashSessionWithSales.data.closedAt
                    ? formatDateTime(cashSessionWithSales.data.closedAt)
                    : '—'}
                </dd>
              </div>
            </dl>
          </section>

          <section className="cash-history-print__section">
            <h2>Montos por medio de pago</h2>
            <dl className="cash-history-print__amounts">
              {Object.entries(cashSessionWithSales.data.paymentSummary).map(([method, amount]) => (
                <div key={`payment-${method}`}>
                  <dt>{method}</dt>
                  <dd>{formatCurrency(amount)}</dd>
                </div>
              ))}
              {Object.keys(cashSessionWithSales.data.paymentSummary).length === 0 ? (
                <p>Sin montos registrados.</p>
              ) : null}
            </dl>
          </section>

          <section className="cash-history-print__section">
            <h2>Arqueo contado</h2>
            <dl className="cash-history-print__amounts">
              {Object.entries(cashSessionWithSales.data.countedBreakdown).map(([method, amount]) => (
                <div key={`counted-${method}`}>
                  <dt>{method}</dt>
                  <dd>{formatCurrency(amount)}</dd>
                </div>
              ))}
              {Object.keys(cashSessionWithSales.data.countedBreakdown).length === 0 ? (
                <p>Sin montos registrados.</p>
              ) : null}
            </dl>
          </section>

          <section className="cash-history-print__section">
            <h2>Ventas ({cashSessionWithSales.data.sales.length})</h2>
            {cashSessionWithSales.data.sales.length === 0 ? (
              <p>Sin ventas registradas en este turno.</p>
            ) : (
              <div className="cash-history-print__sales">
                {cashSessionWithSales.data.sales.map((sale) => (
                  <section className="cash-history-print__sale" key={sale.id}>
                    <header>
                      <div>
                        <h3>Venta {sale.saleNumber || sale.id}</h3>
                        <p>{formatDateTime(sale.createdAt)} · {sale.status}</p>
                      </div>
                      <strong>{formatCurrency(sale.total)}</strong>
                    </header>
                    <dl className="cash-history-print__sale-meta">
                      <div>
                        <dt>ID de venta</dt>
                        <dd>{sale.id}</dd>
                      </div>
                      <div>
                        <dt>Cuenta</dt>
                        <dd>{sale.accountId}</dd>
                      </div>
                      <div>
                        <dt>Sesión de mesa</dt>
                        <dd>{sale.tableSessionId}</dd>
                      </div>
                      <div>
                        <dt>Usuario</dt>
                        <dd>{sale.userId}</dd>
                      </div>
                      <div>
                        <dt>Comprobante</dt>
                        <dd>{sale.receiptType || '—'}</dd>
                      </div>
                      <div>
                        <dt>Emitido</dt>
                        <dd>{sale.issuedAt ? formatDateTime(sale.issuedAt) : '—'}</dd>
                      </div>
                      <div>
                        <dt>Cerrado</dt>
                        <dd>{formatDateTime(sale.closedAt)}</dd>
                      </div>
                      <div>
                        <dt>Actualizado</dt>
                        <dd>{formatDateTime(sale.updatedAt)}</dd>
                      </div>
                      <div>
                        <dt>Subtotal</dt>
                        <dd>{formatCurrency(sale.subtotal)}</dd>
                      </div>
                      <div>
                        <dt>Impuesto</dt>
                        <dd>{formatCurrency(sale.taxAmount)}</dd>
                      </div>
                      <div>
                        <dt>Descuento</dt>
                        <dd>
                          {formatCurrency(sale.discountAmount)}
                          {sale.discountReason ? ` · ${sale.discountReason}` : ''}
                        </dd>
                      </div>
                      {sale.notes ? (
                        <div>
                          <dt>Notas</dt>
                          <dd>{sale.notes}</dd>
                        </div>
                      ) : null}
                    </dl>
                    <h4>Pagos</h4>
                    {sale.payments.length > 0 ? (
                      <ul className="cash-history-print__payments">
                        {sale.payments.map((payment) => (
                          <li key={payment.id}>
                            <div>
                              <strong>{payment.paymentMethod.name} ({payment.paymentMethod.code})</strong>
                              <span>ID de pago: {payment.id}</span>
                              <span>{formatDateTime(payment.createdAt)}</span>
                              {payment.reference ? <span>Referencia: {payment.reference}</span> : null}
                              {payment.notes ? <span>Nota: {payment.notes}</span> : null}
                            </div>
                            <dl>
                              <div>
                                <dt>Aplicado</dt>
                                <dd>{formatCurrency(payment.amount)}</dd>
                              </div>
                              <div>
                                <dt>Recibido</dt>
                                <dd>{formatCurrency(payment.receivedAmount)}</dd>
                              </div>
                              <div>
                                <dt>Vuelto</dt>
                                <dd>{formatCurrency(payment.changeAmount)}</dd>
                              </div>
                            </dl>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p>Sin pagos registrados.</p>
                    )}
                  </section>
                ))}
              </div>
            )}
          </section>
        </article>
      ) : null}
    </Modal>
  )
}
