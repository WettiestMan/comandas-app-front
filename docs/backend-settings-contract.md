# Contrato Backend — Módulo de Configuraciones (pendiente de confirmar)

El frontend ya consume estas operaciones a través de `src/modules/settings/services/settings.service.ts`.
Mientras `VITE_USE_MOCKS` no sea `false`, los datos viven en memoria de sesión
(`settings.mocks.ts`) y **no se llama a Laravel**.

Las rutas siguientes **no existen aún** en el backend. Son la propuesta del frontend
según las pantallas implementadas. Confirmar nombres, snake_case y paginación antes
de apagar los mocks.

Formato global: `{ "success": true, "message": "...", "data": ... }`.
Errores de validación: HTTP 422 con `{ "success": false, "message": "...", "errors": { "campo": ["..."] } }`.

## Cómo sustituir los mocks

1. Implementar los endpoints (o ajustar `API_ENDPOINTS.settings` si cambian).
2. Si Laravel usa snake_case, agregar mappers DTO → camelCase **solo en el servicio**.
3. Poner `VITE_USE_MOCKS=false`.
4. Las pantallas no deben tocarse.

## Endpoints propuestos

| Método | Ruta | Uso |
|--------|------|-----|
| GET/PUT | `/api/settings/restaurant` | Parámetros del restaurante |
| GET/POST | `/api/settings/branches` | Sedes |
| PUT/DELETE | `/api/settings/branches/:id` | Editar / eliminar sede |
| GET/POST | `/api/settings/kitchen-areas` | Áreas KDS |
| PUT/DELETE | `/api/settings/kitchen-areas/:id` | Editar / eliminar área |
| GET/POST | `/api/settings/dishes` | Platos (`search`, `page`, `pageSize`, `sortBy`, `sortDir`, `category`, `kitchenAreaId`) |
| PUT/DELETE | `/api/settings/dishes/:id` | Editar / eliminar plato |
| POST | `/api/settings/dishes/:id/duplicate` | Duplicar plato |
| GET/POST | `/api/settings/warehouses` | Almacenes |
| PUT/DELETE | `/api/settings/warehouses/:id` | Editar / eliminar almacén |
| GET/POST | `/api/settings/supplies` | Insumos (mismos query params de listado) |
| PUT/DELETE | `/api/settings/supplies/:id` | Editar / eliminar insumo |
| GET/POST | `/api/settings/payment-methods` | Métodos de pago |
| PUT/DELETE | `/api/settings/payment-methods/:id` | Editar / eliminar / activar |
| GET/PUT | `/api/settings/taxes` | IGV y prefijo de comprobante |
| GET/POST | `/api/settings/reasons?kind=cancellation\|waste` | Motivos |
| PUT/DELETE | `/api/settings/reasons/:id` | Editar / eliminar / activar |
| GET/POST | `/api/settings/order-statuses` | Estados de pedido |
| PUT/DELETE | `/api/settings/order-statuses/:id` | Editar / eliminar |
| PATCH | `/api/settings/order-statuses/reorder` | `{ "ids": ["..."] }` |
| GET/PUT | `/api/settings/general` | Flags operativos |
| GET | `/api/settings/checklist` | Checklist de puesta en marcha (opcional; el mock lo deriva) |
| GET/POST | `/api/settings/zones` | Ambientes |
| PUT/DELETE | `/api/settings/zones/:id` | Editar / eliminar ambiente |
| GET/POST | `/api/settings/tables` | Mesas del mapa |
| PUT/DELETE | `/api/settings/tables/:id` | Editar / eliminar mesa |
| GET/PUT | `/api/settings/schedule` | Horario semanal |

## Modelos (camelCase del frontend)

Ver `src/modules/settings/types/settings.types.ts`. Campos principales:

- **Restaurant**: `commercialName`, `legalName`, `taxId`, `phone`, `email`, `address`, `currency`, `currencySymbol`, `timezone`, `serviceChargePercent`, `applyServiceChargeToAllAccounts`
- **Dish**: `name`, `slug`, `category`, `kitchenAreaId`, `salePrice`, `cost`, `timeMinutes`, `sku`, `description`, `modifiers[]`, `allergens[]`, `recipeItemCount`
- **Supply**: `code`, `name`, `category`, `unit` (`kg` \| `L` \| `und`), `currentStock`, `minStock`, `avgCost`, `warehouseId`
- **PaymentMethod**: `code`, `name`, `description`, `requiresReference`, `allowsChange`, `isActive`
- **Reason**: `kind` (`cancellation` \| `waste`), `code`, `name`, `description`, `requiresNote`, `isActive`
- **OrderStatus**: `name`, `color`, `flowOrder`, `isVisible`

Listados paginados esperan `{ items, total, page, pageSize, totalPages }` en `data`.

## Supuestos (detalle no visible o incompleto en las capturas)

- **Checklist & General**: no había captura del contenido. Se implementó un checklist derivado del resto de maestros + flags operativos.
- **Ambientes & Mesas (Mapa)**: no había captura del plano. Se implementó un mapa por ambiente con mesas posicionadas en una grilla.
- **Horario**: la pestaña aparece en el diseño sin contenido. Se implementó un horario semanal (apertura/cierre por día).
- **Impuestos**: el tab se llama “Pagos & Impuestos” pero las capturas solo muestran métodos de pago. Se añadió IGV, prefijo de comprobante e inclusión de IGV en precios.
- **Estados de Pedido**: en las capturas es una pantalla con encabezado propio; se incorporó como pestaña del mismo módulo de Configuración para no crear otro ítem de menú.
- La sede de referencia indica “0 zonas”; el mock siembra 2 ambientes para poder probar el mapa. El contador de zonas/almacenes se recalcula al guardar.
- Reordenar estados usa botones Subir/Bajar (sin librería de drag-and-drop). El asa visual es decorativa.
- El módulo permanece restringido a rol `ADMIN` (aún no hay permiso `configuracion.*` en el contrato de auth).
