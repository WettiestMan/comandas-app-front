import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm, useWatch, type Control } from 'react-hook-form'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Badge, Button, ConfirmDialog, Input, Modal, SearchInput, Select, Switch, Table, Textarea } from '@/design-system'
import { queryKeys } from '@/constants/queryKeys'
import { SettingsFeedback } from '@/modules/settings/components/SettingsFeedback'
import { SettingsSection } from '@/modules/settings/components/SettingsSection'
import { useSettingsFeedback } from '@/modules/settings/hooks/useSettingsFeedback'
import {
  settingsResolver,
  salonTableSchema,
  zoneSchema,
  type SalonTableFormValues,
  type ZoneFormValues,
} from '@/modules/settings/schemas/settings.schemas'
import { settingsService } from '@/modules/settings/services/settings.service'
import { getErrorMessage } from '@/utils/errorHandler'
import type { FloorTable, FloorTablePayload, TableShape, Zone } from '@/modules/settings/types/settings.types'

const SHAPE_OPTIONS: { value: TableShape; label: string }[] = [
  { value: 'square', label: 'Cuadrada' },
  { value: 'round', label: 'Redonda' },
]

const GRID_SIZE = 8

function nextTableName(tables: FloorTable[]): string {
  const numbers = tables
    .map((table) => Number.parseInt(table.name.replace(/\D/g, ''), 10))
    .filter((value) => Number.isFinite(value))
  const next = (numbers.length > 0 ? Math.max(...numbers) : 0) + 1
  return `M-${String(next).padStart(2, '0')}`
}

function nextTablePosition(tables: FloorTable[]): { posX: number; posY: number } {
  const occupied = new Set(tables.map((table) => `${table.posX}:${table.posY}`))
  for (let posY = 1; posY <= GRID_SIZE; posY += 1) {
    for (let posX = 1; posX <= GRID_SIZE; posX += 1) {
      if (!occupied.has(`${posX}:${posY}`)) return { posX, posY }
    }
  }
  return { posX: 1, posY: 1 }
}

function toTablePayload(
  values: SalonTableFormValues,
  table: FloorTable | null,
  tables: FloorTable[],
): FloorTablePayload {
  const position = table ? { posX: table.posX, posY: table.posY } : nextTablePosition(tables)
  return {
    name: values.name,
    zoneId: values.zoneId,
    seats: values.seats,
    shape: values.shape,
    isActive: values.isActive,
    ...position,
  }
}

function shapeLabel(shape: TableShape): string {
  return SHAPE_OPTIONS.find((option) => option.value === shape)?.label ?? shape
}

