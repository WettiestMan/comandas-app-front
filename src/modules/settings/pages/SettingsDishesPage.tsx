import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useFieldArray, useForm, useWatch, type Control, type FieldErrors, type UseFormRegister } from 'react-hook-form'
import { Copy, Pencil, Plus, Trash2 } from 'lucide-react'
import { Button, Checkbox, ConfirmDialog, Input, Modal, SearchInput, Select, Table, Textarea } from '@/design-system'
import { queryKeys } from '@/constants/queryKeys'
import { ROUTES } from '@/constants/routes'
import { SettingsFeedback } from '@/modules/settings/components/SettingsFeedback'
import { SettingsPager } from '@/modules/settings/components/SettingsPager'
import { SettingsSection } from '@/modules/settings/components/SettingsSection'
import { useSettingsFeedback } from '@/modules/settings/hooks/useSettingsFeedback'
import { settingsResolver, dishSchema, type DishFormValues } from '@/modules/settings/schemas/settings.schemas'
import { settingsService } from '@/modules/settings/services/settings.service'
import { slugify } from '@/utils/slugify'
import { formatCurrency } from '@/utils/formatCurrency'
import { getErrorMessage } from '@/utils/errorHandler'
import {
  DISH_ALLERGENS,
  DISH_CATEGORIES,
  DISH_MODIFIERS,
  type Dish,
  type KitchenArea,
  type Supply,
} from '@/modules/settings/types/settings.types'
import { COURSE_LABELS, courseFromCategory } from '@/modules/kitchen/constants/kitchen.constants'

