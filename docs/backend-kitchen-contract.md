# Contrato Backend — KDS / Cocina

El frontend consume estas operaciones en `src/modules/kitchen/services/kitchen.service.ts`.

Mientras `VITE_KITCHEN_USE_MOCKS` no sea `false` (valor por defecto), el KDS usa
mocks en memoria (`kitchen.mocks.ts`) aunque el resto de la app hable con Laravel
(`VITE_USE_MOCKS=false`). Cuando existan las rutas, definir
`VITE_KITCHEN_USE_MOCKS=false`.

Permisos actuales del seeder: `kds.ver`, `kds.gestionar`.
`kitchen.release_coordination` queda reservado; hoy la liberación usa `kds.gestionar`.

Una comanda **no se parte por área**. El backend enruta **ítems**. El KDS agrupa
visualmente por `order_id`.

Estados de ítem (no usar `FINALIZADO`):

`PENDING` → `IN_PREPARATION` → `READY` → (`WAITING_COORDINATION` | `READY_TO_SERVE`) → `SERVED`

Alternativos: `CANCELLED`, `REJECTED`.

Coordinación: `table_session_id` + `account_id` + `service_course`.
`AS_READY` pasa de `READY` a `READY_TO_SERVE` de inmediato.

WebSocket centralizado (`websocketClient`): `KITCHEN_ITEM_UPDATED`, `KITCHEN_READY_TO_SERVE`.

---

## Ítem canónico

```json
{
  "id": "itm-001",
  "order_id": "ord-1025",
  "order_number": "1025",
  "table_id": "tbl-12",
  "table_name": "M-12",
  "table_session_id": "ses-12",
  "account_id": "acc-12",
  "account_label": "Cuenta General",
  "waiter_name": "Juan Pérez",
  "diner_count": 4,
  "product": { "id": "prod-01", "name": "Lomo Saltado" },
  "quantity": 1,
  "kitchen_area": {
    "id": "area-hot",
    "name": "Cocina Caliente",
    "slug": "cocina-caliente",
    "color": "red"
  },
  "service_course": "MAIN",
  "service_mode": "COORDINATED",
  "status": "IN_PREPARATION",
  "preparation_time_minutes": 15,
  "warning_percent": 70,
  "delay_percent": 100,
  "sent_at": "2026-09-16T20:10:00-05:00",
  "preparation_started_at": "2026-09-16T20:13:00-05:00",
  "ready_at": null,
  "ready_to_serve_at": null,
  "served_at": null,
  "cancelled_at": null,
  "rejected_at": null,
  "modifiers": ["Término 3/4"],
  "allergens": ["Soya"],
  "removed_ingredients": ["Cebolla"],
  "notes": null,
  "cancellation_reason_name": null,
  "rejection_reason_name": null
}
```

`service_course`: `STARTER` | `MAIN` | `DESSERT` | `DRINK` | `OTHER`  
`service_mode`: `AS_READY` | `COORDINATED`

El timer de preparación empieza en `preparation_started_at`, no en `sent_at`.

---

## GET `/api/kitchen/board`

Query opcional: `area_id`.

Permiso: `kds.ver`

```json
{
  "success": true,
  "data": {
    "shift_label": "Turno de Almuerzo Activo",
    "areas": [
      { "id": "area-hot", "name": "Cocina Caliente", "slug": "cocina-caliente", "color": "red" }
    ],
    "metrics": { "pending": 8, "preparing": 5, "ready": 3, "delayed": 2 },
    "items": []
  }
}
```

## POST `/api/kitchen/items/{id}/start`

`PENDING` → `IN_PREPARATION`. Set `preparation_started_at`. Permiso: `kds.gestionar`.

## POST `/api/kitchen/items/{id}/ready`

`IN_PREPARATION` → `READY`, luego evalúa `service_mode`.
Si el grupo coordinado queda completo, promover a `READY_TO_SERVE` y emitir
`KITCHEN_READY_TO_SERVE` `{ table_name, course, count }`.

## POST `/api/kitchen/items/{id}/release`

`READY` | `WAITING_COORDINATION` → `READY_TO_SERVE`.

## POST `/api/kitchen/groups/release`

```json
{
  "table_session_id": "ses-12",
  "account_id": "acc-12",
  "service_course": "MAIN"
}
```

Respuesta: array de ítems actualizados.

## POST `/api/kitchen/items/{id}/serve`

`READY_TO_SERVE` → `SERVED`. Set `served_at`.

## POST `/api/kitchen/dispatch/serve`

```json
{ "ids": ["itm-001", "itm-002"] }
```

## POST `/api/kitchen/items/{id}/cancel`

```json
{ "reason_id": "rsn-01", "note": "El comensal se retiró" }
```

`PENDING` y `IN_PREPARATION` (con advertencia de merma en UI). Estados posteriores: 409.

## POST `/api/kitchen/items/{id}/reject`

Mismo body. No mezclar con `CANCELLED`. Incidencia de cocina.

## GET `/api/kitchen/coordination`

Query opcional: `course`.

Puede devolver `{ "groups": [...] }` o `{ "items": [...] }` (el front agrupa).

## GET `/api/kitchen/dispatch`

Solo `READY_TO_SERVE`, agrupable por mesa + course.

## GET `/api/kitchen/items/{id}/history`

```json
{
  "item": {},
  "events": [
    { "key": "sent", "label": "Pedido recibido", "at": "2026-09-16T20:10:00-05:00" }
  ],
  "durations": [
    { "key": "waitKitchen", "label": "Espera cocina", "ms": 180000 }
  ]
}
```

Si no hay `events`, el front los deriva del ítem.

## PATCH `/api/tables/{sessionId}/service-mode`

```json
{ "service_mode": "AS_READY" }
```

Permiso: `mesas.sesion`. Actualiza la sesión y los ítems activos de esa sesión.

---

## Configuración que Laravel debe persistir

- Áreas: código/slug, nombre, descripción, color, icono, orden, activo, tiempos.
- Plato: `kitchen_area_id`, `time_minutes`, `service_course`.
- General: `default_service_mode`, `allow_change_service_mode_on_open`,
  `semaphore_warning_percent`, `semaphore_delay_percent`,
  `coordination_tolerance_minutes`.
- Motivos de cancelación/rechazo desde `/settings/reasons` (no hardcode).
- `OpenTable`: persistir `service_mode` en `table_sessions`.
