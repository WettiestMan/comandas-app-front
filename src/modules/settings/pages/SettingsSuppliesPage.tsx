import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Button, ConfirmDialog, Input, Modal, SearchInput, Select, Spinner, Table } from '@/design-system'
import { queryKeys } from '@/constants/queryKeys'
import { SettingsFeedback } from '@/modules/settings/components/SettingsFeedback'
import { SettingsPager } from '@/modules/settings/components/SettingsPager'
import { SettingsSection } from '@/modules/settings/components/SettingsSection'
import { useSettingsFeedback } from '@/modules/settings/hooks/useSettingsFeedback'
import { settingsResolver, supplySchema, warehouseSchema, type SupplyFormValues, type WarehouseFormValues } from '@/modules/settings/schemas/settings.schemas'
import { settingsService } from '@/modules/settings/services/settings.service'
import { formatCurrency } from '@/utils/formatCurrency'
import { getErrorMessage } from '@/utils/errorHandler'
import { SUPPLY_CATEGORIES, SUPPLY_UNITS, type Supply, type Warehouse } from '@/modules/settings/types/settings.types'

export function SettingsSuppliesPage() {
  const queryClient = useQueryClient()
  const { feedback, showSuccess, showError } = useSettingsFeedback()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [supplyEditor, setSupplyEditor] = useState<Supply | 'new' | null>(null)
  const [warehouseEditor, setWarehouseEditor] = useState<Warehouse | 'new' | null>(null)
  const [toDelete, setToDelete] = useState<Supply | null>(null)

  const warehousesQuery = useQuery({
    queryKey: queryKeys.settings.warehouses,
    queryFn: settingsService.listWarehouses,
  })

  const suppliesQuery = useQuery({
    queryKey: [...queryKeys.settings.supplies, search, page],
    queryFn: () => settingsService.listSupplies({ search, page, pageSize: 10, sortBy: 'name' }),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => settingsService.deleteSupply(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.settings.supplies })
      await queryClient.invalidateQueries({ queryKey: queryKeys.settings.warehouses })
      setToDelete(null)
      showSuccess('Insumo eliminado.')
    },
    onError: (error) => showError(getErrorMessage(error)),
  })

  const warehouses = warehousesQuery.data ?? []

  return (
    <div className="settings-stack">
      <SettingsFeedback feedback={feedback} />
      <SettingsSection
        title="Insumos y Almacenes"
        description="Unidades de medida, stock mínimo y almacenes multi-sede."
        actions={
          <Button onClick={() => setSupplyEditor('new')}>
            <Plus size={16} aria-hidden /> Nuevo Insumo
          </Button>
        }
      >
        <div className="settings-warehouse-grid" style={{ marginBottom: '1.25rem' }}>
          {warehousesQuery.isLoading ? <Spinner size="sm" label="Cargando almacenes" /> : null}
          {warehouses.map((warehouse) => (
            <button key={warehouse.id} type="button" className="settings-warehouse-card" onClick={() => setWarehouseEditor(warehouse)}>
              <strong>{warehouse.name}</strong>
              <p className="settings-muted">{warehouse.description}</p>
              <p className="settings-muted">
                Tipo: {warehouse.type} · {warehouse.itemCount} items
              </p>
            </button>
          ))}
          <button type="button" className="settings-warehouse-card" onClick={() => setWarehouseEditor('new')}>
            <Plus size={18} aria-hidden />
            <strong>Nuevo almacén</strong>
          </button>
        </div>

        <div className="settings-toolbar">
          <SearchInput
            label=""
            aria-label="Buscar insumo"
            placeholder="Buscar código o insumo"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
          />
        </div>

        <Table
          columns={[
            { key: 'code', header: 'Código', render: (row) => row.code },
            { key: 'name', header: 'Insumo', render: (row) => <strong>{row.name}</strong> },
            { key: 'category', header: 'Categoría', render: (row) => row.category },
            { key: 'unit', header: 'Unidad', render: (row) => row.unit },
            { key: 'stock', header: 'Stock actual', render: (row) => <span className="settings-stock">{row.currentStock.toFixed(2)}</span> },
            { key: 'min', header: 'Stock mín.', render: (row) => row.minStock.toFixed(2) },
            { key: 'cost', header: 'Costo prom.', render: (row) => <span className="settings-price">{formatCurrency(row.avgCost)}</span> },
            {
              key: 'actions',
              header: '',
              render: (row) => (
                <div className="settings-row-actions" onClick={(event) => event.stopPropagation()}>
                  <button type="button" className="settings-icon-button--ghost" aria-label={`Editar ${row.name}`} onClick={() => setSupplyEditor(row)}>
                    <Pencil size={16} />
                  </button>
                  <button type="button" className="settings-icon-button--ghost settings-icon-button--danger" aria-label={`Eliminar ${row.name}`} onClick={() => setToDelete(row)}>
                    <Trash2 size={16} />
                  </button>
                </div>
              ),
            },
          ]}
          data={suppliesQuery.data?.items ?? []}
          getRowId={(row) => row.id}
          isLoading={suppliesQuery.isLoading}
          emptyTitle="Sin insumos"
          emptyDescription="Registra el primer insumo del inventario."
          onRowClick={(row) => setSupplyEditor(row)}
        />
        <SettingsPager
          page={suppliesQuery.data?.page ?? 1}
          totalPages={suppliesQuery.data?.totalPages ?? 1}
          total={suppliesQuery.data?.total ?? 0}
          onPageChange={setPage}
        />
      </SettingsSection>

      <SupplyFormModal
        open={supplyEditor !== null}
        supply={supplyEditor === 'new' ? null : supplyEditor}
        warehouses={warehouses}
        onClose={() => setSupplyEditor(null)}
        onSaved={() => {
          void queryClient.invalidateQueries({ queryKey: queryKeys.settings.supplies })
          void queryClient.invalidateQueries({ queryKey: queryKeys.settings.warehouses })
          setSupplyEditor(null)
          showSuccess('Insumo guardado.')
        }}
      />

      <WarehouseModal
        open={warehouseEditor !== null}
        warehouse={warehouseEditor === 'new' ? null : warehouseEditor}
        onClose={() => setWarehouseEditor(null)}
        onSaved={() => {
          void queryClient.invalidateQueries({ queryKey: queryKeys.settings.warehouses })
          setWarehouseEditor(null)
          showSuccess('Almacén guardado.')
        }}
      />

      <ConfirmDialog
        open={toDelete !== null}
        title="Eliminar insumo"
        description={toDelete ? `¿Eliminar “${toDelete.name}”?` : undefined}
        confirmLabel="Eliminar"
        destructive
        isLoading={deleteMutation.isPending}
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          if (toDelete && !deleteMutation.isPending) deleteMutation.mutate(toDelete.id)
        }}
      />
    </div>
  )
}

