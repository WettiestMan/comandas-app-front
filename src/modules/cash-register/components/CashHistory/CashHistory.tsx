import { useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Button, Checkbox, Input, Select, Table } from '@/design-system'
import { queryKeys } from '@/constants/queryKeys'
import { cashRegisterService } from '@/modules/cash-register/services/cash-register.service'
import { type ClosedCashSessionsRequest, type CashSessionWithUsername } from '@/modules/cash-register/types/cash-register.types'
import { settingsService } from '@/modules/settings/services/settings.service'
import { formatCurrency } from '@/utils/formatCurrency'
import { getErrorMessage } from '@/utils/errorHandler'
import { CashHistoryDetailsModal } from '../CashHistoryDetailsModal/CashHistoryDetailsModal'

const PAGE_SIZE = 10

async function fetchAllUsers() {
    const firstPage = await settingsService.listUsers({ page: 1, pageSize: 100, sortBy: 'name' })
    const remainingPages = await Promise.all(
        Array.from({ length: firstPage.totalPages - 1 }, (_, index) =>
            settingsService.listUsers({
                page: index + 2,
                pageSize: firstPage.pageSize,
                sortBy: 'name',
            })
        )
    )

    return [firstPage, ...remainingPages].flatMap((page) => page.items)
}

export function CashHistory() {
    const [params, setParams] = useState<ClosedCashSessionsRequest>({ page: 1, per_page: PAGE_SIZE})
    const [selected, setSelected] = useState<CashSessionWithUsername | null>(null);

    const users = useQuery({
        queryKey: queryKeys.settings.users,
        queryFn: fetchAllUsers,
    })

    const closedSessions = useQuery({
        queryKey: [
            ...queryKeys.cashRegister.closedSessions(
                params.page ?? 1,
                params.per_page ?? PAGE_SIZE
            ),
            params.from ?? '',
            params.to ?? '',
            params.cashier_id ?? '',
            params.differences_only ?? false,
        ],
        queryFn: () => cashRegisterService.closedSessions(params),
        placeholderData: keepPreviousData,
    })
    
    const sessions = closedSessions.data?.data ?? []
    const pagination = closedSessions.data?.meta

    const columns = [
        { key: 'username', header: 'Cajero', render: (session: CashSessionWithUsername) => session.username },
        { key: 'closedAt',
            header: 'Fecha / Hora',
            render: (session: CashSessionWithUsername) => {
                const closedAt = session.closedAt;
                if (closedAt) {
                    const closedDate = new Date(closedAt);
                    if (Number.isNaN(closedDate.getTime())) {
                        return closedAt;
                    }

                    return (
                        <div className="flex flex-row gap">
                            <strong>
                                {closedDate.toLocaleDateString('es-PE', {
                                    dateStyle: 'short'
                                })}
                            </strong>
                            <p>
                                {closedDate.toLocaleTimeString('es-PE', {
                                    timeStyle: 'short'
                                })}
                            </p>
                        </div>
                    )
                }

                return '-'
            }
        },
        {
            key: 'openingAmount',
            header: 'Fondo inicial',
            render: (session: CashSessionWithUsername) => formatCurrency(session.openingAmount)
        },
        {
            key: 'expectedAmount',
            header: 'Monto esperado',
            render: (session: CashSessionWithUsername) =>
                session.expectedAmount === null ? '—' : formatCurrency(session.expectedAmount)
        },
        {
            key: 'countedAmount',
            header: 'Monto contado',
            render: (session: CashSessionWithUsername) =>
                session.countedAmount === null ? '—' : formatCurrency(session.countedAmount)
        },
        {
            key: 'discrepancy',
            header: 'Diferencia',
            render: (session: CashSessionWithUsername) =>
                session.discrepancy === null ? '—' : formatCurrency(session.discrepancy)
        },
    ]

    return (
        <section className="cash-history">
            <div className="cash-history__content">
                <h3>Historial de caja</h3>
                <p>Turnos cerrados en las últimas jornadas operativas</p>
                {closedSessions.isError ? (
                    <p className="cash-feedback cash-feedback--error">{getErrorMessage(closedSessions.error)}</p>
                ) : null}
                {users.isError ? (
                    <p className="cash-feedback cash-feedback--error">{getErrorMessage(users.error)}</p>
                ) : null}
                <div className="cash-history__filters">
                    <Input
                        label="Desde"
                        type="date"
                        value={params.from ?? ''}
                        onChange={(event) => 
                            setParams((current) => ({
                                ...current,
                                from: event.target.value || undefined,
                                page: 1,
                            }))
                        }
                    />
                    <Input
                        label="Hasta"
                        type="date"
                        value={params.to ?? ''}
                        onChange={(event) => 
                            setParams((current) => ({
                                ...current,
                                to: event.target.value || undefined,
                                page: 1,
                            }))
                        }
                    />
                    <Select
                        label="Cajero"
                        value={params.cashier_id?.toString() ?? ''}
                        disabled={users.isLoading || users.isError}
                        options={[
                            { value: '', label: 'Todos los cajeros' },
                            ...(users.data ?? []).map((user) => ({
                                value: user.id,
                                label: user.name,
                            })),
                        ]}
                        onChange={(event) =>
                            setParams((current) => ({
                                ...current,
                                cashier_id: event.target.value || undefined,
                                page: 1,
                            }))
                        }
                    />
                    <Checkbox
                        label="Mostrar solo cajas con diferencias"
                        checked={params.differences_only ?? false}
                        onChange={(event) =>
                            setParams((current) => ({
                                ...current,
                                differences_only: event.target.checked,
                                page: 1,
                            }))
                        }
                    />
                </div>
                <Table
                    columns={columns}
                    data={sessions}
                    getRowId={(session) => session.id}
                    isLoading={closedSessions.isLoading}
                    emptyTitle="Sin turnos cerrados"
                    emptyDescription="Los turnos finalizados aparecerán aquí."
                    onRowClick={(session) => setSelected(session)}
                />
                {pagination && pagination.total > 0 ? (
                    <div className="cash-history__pager">
                        <span>
                            Página {pagination.currentPage} de {pagination.lastPage} · {pagination.total} registro{pagination.total === 1 ? '' : 's'}
                        </span>
                        <div>
                            <Button
                                variant="secondary"
                                size="sm"
                                disabled={closedSessions.isFetching || pagination.currentPage <= 1}
                                onClick={() =>
                                    setParams((current) => ({
                                        ...current,
                                        page: Math.max(1, (current.page ?? 1) - 1),
                                    }))
                                }
                            >
                                Anterior
                            </Button>
                            <Button
                                variant="secondary"
                                size="sm"
                                disabled={closedSessions.isFetching || pagination.currentPage >= pagination.lastPage}
                                onClick={() =>
                                    setParams((current) => ({
                                        ...current,
                                        page: Math.min(pagination.lastPage, (current.page ?? 1) + 1),
                                    }))
                                }
                            >
                                Siguiente
                            </Button>
                        </div>
                    </div>
                ) : null}
            </div>
            {selected && (<CashHistoryDetailsModal
                open={!!selected}
                session={selected}
                onClose={() => setSelected(null)}
            />)}
        </section>
    )
}