export function SettingsDishesPage() {
  const queryClient = useQueryClient()
  const { feedback, showSuccess, showError } = useSettingsFeedback()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [editor, setEditor] = useState<Dish | 'new' | null>(null)
  const [toDelete, setToDelete] = useState<Dish | null>(null)

  const areasQuery = useQuery({
    queryKey: queryKeys.settings.kitchenAreas,
    queryFn: settingsService.listKitchenAreas,
  })

  const dishesQuery = useQuery({
    queryKey: [...queryKeys.settings.dishes, search, page],
    queryFn: () => settingsService.listDishes({ search, page, pageSize: 8, sortBy: 'name' }),
  })

  const duplicateMutation = useMutation({
    mutationFn: settingsService.duplicateDish,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.settings.dishes })
      showSuccess('Plato duplicado.')
    },
    onError: (error) => showError(getErrorMessage(error)),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => settingsService.deleteDish(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.settings.dishes })
      setToDelete(null)
      showSuccess('Plato eliminado.')
    },
    onError: (error) => showError(getErrorMessage(error)),
  })

  const areas = areasQuery.data ?? []

  return (
    <div className="settings-stack">
      <SettingsFeedback feedback={feedback} />
      <SettingsSection
        title="Catálogo de Platos, Recetas y Modificadores"
        description="Precios, recetas, modificadores y alérgenos."
        actions={
          <Button onClick={() => setEditor('new')}>
            <Plus size={16} aria-hidden /> Nuevo Plato
          </Button>
        }
      >
        <div className="settings-toolbar">
          <SearchInput
            label=""
            aria-label="Buscar plato"
            placeholder="Buscar plato, categoría o SKU"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
          />
        </div>
        <Table
          columns={[
            { key: 'name', header: 'Plato', render: (row) => <strong>{row.name}</strong> },
            { key: 'category', header: 'Categoría', render: (row) => <span className="settings-muted">{row.category}</span> },
            {
              key: 'area',
              header: 'Área cocina',
              render: (row) => {
                const area = areas.find((item) => item.id === row.kitchenAreaId)
                return area ? (
                  <span className="settings-area-card__name">
                    <span className={`settings-dot settings-dot--${area.color}`} aria-hidden />
                    {area.name}
                  </span>
                ) : (
                  '—'
                )
              },
            },
            { key: 'price', header: 'Precio', render: (row) => <span className="settings-price">{formatCurrency(row.salePrice ?? 0)}</span> },
            { key: 'time', header: 'Tiempo', render: (row) => `${row.timeMinutes ?? 0} min` },
            {
              key: 'course',
              header: 'Course',
              render: (row) => COURSE_LABELS[row.serviceCourse] ?? row.category,
            },
            {
              key: 'recipe',
              header: 'Receta',
              render: (row) =>
                (row.recipeItemCount ?? 0) > 0 ? (
                  <span className="settings-recipe">✓ {row.recipeItemCount} insumo(s)</span>
                ) : (
                  <span className="settings-muted">Sin receta</span>
                ),
            },
            {
              key: 'allergens',
              header: 'Alérgenos',
              render: (row) =>
                (row.allergens ?? []).length > 0 ? (
                  <span className="settings-allergen">{row.allergens.join(', ')}</span>
                ) : (
                  '—'
                ),
            },
            {
              key: 'actions',
              header: 'Acciones',
              className: 'settings-row-actions',
              render: (row) => (
                <div className="settings-row-actions" onClick={(event) => event.stopPropagation()}>
                  <button type="button" className="settings-icon-button--ghost" aria-label={`Duplicar ${row.name}`} onClick={() => duplicateMutation.mutate(row.id)}>
                    <Copy size={16} /> Duplicar
                  </button>
                  <button type="button" className="settings-icon-button--ghost" aria-label={`Editar ${row.name}`} onClick={() => setEditor(row)}>
                    <Pencil size={16} />
                  </button>
                  <button type="button" className="settings-icon-button--ghost settings-icon-button--danger" aria-label={`Eliminar ${row.name}`} onClick={() => setToDelete(row)}>
                    <Trash2 size={16} />
                  </button>
                </div>
              ),
            },
          ]}
          data={dishesQuery.data?.items ?? []}
          getRowId={(row) => row.id}
          isLoading={dishesQuery.isLoading}
          emptyTitle="Sin platos"
          emptyDescription="Crea el primer plato del catálogo."
          onRowClick={(row) => setEditor(row)}
        />
        <SettingsPager
          page={dishesQuery.data?.page ?? 1}
          totalPages={dishesQuery.data?.totalPages ?? 1}
          total={dishesQuery.data?.total ?? 0}
          onPageChange={setPage}
          disabled={dishesQuery.isFetching}
        />
      </SettingsSection>

      <DishFormModal
        key={editor === 'new' ? 'new' : editor?.id ?? 'closed'}
        open={editor !== null}
        dish={editor === 'new' ? null : editor}
        areas={areas}
        onClose={() => setEditor(null)}
        onSaved={() => {
          void queryClient.invalidateQueries({ queryKey: queryKeys.settings.dishes })
          setEditor(null)
          showSuccess('Plato guardado.')
        }}
      />

      <ConfirmDialog
        open={toDelete !== null}
        title="Eliminar plato"
        description={toDelete ? `¿Eliminar “${toDelete.name}” del catálogo?` : undefined}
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

const EMPTY_RECIPE_ITEMS: DishFormValues['recipeItems'] = []

function DishFormModal({
  open,
  dish,
  areas,
  onClose,
  onSaved,
}: {
  open: boolean
  dish: Dish | null
  areas: KitchenArea[]
  onClose: () => void
  onSaved: () => void
}) {
  const suppliesQuery = useQuery({
    queryKey: [...queryKeys.settings.supplies, 'recipe-picker'],
    queryFn: () => settingsService.listSupplies({ page: 1, pageSize: 200, sortBy: 'name' }),
    enabled: open,
  })

  const supplies = suppliesQuery.data?.items ?? []

  const form = useForm<DishFormValues>({
    resolver: settingsResolver<DishFormValues>(dishSchema),
    values: {
      name: dish?.name ?? '',
      slug: dish?.slug ?? '',
      category: dish?.category ?? 'Platos Fuertes / Fondos',
      kitchenAreaId: dish?.kitchenAreaId ?? areas[0]?.id ?? '',
      serviceCourse: dish?.serviceCourse ?? courseFromCategory(dish?.category ?? 'Platos Fuertes / Fondos'),
      salePrice: dish?.salePrice ?? 0,
      cost: dish?.cost ?? 0,
      timeMinutes: dish?.timeMinutes ?? 15,
      sku: dish?.sku ?? '',
      description: dish?.description ?? '',
      modifiers: dish?.modifiers ?? [],
      allergens: dish?.allergens ?? [],
      recipeItems: dish
        ? (dish.recipeItems ?? []).map((item) => ({
            supplyId: item.supplyId,
            quantity: item.quantity,
          }))
        : EMPTY_RECIPE_ITEMS,
    },
  })
  const { applyFormErrors } = useSettingsFeedback()
  const modifiers = useWatch({ control: form.control, name: 'modifiers' }) ?? []
  const allergens = useWatch({ control: form.control, name: 'allergens' }) ?? []
  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'recipeItems' })

  const mutation = useMutation({
    mutationFn: (values: DishFormValues) =>
      dish ? settingsService.updateDish(dish.id, values) : settingsService.createDish(values),
    onSuccess: onSaved,
    onError: (error) => applyFormErrors(error, form.setError, 'No se pudo guardar el plato.'),
  })

  function toggleValue<T extends string>(field: 'modifiers' | 'allergens', value: T, current: T[]) {
    const next = current.includes(value) ? current.filter((item) => item !== value) : [...current, value]
    form.setValue(field, next as never, { shouldDirty: true })
  }

  function addRecipeLine() {
    const used = new Set(form.getValues('recipeItems').map((item) => item.supplyId))
    const nextSupply = supplies.find((item) => !used.has(item.id))
    if (!nextSupply) return
    append({ supplyId: nextSupply.id, quantity: 0.1 })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={dish ? `Editar ${dish.name}` : 'Crear Nuevo Plato / Producto'}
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
            Guardar Plato
          </Button>
        </>
      }
    >
        <form className="settings-grid settings-grid--form" onSubmit={(event) => event.preventDefault()}>
          <Input
            label="Nombre del Plato"
            error={form.formState.errors.name?.message}
            {...form.register('name')}
            onBlur={(event) => {
              void form.register('name').onBlur(event)
              if (!form.getValues('slug')) form.setValue('slug', slugify(event.target.value))
            }}
          />
          <Input label="Slug URL" error={form.formState.errors.slug?.message} {...form.register('slug')} />
          <Select
            label="Categoría"
            options={DISH_CATEGORIES.map((item) => ({ value: item, label: item }))}
            error={form.formState.errors.category?.message}
            {...form.register('category')}
          />
          <Select
            label="Área Cocina KDS"
            options={areas.map((area) => ({ value: area.id, label: area.name }))}
            error={form.formState.errors.kitchenAreaId?.message}
            {...form.register('kitchenAreaId')}
          />
          <Select
            label="Course predeterminado"
            options={(Object.keys(COURSE_LABELS) as Array<keyof typeof COURSE_LABELS>).map((key) => ({
              value: key,
              label: COURSE_LABELS[key],
            }))}
            error={form.formState.errors.serviceCourse?.message}
            {...form.register('serviceCourse')}
          />
          <Input label="Precio Venta (PEN)" type="number" step="0.01" error={form.formState.errors.salePrice?.message} {...form.register('salePrice')} />
          <Input label="Costo (PEN)" type="number" step="0.01" error={form.formState.errors.cost?.message} {...form.register('cost')} />
          <Input label="Tiempo (Min)" type="number" error={form.formState.errors.timeMinutes?.message} {...form.register('timeMinutes')} />
          <Input
            label="SKU"
            hint={dish ? 'Asignado automáticamente al crear el plato.' : 'Se genera al guardar según la categoría (PLT, ENT, BEB, POS).'}
            disabled
            readOnly
            value={dish?.sku || 'Se asignará al guardar'}
          />
          <div className="settings-span-2">
            <Textarea label="Descripción" rows={3} {...form.register('description')} />
          </div>
          <div className="settings-span-2">
            {suppliesQuery.isError ? (
              <p className="settings-recipe-empty">
                No se pudieron cargar los insumos. {getErrorMessage(suppliesQuery.error)}
              </p>
            ) : suppliesQuery.isFetched ? (
              <RecipeItemsEditor
                control={form.control}
                register={form.register}
                errors={form.formState.errors}
                fields={fields}
                supplies={supplies}
                onAdd={addRecipeLine}
                onRemove={remove}
              />
            ) : (
              <p className="settings-muted">Cargando insumos de receta…</p>
            )}
          </div>
          <div className="settings-span-2">
            <p className="ds-input__label">Modificadores</p>
            <div className="settings-check-grid">
              {DISH_MODIFIERS.map((item) => (
                <Checkbox
                  key={item}
                  label={item}
                  checked={modifiers.includes(item)}
                  onChange={() => toggleValue('modifiers', item, modifiers)}
                />
              ))}
            </div>
          </div>
          <div className="settings-span-2">
            <p className="ds-input__label">Alérgenos</p>
            <div className="settings-check-grid">
              {DISH_ALLERGENS.map((item) => (
                <Checkbox
                  key={item}
                  label={item}
                  checked={allergens.includes(item)}
                  onChange={() => toggleValue('allergens', item, allergens)}
                />
              ))}
            </div>
          </div>
        </form>
    </Modal>
  )
}

