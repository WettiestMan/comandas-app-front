import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Banknote, Calculator, CheckCircle2, LockKeyhole, WalletCards } from 'lucide-react'
import { Badge, Button, Can, Input, PageHeader, Spinner } from '@/design-system'
import { queryKeys } from '@/constants/queryKeys'
import { cashRegisterService } from '@/modules/cash-register/services/cash-register.service'
import { useLogout } from '@/modules/auth/hooks/useLogout'
import { formatCurrency } from '@/utils/formatCurrency'
import { getErrorMessage } from '@/utils/errorHandler'
import '@/styles/cash-register.css'
import { PERMISSIONS } from '@/constants/permissions'
import { CashHistory } from '../components/CashHistory'

type CashFeedback = {
  message: string
  type: 'success' | 'error'
}

function readAmount(value: string): number {
  const amount = Number(value.replace(',', '.'))
  return Number.isFinite(amount) ? amount : 0
}

export function CashRegisterPage() {
  const queryClient = useQueryClient()
  const { logout } = useLogout()
  const [openingInput, setOpeningInput] = useState('100.00')
  const [counted, setCounted] = useState<Record<string, string>>({ CASH: '' })
  const [closing, setClosing] = useState(false)
  const [feedback, setFeedback] = useState<CashFeedback | null>(null)

  const currentQuery = useQuery({ queryKey: queryKeys.cashRegister.current, queryFn: cashRegisterService.current })
  const summaryQuery = useQuery({
    queryKey: [...queryKeys.cashRegister.current, 'closing-summary'],
    queryFn: cashRegisterService.closingSummary,
    enabled: closing && Boolean(currentQuery.data),
  })
  const openMutation = useMutation({
    mutationFn: cashRegisterService.open,
    onSuccess: async () => {
      setFeedback({ message: 'Turno iniciado. El módulo de ventas ya está habilitado.', type: 'success' })
      await queryClient.invalidateQueries({ queryKey: queryKeys.cashRegister.current })
    },
    onError: (error) => setFeedback({ message: getErrorMessage(error), type: 'error' }),
  })
  const closeMutation = useMutation({
    mutationFn: cashRegisterService.close,
    onSuccess: () => logout(),
    onError: (error) => setFeedback({ message: getErrorMessage(error), type: 'error' }),
  })

  const session = currentQuery.data
  const summary = summaryQuery.data
  const methodCodes = [...new Set(['CASH', ...Object.keys(summary?.paymentSummary ?? {})])]
  const countedTotal = methodCodes.reduce((total, code) => total + readAmount(counted[code] ?? ''), 0)
  const discrepancy = countedTotal - (summary?.expectedAmount ?? 0)

  if (currentQuery.isLoading) return <Spinner size="md" label="Consultando turno de caja" />

  return (
    <section className="cash-page">
      <PageHeader title="Caja" description="Apertura de turno, cobros y arqueo de cierre." />
      {feedback ? <p className={`cash-feedback cash-feedback--${feedback.type}`}>{feedback.message}</p> : null}

        {!session ? (
          <div className="cash-card cash-card--opening">
            <div className="cash-card__icon"><LockKeyhole size={24} /></div>
            <div>
              <Badge variant="warning">Ventas bloqueadas</Badge>
              <h2>Inicia tu turno</h2>
              <p>Registra el fondo inicial para habilitar los cobros y calcular el cuadre al cierre.</p>
            </div>
            <Input label="Monto de apertura" inputMode="decimal" value={openingInput} onChange={(event) => setOpeningInput(event.target.value)} leadingIcon={<span>S/</span>} />
            <Button size="lg" loading={openMutation.isPending} disabled={readAmount(openingInput) < 0 || openMutation.isPending} onClick={() => openMutation.mutate(readAmount(openingInput))}>
              <Banknote size={18} /> Abrir caja
            </Button>
          </div>
        ) : (
          <div className="cash-page">
            <div className="cash-status-grid">
              <article className="cash-stat"><span>Estado</span><strong><CheckCircle2 size={18} /> Turno abierto</strong></article>
              <article className="cash-stat"><span>Fondo inicial</span><strong>{formatCurrency(session.openingAmount)}</strong></article>
              <article className="cash-stat"><span>Hora de apertura</span><strong>{new Date(session.openedAt).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}</strong></article>
            </div>

            {!closing ? (
              <div className="cash-card cash-card--active">
                <WalletCards size={28} />
                <div><h2>Caja lista para vender</h2><p>Los pagos simples y mixtos están habilitados. Al terminar, inicia el arqueo.</p></div>
                <Button variant="secondary" onClick={() => setClosing(true)}>Cerrar caja</Button>
              </div>
            ) : summaryQuery.isLoading || !summary ? (
              <Spinner size="md" label="Preparando arqueo" />
            ) : (
              <div className="cash-closing">
                <div className="cash-card">
                  <div className="cash-card__heading"><div><Calculator size={22} /><h2>Arqueo de caja</h2></div><Badge variant="info">Ventas bloqueadas durante el cierre</Badge></div>
                  <div className="cash-summary">
                    <div><span>Monto inicial</span><strong>{formatCurrency(session.openingAmount)}</strong></div>
                    <div><span>Ventas registradas</span><strong>{formatCurrency(summary.salesTotal)}</strong></div>
                    <div className="cash-summary__total"><span>Total teórico</span><strong>{formatCurrency(summary.expectedAmount)}</strong></div>
                  </div>
                </div>
                <div className="cash-card">
                  <h2>Montos contados</h2>
                  <div className="cash-count-grid">
                    {methodCodes.map((code) => <Input key={code} label={code === 'CASH' ? 'Efectivo total en caja' : code} inputMode="decimal" value={counted[code] ?? ''} placeholder="0.00" onChange={(event) => setCounted((current) => ({ ...current, [code]: event.target.value }))} />)}
                  </div>
                  <div className={`cash-result ${discrepancy === 0 ? 'cash-result--balanced' : discrepancy < 0 ? 'cash-result--short' : 'cash-result--over'}`}>
                    <span>{discrepancy === 0 ? 'Caja cuadrada' : discrepancy < 0 ? 'Faltante' : 'Sobrante'}</span><strong>{formatCurrency(Math.abs(discrepancy))}</strong>
                  </div>
                  <div className="cash-actions">
                    <Button variant="ghost" onClick={() => setClosing(false)}>Volver</Button>
                    <Button loading={closeMutation.isPending} disabled={countedTotal <= 0 || closeMutation.isPending} onClick={() => closeMutation.mutate(Object.fromEntries(methodCodes.map((code) => [code, readAmount(counted[code] ?? '')])))}>Confirmar y cerrar turno</Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
        {!closing && (
          <Can allOf={Object.values(PERMISSIONS)}>
            <CashHistory />
          </Can>
        )}
    </section>
  )
}
