import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Button, Checkbox, ConfirmDialog, Input, Modal, Select, Spinner, Switch } from '@/design-system'
import { queryKeys } from '@/constants/queryKeys'
import { SettingsFeedback } from '@/modules/settings/components/SettingsFeedback'
import { SettingsSection } from '@/modules/settings/components/SettingsSection'
import { useSettingsFeedback } from '@/modules/settings/hooks/useSettingsFeedback'
import { settingsResolver, floorTableSchema, zoneSchema, type FloorTableFormValues, type ZoneFormValues } from '@/modules/settings/schemas/settings.schemas'
import { settingsService } from '@/modules/settings/services/settings.service'
import { getErrorMessage } from '@/utils/errorHandler'
import type { FloorTable, Zone } from '@/modules/settings/types/settings.types'

export function SettingsSpacesPage() {
  const queryClient = useQueryClient()
  const { feedback, showSuccess, showError } = useSettingsFeedback()
  const [zoneEditor, setZoneEditor] = useState<Zone | 'new' | null>(null)
  const [tableEditor, setTableEditor] = useState<FloorTable | 'new' | null>(null)
  const [zoneToDelete, setZoneToDelete] = useState<Zone | null>(null)
  const [activeZoneId, setActiveZoneId] = useState<string | null>(null)

  const zonesQuery = useQuery({
    queryKey: queryKeys.settings.zones,
    queryFn: settingsService.listZones,
  })

  const tablesQuery = useQuery({
    queryKey: queryKeys.settings.tables,
    queryFn: settingsService.listTables,
  })

  const deleteZone = useMutation({
    mutationFn: (id: string) => settingsService.deleteZone(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.settings.zones })
      await queryClient.invalidateQueries({ queryKey: queryKeys.settings.tables })
      setZoneToDelete(null)
      showSuccess('Ambiente eliminado junto con sus mesas.')
    },
    onError: (error) => showError(getErrorMessage(error)),
  })

  const zones = zonesQuery.data ?? []
  const selectedZoneId = activeZoneId ?? zones[0]?.id
  const tables = (tablesQuery.data ?? []).filter((table) => table.zoneId === selectedZoneId)

  if (zonesQuery.isLoading || tablesQuery.isLoading) {
    return <Spinner size="md" label="Cargando mapa de mesas" />
  }

  return (
    <div className="settings-stack">
      <SettingsFeedback feedback={feedback} />
      <SettingsSection
        title="Ambientes & Mesas (Mapa)"
        description="No había captura del mapa; se implementa un plano por ambiente con mesas editables."
        actions={
          <>
            <Button size="sm" variant="secondary" onClick={() => setZoneEditor('new')}>
              <Plus size={16} /> Ambiente
            </Button>
            <Button size="sm" onClick={() => setTableEditor('new')} disabled={!selectedZoneId}>
              <Plus size={16} /> Mesa
            </Button>
          </>
        }
      >
        <div className="settings-toolbar">
          {zones.map((zone) => (
            <button
              key={zone.id}
              type="button"
              className={`settings-icon-button${zone.id === selectedZoneId ? '' : ''}`}
              style={zone.id === selectedZoneId ? { borderColor: 'var(--color-primary)', color: 'var(--color-primary)' } : undefined}
              onClick={() => setActiveZoneId(zone.id)}
            >
              {zone.name}
            </button>
          ))}
        </div>

        {selectedZoneId ? (
          <div className="settings-branch__top" style={{ marginBottom: '1rem' }}>
            <p className="settings-muted">
              {zones.find((zone) => zone.id === selectedZoneId)?.description || 'Ambiente activo'} · {tables.length} mesas
            </p>
            <div className="settings-row-actions">
              <button type="button" className="settings-icon-button--ghost" aria-label="Editar ambiente" onClick={() => {
                const zone = zones.find((item) => item.id === selectedZoneId)
                if (zone) setZoneEditor(zone)
              }}>
                <Pencil size={16} />
              </button>
              <button type="button" className="settings-icon-button--ghost settings-icon-button--danger" aria-label="Eliminar ambiente" onClick={() => {
                const zone = zones.find((item) => item.id === selectedZoneId)
                if (zone) setZoneToDelete(zone)
              }}>
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ) : (
          <p className="settings-muted">Crea un ambiente para comenzar a ubicar mesas.</p>
        )}

        <div className="settings-map" aria-label="Mapa de mesas">
          {tables.map((table) => (
            <button
              key={table.id}
              type="button"
              className={`settings-map-table settings-map-table--${table.shape}${table.isActive ? '' : ' settings-map-table--inactive'}`}
              style={{ gridColumn: table.posX, gridRow: table.posY }}
              onClick={() => setTableEditor(table)}
            >
              {table.name}
              <span className="settings-muted">{table.seats} pax</span>
            </button>
          ))}
        </div>
      </SettingsSection>

      <ZoneModal
        open={zoneEditor !== null}
        zone={zoneEditor === 'new' ? null : zoneEditor}
        onClose={() => setZoneEditor(null)}
        onSaved={() => {
          void queryClient.invalidateQueries({ queryKey: queryKeys.settings.zones })
          setZoneEditor(null)
          showSuccess('Ambiente guardado.')
        }}
      />

      <TableModal
        open={tableEditor !== null}
        table={tableEditor === 'new' ? null : tableEditor}
        zones={zones}
        defaultZoneId={selectedZoneId}
        onClose={() => setTableEditor(null)}
        onSaved={() => {
          void queryClient.invalidateQueries({ queryKey: queryKeys.settings.tables })
          setTableEditor(null)
          showSuccess('Mesa guardada.')
        }}
      />

      <ConfirmDialog
        open={zoneToDelete !== null}
        title="Eliminar ambiente"
        description="Se eliminarán también las mesas de este ambiente."
        confirmLabel="Eliminar"
        destructive
        isLoading={deleteZone.isPending}
        onCancel={() => setZoneToDelete(null)}
        onConfirm={() => {
          if (zoneToDelete && !deleteZone.isPending) deleteZone.mutate(zoneToDelete.id)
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
    values: { name: zone?.name ?? '', description: zone?.description ?? '', isActive: zone?.isActive ?? true },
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
          <Button variant="secondary" onClick={onClose} disabled={mutation.isPending}>Cancelar</Button>
          <Button onClick={form.handleSubmit((values) => !mutation.isPending && mutation.mutate(values))} loading={mutation.isPending} disabled={mutation.isPending}>
            Guardar
          </Button>
        </>
      }
    >
      <form className="settings-stack" onSubmit={(event) => event.preventDefault()}>
        <Input label="Nombre" error={form.formState.errors.name?.message} {...form.register('name')} />
        <Input label="Descripción" {...form.register('description')} />
        <Switch label="Ambiente activo" checked={form.watch('isActive')} onChange={(checked) => form.setValue('isActive', checked)} />
      </form>
    </Modal>
  )
}