function SupplyFormModal({
  open,
  supply,
  warehouses,
  onClose,
  onSaved,
}: {
  open: boolean
  supply: Supply | null
  warehouses: Warehouse[]
  onClose: () => void
  onSaved: () => void
}) {
  const form = useForm<SupplyFormValues>({
    resolver: settingsResolver<SupplyFormValues>(supplySchema),
    values: {
      code: supply?.code ?? '',
      name: supply?.name ?? '',
      category: supply?.category ?? 'Carnes y Aves',
      unit: supply?.unit ?? 'kg',
      currentStock: supply?.currentStock ?? 20,
      minStock: supply?.minStock ?? 5,
      avgCost: supply?.avgCost ?? 10,
      warehouseId: supply?.warehouseId ?? warehouses[0]?.id ?? '',
    },
  })
  const { applyFormErrors } = useSettingsFeedback()

  const mutation = useMutation({
    mutationFn: (values: SupplyFormValues) =>
      supply
        ? settingsService.updateSupply(supply.id, { ...values, unit: values.unit as Supply['unit'] })
        : settingsService.createSupply({ ...values, unit: values.unit as Supply['unit'] }),
    onSuccess: onSaved,
    onError: (error) => applyFormErrors(error, form.setError, 'No se pudo guardar el insumo.'),
  })

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Registrar Nuevo Insumo"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={mutation.isPending}>
            Cancelar
          </Button>
          <Button
            onClick={form.handleSubmit((values) => {
              if (!mutation.isPending) mutation.mutate(values)
            })}
            loading={mutation.isPending}
            disabled={mutation.isPending}
          >
            Guardar Insumo
          </Button>
        </>
      }
    >
      <form className="settings-grid settings-grid--form" onSubmit={(event) => event.preventDefault()}>
        <Input
          label="Código"
          hint={supply ? 'Asignado automáticamente al crear el insumo.' : 'Se genera al guardar (INS-001, INS-002, …).'}
          disabled
          readOnly
          value={supply?.code || 'Se asignará al guardar'}
        />
        <Input label="Nombre" error={form.formState.errors.name?.message} {...form.register('name')} />
        <Select
          label="Categoría"
          options={SUPPLY_CATEGORIES.map((item) => ({ value: item, label: item }))}
          error={form.formState.errors.category?.message}
          {...form.register('category')}
        />
        <Select
          label="Unidad"
          options={SUPPLY_UNITS.map((item) => ({ value: item.value, label: item.label }))}
          error={form.formState.errors.unit?.message}
          {...form.register('unit')}
        />
        <Input label="Stock Inicial" type="number" step="0.01" error={form.formState.errors.currentStock?.message} {...form.register('currentStock')} />
        <Input label="Stock Mínimo" type="number" step="0.01" error={form.formState.errors.minStock?.message} {...form.register('minStock')} />
        <Input label="Costo Promedio (PEN)" type="number" step="0.01" error={form.formState.errors.avgCost?.message} {...form.register('avgCost')} />
        <Select
          label="Almacén"
          options={warehouses.map((item) => ({ value: item.id, label: item.name }))}
          error={form.formState.errors.warehouseId?.message}
          {...form.register('warehouseId')}
        />
      </form>
    </Modal>
  )
}