export function SettingsTablesPage() {
  const queryClient = useQueryClient()
  const { feedback, showSuccess, showError } = useSettingsFeedback()
  const [search, setSearch] = useState('')
  const [editor, setEditor] = useState<FloorTable | 'new' | null>(null)
  const [zoneEditor, setZoneEditor] = useState<Zone | 'new' | null>(null)
  const [toDelete, setToDelete] = useState<FloorTable | null>(null)
  const [zoneToDelete, setZoneToDelete] = useState<Zone | null>(null)

  const tablesQuery = useQuery({
    queryKey: queryKeys.settings.tables,
    queryFn: settingsService.listTables,
  })

  const zonesQuery = useQuery({
    queryKey: queryKeys.settings.zones,
    queryFn: settingsService.listZones,
  })

  const zones = zonesQuery.data ?? []
  const tables = useMemo(() => {
    const items = [...(tablesQuery.data ?? [])]
    items.sort((a, b) => a.name.localeCompare(b.name, 'es', { numeric: true }))
    const term = search.trim().toLowerCase()
    if (!term) return items
    return items.filter((table) => table.name.toLowerCase().includes(term) || String(table.seats).includes(term))
  }, [search, tablesQuery.data])

  async function invalidateSalon() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.settings.tables }),
      queryClient.invalidateQueries({ queryKey: queryKeys.settings.zones }),
      queryClient.invalidateQueries({ queryKey: queryKeys.settings.checklist }),
      queryClient.invalidateQueries({ queryKey: queryKeys.tables.all }),
    ])
  }

  const toggleMutation = useMutation({
    mutationFn: (table: FloorTable) => {
      const { id, ...payload } = table
      return settingsService.updateTable(id, { ...payload, isActive: !payload.isActive })
    },
    onSuccess: async (table) => {
      await invalidateSalon()
      showSuccess(table.isActive ? `“${table.name}” quedó en servicio.` : `“${table.name}” quedó fuera de servicio.`)
    },
    onError: (error) => showError(getErrorMessage(error)),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => settingsService.deleteTable(id),
    onSuccess: async () => {
      await invalidateSalon()
      setToDelete(null)
      showSuccess('Mesa eliminada.')
    },
    onError: (error) => showError(getErrorMessage(error)),
  })

  const deleteZoneMutation = useMutation({
    mutationFn: (id: string) => settingsService.deleteZone(id),
    onSuccess: async () => {
      await invalidateSalon()
      setZoneToDelete(null)
      showSuccess('Ambiente eliminado.')
    },
    onError: (error) => {
      setZoneToDelete(null)
      showError(getErrorMessage(error))
    },
  })

  const defaultZoneId = zones.find((zone) => zone.isActive)?.id ?? zones[0]?.id ?? ''
  const loadError =
    tablesQuery.isError || zonesQuery.isError
      ? getErrorMessage(tablesQuery.error ?? zonesQuery.error) || 'No se pudieron cargar mesas o ambientes.'
      : null

  return (
    <div className="settings-stack">
      <SettingsFeedback feedback={feedback ?? (loadError ? { type: 'error', text: loadError } : null)} />

      <SettingsSection
        title="Ambientes / zonas"
        description="Crea salón, terraza u otros ambientes. Cada mesa debe asignarse a uno."
        actions={
          <Button size="sm" onClick={() => setZoneEditor('new')}>
            <Plus size={16} aria-hidden /> Nuevo ambiente
          </Button>
        }
      >
        {zonesQuery.isLoading ? <p className="settings-muted">Cargando ambientes…</p> : null}
        {!zonesQuery.isLoading && zones.length === 0 ? (
          <p className="settings-recipe-empty">No hay ambientes. Crea uno para poder registrar mesas.</p>
        ) : null}
        <div className="settings-area-grid">
          {zones.map((zone) => (
            <article key={zone.id} className="settings-area-card">
              <div className="settings-area-card__top">
                <p className="settings-area-card__name">{zone.name}</p>
                <Badge variant={zone.isActive ? 'success' : 'warning'}>{zone.isActive ? 'Activo' : 'Inactivo'}</Badge>
              </div>
              <p className="settings-muted">{zone.description || 'Sin descripción'}</p>
              <p className="settings-area-card__stat">
                <span className="settings-muted">Mesas:</span>
                <strong>{(tablesQuery.data ?? []).filter((table) => table.zoneId === zone.id).length}</strong>
              </p>
              <div className="settings-row-actions">
                <button type="button" className="settings-icon-button--ghost" aria-label={`Editar ${zone.name}`} onClick={() => setZoneEditor(zone)}>
                  <Pencil size={16} />
                </button>
                <button
                  type="button"
                  className="settings-icon-button--ghost settings-icon-button--danger"
                  aria-label={`Eliminar ${zone.name}`}
                  onClick={() => setZoneToDelete(zone)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </article>
          ))}
        </div>
      </SettingsSection>

      <SettingsSection
        title="Mesas del salón"
        description="Alta, edición y baja de mesas. Cada mesa debe pertenecer a un ambiente. Una mesa inactiva queda fuera de servicio."
        actions={
          <Button size="sm" onClick={() => setEditor('new')} disabled={zones.length === 0}>
            <Plus size={16} aria-hidden /> Nueva mesa
          </Button>
        }
      >
        <div className="settings-toolbar">
          <SearchInput
            label=""
            aria-label="Buscar mesa"
            placeholder="Buscar por nombre o capacidad"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <Table
          columns={[
            { key: 'name', header: 'Mesa', render: (row) => <strong>{row.name}</strong> },
            {
              key: 'zone',
              header: 'Ambiente',
              render: (row) => <span className="settings-muted">{zones.find((zone) => zone.id === row.zoneId)?.name ?? '—'}</span>,
            },
            { key: 'seats', header: 'Capacidad', render: (row) => `${row.seats} ${row.seats === 1 ? 'asiento' : 'asientos'}` },
            { key: 'shape', header: 'Forma', render: (row) => <span className="settings-muted">{shapeLabel(row.shape)}</span> },
            {
              key: 'status',
              header: 'Estado',
              render: (row) => (
                <Badge variant={row.isActive ? 'success' : 'warning'}>{row.isActive ? 'En servicio' : 'Fuera de servicio'}</Badge>
              ),
            },
            {
              key: 'active',
              header: 'Activa',
              render: (row) => (
                <div onClick={(event) => event.stopPropagation()}>
                  <Switch
                    hideLabel
                    label={`Activar ${row.name}`}
                    checked={row.isActive}
                    disabled={toggleMutation.isPending}
                    onChange={() => toggleMutation.mutate(row)}
                  />
                </div>
              ),
            },
            {
              key: 'actions',
              header: 'Acciones',
              className: 'settings-row-actions',
              render: (row) => (
                <div className="settings-row-actions" onClick={(event) => event.stopPropagation()}>
                  <button type="button" className="settings-icon-button--ghost" aria-label={`Editar ${row.name}`} onClick={() => setEditor(row)}>
                    <Pencil size={16} />
                  </button>
                  <button
                    type="button"
                    className="settings-icon-button--ghost settings-icon-button--danger"
                    aria-label={`Eliminar ${row.name}`}
                    onClick={() => setToDelete(row)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ),
            },
          ]}
          data={tables}
          getRowId={(row) => row.id}
          isLoading={tablesQuery.isLoading}
          emptyTitle="Sin mesas"
          emptyDescription={zones.length === 0 ? 'Primero crea un ambiente y luego agrega mesas.' : 'Crea la primera mesa para el salón operativo.'}
          emptyAction={
            <Button size="sm" onClick={() => (zones.length === 0 ? setZoneEditor('new') : setEditor('new'))}>
              <Plus size={16} aria-hidden /> {zones.length === 0 ? 'Nuevo ambiente' : 'Nueva mesa'}
            </Button>
          }
          onRowClick={(row) => setEditor(row)}
        />
      </SettingsSection>

      <ZoneModal
        open={zoneEditor !== null}
        zone={zoneEditor === 'new' ? null : zoneEditor}
        onClose={() => setZoneEditor(null)}
        onSaved={async () => {
          await invalidateSalon()
          setZoneEditor(null)
          showSuccess('Ambiente guardado.')
        }}
      />

      <TableModal
        open={editor !== null}
        table={editor === 'new' ? null : editor}
        tables={tablesQuery.data ?? []}
        zones={zones}
        defaultZoneId={defaultZoneId}
        onClose={() => setEditor(null)}
        onSaved={async () => {
          await invalidateSalon()
          setEditor(null)
          showSuccess('Mesa guardada.')
        }}
      />

      <ConfirmDialog
        open={toDelete !== null}
        title="Eliminar mesa"
        description={toDelete ? `¿Eliminar “${toDelete.name}”? Dejará de aparecer en el salón.` : undefined}
        confirmLabel="Eliminar"
        destructive
        isLoading={deleteMutation.isPending}
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          if (toDelete && !deleteMutation.isPending) deleteMutation.mutate(toDelete.id)
        }}
      />

      <ConfirmDialog
        open={zoneToDelete !== null}
        title="Eliminar ambiente"
        description={
          zoneToDelete
            ? `¿Eliminar “${zoneToDelete.name}”? Solo se puede si no tiene mesas asignadas.`
            : undefined
        }
        confirmLabel="Eliminar"
        destructive
        isLoading={deleteZoneMutation.isPending}
        onCancel={() => setZoneToDelete(null)}
        onConfirm={() => {
          if (zoneToDelete && !deleteZoneMutation.isPending) deleteZoneMutation.mutate(zoneToDelete.id)
        }}
      />
    </div>
  )
}

