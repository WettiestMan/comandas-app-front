# Contrato Backend — Cocina (preparación y pase)

El frontend consume estas operaciones en `src/modules/kitchen/services/kitchen.service.ts`.

`VITE_USE_MOCKS=false` usa Laravel. No hay Reverb/Pusher: el tiempo real es
`GET /api/kitchen/events?after_id=` (polling autenticado) más refetch de
tablero. Los eventos se escriben **después del commit**.

Permisos: `kds.ver` (consulta), `kds.gestionar` (preparar/liberar/entregar en cocina),
`comandas.modificar` (confirmar entrega desde Mesas), `mesas.ver` (eventos de salón).

## Cantidades (fuente de verdad)

`served_qty ≤ released_qty ≤ prepared_qty ≤ started_qty ≤ quantity` (unidades enviadas vigentes).

En KDS:

- `pending_qty` = aún no iniciadas
- `preparing_qty` = iniciadas y no terminadas
- `available_qty` = preparadas y aún sin entregar (`prepared_qty - served_qty`)
- `prepared_qty` = avance acumulado (una entrega no lo reduce)

`POST /kitchen/items/{id}/start` acepta `quantity` (por defecto todas las pendientes).
`POST /kitchen/items/{id}/ready` solo puede marcar unidades ya iniciadas (`preparing_qty`).

- **Salida individual (`AS_READY`)**: al preparar N, se liberan N.
- **Salida coordinada (`COORDINATED`)**: preparar no libera. La entrega conjunta espera **toda la comanda** (todas las estaciones de ese `order_id`), no otros envíos posteriores de la mesa.
- Modalidad y `service_course` se **congelan al enviar** a cocina. Cambiar la atención no altera ítems ya enviados.
- La modalidad efectiva de cada comanda sale de `orders.service_mode` (o, si el borrador sigue en `null`, de la sesión) y se copia a `order_item.service_mode` en el `send`. El default de mesa no se modifica.
- Tanda = `order_id` de la comanda enviada. Cuentas de cobro no agrupan cocina.
- Borradores (`DRAFT`) no aparecen en preparación.

Estados internos (la UI muestra etiquetas en español, no códigos):

`PENDING` → `IN_PREPARATION` → `WAITING_COORDINATION` (coordinado completo) → `READY_TO_SERVE` → `SERVED`

`READY` queda como legado. Mapeo: `READY`/`WAITING_COORDINATION` = preparación completa pendiente de liberar.

## Endpoints

| Método | Ruta | Notas |
| --- | --- | --- |
| GET | `/kitchen/board` | Preparación. Query `area_id`. |
| GET | `/kitchen/pass` | `tables` y `completed` (mesa → comanda), más `to_coordinate`, `ready_to_serve`, `served` paginado. |
| GET | `/kitchen/events` | `after_id`. |
| GET | `/kitchen/coordination` | Alias de grupos coordinados. |
| GET | `/kitchen/dispatch` | Alias de listos para entregar. |
| POST | `/kitchen/items/{id}/start` | body opcional: `quantity`, `version`, `idempotency_key` |
| POST | `/kitchen/items/{id}/ready` | incrementa `prepared_qty`; AS_READY libera |
| POST | `/kitchen/items/{id}/release` | incrementa `released_qty` |
| POST | `/kitchen/groups/release` | `table_session_id`, `order_id`, `service_course`, `partial`, `reason_id` |
| POST | `/kitchen/items/{id}/serve` | incrementa `served_qty` |
| POST | `/kitchen/dispatch/serve` | `ids` o `items[{id,quantity}]`. Solo `AS_READY`. |
| POST | `/kitchen/orders/{id}/serve` | Entrega conjunta: libera y sirve toda la comanda en una transacción. |
| POST | `/order-items/{id}/serve` | misma regla, permiso `comandas.modificar` |
| PATCH | `/tables/{table}/service-mode` | solo atención vigente, no ítems enviados |
| PATCH | `/table-sessions/{session}/service-mode` | igual |

Configuración: `default_service_mode`, `allow_change_service_mode_on_open` en `GET/PUT /settings/general`.

Migración: `2026_09_19_120000_add_kitchen_flow_quantities.php`.