function TableModal({
  open,
  table,
  zones,
  defaultZoneId,
  onClose,
  onSaved,
}: {
  open: boolean
  table: FloorTable | null
  zones: Zone[]
  defaultZoneId?: string
  onClose: () => void
  onSaved: () => void
}) {
  const form = useForm<FloorTableFormValues>({
    resolver: settingsResolver<FloorTableFormValues>(floorTableSchema),
    values: {
      name: table?.name ?? '',
      zoneId: table?.zoneId ?? defaultZoneId ?? '',
      seats: table?.seats ?? 4,
      shape: table?.shape ?? 'square',
      posX: table?.posX ?? 1,
      posY: table?.posY ?? 1,
      isActive: table?.isActive ?? true,
    },
  })
  const { applyFormErrors } = useSettingsFeedback()
  const deleteMutation = useMutation({
    mutationFn: () => settingsService.deleteTable(table?.id ?? ''),
    onSuccess: onSaved,
    onError: (error) => applyFormErrors(error, form.setError, 'No se pudo eliminar la mesa.'),
  })
  const mutation = useMutation({
    mutationFn: (values: FloorTableFormValues) =>
      table ? settingsService.updateTable(table.id, values) : settingsService.createTable(values),
    onSuccess: onSaved,
    onError: (error) => applyFormErrors(error, form.setError, 'No se pudo guardar la mesa.'),
  })

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={table ? `Mesa ${table.name}` : 'Nueva mesa'}
      footer={
        <>
          {table ? (
            <Button variant="danger" onClick={() => !deleteMutation.isPending && deleteMutation.mutate()} loading={deleteMutation.isPending} disabled={mutation.isPending || deleteMutation.isPending}>
              Eliminar
            </Button>
          ) : null}
          <Button variant="secondary" onClick={onClose} disabled={mutation.isPending}>Cancelar</Button>
          <Button onClick={form.handleSubmit((values) => !mutation.isPending && mutation.mutate(values))} loading={mutation.isPending} disabled={mutation.isPending}>
            Guardar mesa
          </Button>
        </>
      }
    >
      <form className="settings-grid settings-grid--form" onSubmit={(event) => event.preventDefault()}>
        <Input label="Nombre" error={form.formState.errors.name?.message} {...form.register('name')} />
        <Select label="Ambiente" options={zones.map((zone) => ({ value: zone.id, label: zone.name }))} {...form.register('zoneId')} />
        <Input label="Asientos" type="number" error={form.formState.errors.seats?.message} {...form.register('seats')} />
        <Select label="Forma" options={[{ value: 'square', label: 'Cuadrada' }, { value: 'round', label: 'Redonda' }]} {...form.register('shape')} />
        <Input label="Posición X" type="number" min={1} max={8} {...form.register('posX')} />
        <Input label="Posición Y" type="number" min={1} max={8} {...form.register('posY')} />
        <div className="settings-span-2">
          <Checkbox label="Mesa activa" {...form.register('isActive')} />
        </div>
      </form>
    </Modal>
  )
}