function ZoneModal({
  open,
  zone,
  onClose,
  onSaved,
}: {
  open: boolean
  zone: Zone | null
  onClose: () => void
  onSaved: () => void
}) {
  const form = useForm<ZoneFormValues>({
    resolver: settingsResolver<ZoneFormValues>(zoneSchema),
    values: {
      name: zone?.name ?? '',
      description: zone?.description ?? '',
      isActive: zone?.isActive ?? true,
    },
  })
  const { applyFormErrors } = useSettingsFeedback()
  const mutation = useMutation({
    mutationFn: (values: ZoneFormValues) =>
      zone ? settingsService.updateZone(zone.id, values) : settingsService.createZone(values),
    onSuccess: onSaved,
    onError: (error) => applyFormErrors(error, form.setError, 'No se pudo guardar el ambiente.'),
  })

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={zone ? 'Editar ambiente' : 'Nuevo ambiente'}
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
            Guardar ambiente
          </Button>
        </>
      }
    >
      <form className="settings-grid settings-grid--form" onSubmit={(event) => event.preventDefault()}>
        <Input label="Nombre" placeholder="Salón Principal" error={form.formState.errors.name?.message} {...form.register('name')} />
        <div className="settings-span-2">
          <Textarea label="Descripción" rows={3} {...form.register('description')} />
        </div>
        <ZoneActiveSwitch
          control={form.control}
          onChange={(checked) => form.setValue('isActive', checked, { shouldDirty: true })}
        />
      </form>
    </Modal>
  )
}