function WarehouseModal({
  open,
  warehouse,
  onClose,
  onSaved,
}: {
  open: boolean
  warehouse: Warehouse | null
  onClose: () => void
  onSaved: () => void
}) {
  const form = useForm<WarehouseFormValues>({
    resolver: settingsResolver<WarehouseFormValues>(warehouseSchema),
    values: {
      name: warehouse?.name ?? '',
      description: warehouse?.description ?? '',
      type: warehouse?.type ?? 'GENERAL',
    },
  })
  const { applyFormErrors } = useSettingsFeedback()

  const mutation = useMutation({
    mutationFn: (values: WarehouseFormValues) =>
      warehouse ? settingsService.updateWarehouse(warehouse.id, values) : settingsService.createWarehouse(values),
    onSuccess: onSaved,
    onError: (error) => applyFormErrors(error, form.setError, 'No se pudo guardar el almacén.'),
  })

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={warehouse ? 'Editar almacén' : 'Nuevo almacén'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={mutation.isPending}>
            Cancelar
          </Button>
          <Button
            onClick={form.handleSubmit((values) => {
              if (!mutation.isPending) mutation.mutate(values)
            })}
            loading={mutation.isPending}
            disabled={mutation.isPending}
          >
            Guardar
          </Button>
        </>
      }
    >
      <form className="settings-stack" onSubmit={(event) => event.preventDefault()}>
        <Input label="Nombre" error={form.formState.errors.name?.message} {...form.register('name')} />
        <Input label="Descripción" {...form.register('description')} />
        <Select
          label="Tipo"
          options={[
            { value: 'GENERAL', label: 'General / Despensa' },
            { value: 'COCINA', label: 'Cocina' },
            { value: 'BAR', label: 'Barra' },
          ]}
          {...form.register('type')}
        />
      </form>
    </Modal>
  )
}