function RecipeItemsEditor({
  control,
  register,
  errors,
  fields,
  supplies,
  onAdd,
  onRemove,
}: {
  control: Control<DishFormValues>
  register: UseFormRegister<DishFormValues>
  errors: FieldErrors<DishFormValues>
  fields: Array<{ id: string }>
  supplies: Supply[]
  onAdd: () => void
  onRemove: (index: number) => void
}) {
  const items = useWatch({ control, name: 'recipeItems' }) ?? []
  const usedIds = new Set(items.map((item) => item.supplyId))
  const canAdd = supplies.some((supply) => !usedIds.has(supply.id))
  const estimatedCost = items.reduce((total, item) => {
    const supply = supplies.find((entry) => entry.id === item.supplyId)
    return total + (Number(item.quantity) || 0) * (supply?.avgCost ?? 0)
  }, 0)

  return (
    <div>
      <div className="settings-card__header" style={{ marginBottom: '0.75rem' }}>
        <div>
          <p className="ds-input__label">Receta (insumos)</p>
          <p className="settings-muted">Insumos que descuenta el inventario al vender este plato.</p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={onAdd}
          disabled={!canAdd}
          title={
            canAdd
              ? undefined
              : supplies.length === 0
                ? 'Registra insumos en Insumos & Almacenes para habilitar este botón'
                : 'Ya están todos los insumos en la receta'
          }
        >
          <Plus size={16} aria-hidden /> Agregar insumo
        </Button>
      </div>
      {supplies.length === 0 ? (
        <p className="settings-recipe-empty">
          No hay insumos en el catálogo. Créalos en{' '}
          <a href={ROUTES.settingsSupplies}>Insumos & Almacenes</a> para armar la receta de este plato.
        </p>
      ) : null}
      {fields.length === 0 && supplies.length > 0 ? (
        <p className="settings-recipe-empty">Aún no hay insumos. Agrega los que componen este plato.</p>
      ) : null}
      <div className="settings-recipe-list">
        {fields.map((field, index) => {
          const selected = supplies.find((supply) => supply.id === items[index]?.supplyId)
          const options = supplies
            .filter((supply) => supply.id === items[index]?.supplyId || !usedIds.has(supply.id))
            .map((supply) => ({ value: supply.id, label: `${supply.name} (${supply.unit})` }))
          return (
            <div key={field.id} className="settings-recipe-row">
              <Select
                label={index === 0 ? 'Insumo' : undefined}
                placeholder="Selecciona un insumo"
                options={options}
                error={errors.recipeItems?.[index]?.supplyId?.message}
                {...register(`recipeItems.${index}.supplyId`)}
              />
              <Input
                label={index === 0 ? 'Cantidad' : undefined}
                type="number"
                min={0.001}
                step="0.01"
                error={errors.recipeItems?.[index]?.quantity?.message}
                {...register(`recipeItems.${index}.quantity`)}
              />
              <span className="settings-recipe-row__unit">{selected?.unit ?? '—'}</span>
              <button
                type="button"
                className="settings-icon-button--ghost settings-icon-button--danger"
                aria-label="Quitar insumo de la receta"
                onClick={() => onRemove(index)}
              >
                <Trash2 size={16} />
              </button>
            </div>
          )
        })}
      </div>
      {fields.length > 0 ? (
        <p className="settings-recipe-cost">Costo estimado de receta: {formatCurrency(estimatedCost)}</p>
      ) : null}
    </div>
  )
}