function TableModal({
  open,
  table,
  tables,
  zones,
  defaultZoneId,
  onClose,
  onSaved,
}: {
  open: boolean
  table: FloorTable | null
  tables: FloorTable[]
  zones: Zone[]
  defaultZoneId: string
  onClose: () => void
  onSaved: () => void
}) {
  const form = useForm<SalonTableFormValues>({
    resolver: settingsResolver<SalonTableFormValues>(salonTableSchema),
    values: {
      name: table?.name ?? nextTableName(tables),
      zoneId: table?.zoneId ?? defaultZoneId,
      seats: table?.seats ?? 4,
      shape: table?.shape ?? 'square',
      isActive: table?.isActive ?? true,
    },
  })
  const { applyFormErrors } = useSettingsFeedback()

  const mutation = useMutation({
    mutationFn: (values: SalonTableFormValues) => {
      const payload = toTablePayload(values, table, tables)
      return table ? settingsService.updateTable(table.id, payload) : settingsService.createTable(payload)
    },
    onSuccess: onSaved,
    onError: (error) => applyFormErrors(error, form.setError, 'No se pudo guardar la mesa.'),
  })

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={table ? 'Editar mesa' : 'Nueva mesa'}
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
            disabled={mutation.isPending || zones.length === 0}
          >
            Guardar mesa
          </Button>
        </>
      }
    >
      <form className="settings-grid settings-grid--form" onSubmit={(event) => event.preventDefault()}>
        <Input label="Nombre" placeholder="M-13" error={form.formState.errors.name?.message} {...form.register('name')} />
        <Select
          label="Ambiente"
          placeholder="Selecciona un ambiente"
          options={zones.map((zone) => ({ value: zone.id, label: zone.name, disabled: !zone.isActive && zone.id !== table?.zoneId }))}
          error={form.formState.errors.zoneId?.message}
          {...form.register('zoneId')}
        />
        <Input
          label="Capacidad (asientos)"
          type="number"
          min={1}
          max={20}
          error={form.formState.errors.seats?.message}
          {...form.register('seats')}
        />
        <Select
          label="Forma"
          options={SHAPE_OPTIONS}
          error={form.formState.errors.shape?.message}
          {...form.register('shape')}
        />
        <ServiceSwitch
          control={form.control}
          onChange={(checked) => form.setValue('isActive', checked, { shouldDirty: true })}
        />
      </form>
    </Modal>
  )
}

function ServiceSwitch({
  control,
  onChange,
}: {
  control: Control<SalonTableFormValues>
  onChange: (checked: boolean) => void
}) {
  const isActive = useWatch({ control, name: 'isActive' })
  return <Switch label="Mesa en servicio" checked={isActive} onChange={onChange} />
}

function ZoneActiveSwitch({
  control,
  onChange,
}: {
  control: Control<ZoneFormValues>
  onChange: (checked: boolean) => void
}) {
  const isActive = useWatch({ control, name: 'isActive' })
  return <Switch label="Ambiente activo" checked={isActive} onChange={onChange} />
}
