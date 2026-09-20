# Contrato Backend — Módulo Mesas / Comandas (pendiente de confirmar)

El frontend consume estas operaciones en `src/modules/tables/services/`.
Mientras `VITE_USE_MOCKS` no sea `false`, el estado operativo vive en memoria
(`tables.mocks.ts`) y el catálogo/pagos/motivos se leen del módulo de Configuración.

Las rutas **aún no existen** en Laravel. Este documento es el JSON que el
frontend espera para cada acción.

## Convenciones

- Base URL: `VITE_API_URL` (ej. `http://localhost:8000/api`)
- Header: `Authorization: Bearer <token>`
- Content-Type: `application/json`
- Fechas: ISO-8601 (`2026-09-14T20:15:00-05:00`)
- Montos: `number` con 2 decimales (ej. `38.00`)
- IDs: `string` UUID o ulid

**Laravel debe responder en `snake_case`.** El frontend mapea a camelCase
solo en el servicio (igual que auth/dashboard).

### Éxito (siempre)

```json
{
  "success": true,
  "message": "Operación realizada correctamente",
  "data": {}
}
```

### Validación HTTP 422

```json
{
  "success": false,
  "message": "Existen errores de validación",
  "errors": {
    "diner_count": ["Indica al menos 1 comensal."]
  }
}
```

### Negocio HTTP 409 (mesa ocupada, cuenta pagada, saldo pendiente, etc.)

```json
{
  "success": false,
  "message": "No se puede liberar la mesa mientras existan cuentas abiertas o con saldo."
}
```

### No encontrado HTTP 404

```json
{
  "success": false,
  "message": "La mesa no existe."
}
```

DELETE exitoso: HTTP 200 con `"data": null` (o HTTP 204; si es 204, sin body).

---

## Conceptos (no mezclar)

| Entidad | Significado |
|---------|-------------|
| Mesa | Recurso físico. `AVAILABLE` \| `OCCUPIED` \| `PAYMENT_PENDING` \| `OUT_OF_SERVICE` |
| Sesión | Atención abierta: mesero, comensales, horarios |
| Cuenta | Quién paga. `OPEN` \| `PARTIALLY_PAID` \| `PAID` \| `CANCELLED` |
| Comanda (`order`) | Lo solicitado/preparado. Varias por sesión |
| Item de comanda | Producto hacia un `kitchen_area` |
| `account_item_allocation` | Asignación financiera. **No duplica** el `order_item` |
| Pago | Abono a una cuenta. Varios métodos permitidos |

Al abrir mesa se crea automáticamente **Cuenta General**.

En Laravel, declarar `GET /tables/waiters` **antes** de `GET /tables/{id}`.

---

## Modelos reutilizables

### `table`

```json
{
  "id": "tbl-5",
  "code": "M-05",
  "name": "M-05",
  "capacity": 4,
  "status": "OCCUPIED",
  "is_active": true,
  "occupied_since": "2026-09-14T20:10:00-05:00",
  "diner_count": 3,
  "waiter_name": "Juan Pérez",
  "current_session_id": "ses-01",
  "pending_balance": 94.60
}
```

Mesa libre: `occupied_since`, `diner_count`, `waiter_name`, `current_session_id` = `null`, `pending_balance` = `0`.

### `session`

```json
{
  "id": "ses-01",
  "table_id": "tbl-5",
  "waiter_id": "waiter-1",
  "waiter_name": "Juan Pérez",
  "diner_count": 3,
  "notes": "Cumpleaños",
  "opened_at": "2026-09-14T20:10:00-05:00",
  "closed_at": null,
  "status": "OPEN",
  "command_count": 2,
  "consumed_total": 94.60
}
```

`status`: `OPEN` \| `CLOSED`

### `diner`

```json
{
  "id": "din-01",
  "session_id": "ses-01",
  "name": "Comensal 1",
  "account_id": "acc-01"
}
```

### `account`

```json
{
  "id": "acc-01",
  "session_id": "ses-01",
  "table_id": "tbl-5",
  "name": "Cuenta General",
  "diner_count": 3,
  "assigned_diner_ids": [],
  "status": "OPEN",
  "subtotal": 80.17,
  "tax_amount": 14.43,
  "service_charge": 0,
  "total": 94.60,
  "paid_amount": 0,
  "pending_balance": 94.60,
  "is_general": true
}
```

### `allocation`

```json
{
  "id": "alc-01",
  "account_id": "acc-01",
  "order_item_id": "itm-01",
  "quantity": 1,
  "amount": 38.00
}
```

`quantity` y `amount` pueden ser fracciones del item original (dividir valor sin duplicar el `order_item`).

### `order_item`

```json
{
  "id": "itm-01",
  "order_id": "ord-01",
  "account_id": "acc-01",
  "product_id": "dish-12",
  "product_name": "Lomo Saltado",
  "product_image_url": "https://...",
  "kitchen_area_id": "area-hot",
  "kitchen_area_name": "Cocina Caliente",
  "kitchen_area_color": "red",
  "unit_price": 38.00,
  "quantity": 1,
  "line_total": 38.00,
  "modifiers": [
    {
      "group_id": "mod-cooking",
      "group_name": "Término",
      "option_id": "term-three-quarters",
      "option_name": "3/4",
      "price_delta": 0
    }
  ],
  "removed_ingredients": ["Sin cebolla"],
  "allergen_ids": ["alg-soy"],
  "allergen_warning": true,
  "allergen_acknowledged": true,
  "notes": "Sin picante, por favor.",
  "status": "IN_PREPARATION",
  "sent_at": "2026-09-14T20:15:00-05:00",
  "started_at": "2026-09-14T20:16:00-05:00",
  "ready_at": null,
  "served_at": null,
  "cancelled_at": null,
  "cancellation_reason_id": null,
  "cancellation_reason_name": null,
  "cancellation_note": null
}
```

Estados de item: `DRAFT` \| `PENDING` \| `IN_PREPARATION` \| `READY` \| `WAITING_COORDINATION` \| `READY_TO_SERVE` \| `SERVED` \| `CANCELLED`

### `order`

```json
{
  "id": "ord-01",
  "number": 1042,
  "session_id": "ses-01",
  "table_id": "tbl-5",
  "status": "SENT",
  "notes": "",
  "created_at": "2026-09-14T20:14:00-05:00",
  "sent_at": "2026-09-14T20:15:00-05:00",
  "items": []
}
```

Estados de comanda: `DRAFT` \| `SENT` \| `IN_PROGRESS` \| `COMPLETED` \| `CANCELLED`

En `GET .../service`, `items` va anidado dentro de cada `order`.

### `payment`

```json
{
  "id": "pay-01",
  "account_id": "acc-01",
  "payment_method_id": "pay-1",
  "payment_method_name": "Efectivo (Caja)",
  "amount": 30.00,
  "received_amount": 50.00,
  "change_amount": 20.00,
  "reference": null,
  "created_at": "2026-09-14T21:05:00-05:00"
}
```

### `service` (snapshot de la mesa abierta)

```json
{
  "table": {},
  "session": {},
  "diners": [],
  "accounts": [],
  "allocations": [],
  "orders": [],
  "payments": [],
  "tax_percent": 18,
  "include_tax_in_prices": true,
  "service_charge_percent": 0
}
```

Si la mesa está libre, `session` es `null` y los arrays van vacíos.

---

## Endpoints

### 1. GET `/api/tables`

Listado del salón con estado operativo. Sin zonas/ambientes.

**Request:** sin body.

**Response 200:**

```json
{
  "success": true,
  "message": "Mesas obtenidas",
  "data": [
    {
      "id": "tbl-1",
      "code": "M-01",
      "name": "M-01",
      "capacity": 4,
      "status": "AVAILABLE",
      "is_active": true,
      "occupied_since": null,
      "diner_count": null,
      "waiter_name": null,
      "current_session_id": null,
      "pending_balance": 0
    },
    {
      "id": "tbl-3",
      "code": "M-03",
      "name": "M-03",
      "capacity": 4,
      "status": "OCCUPIED",
      "is_active": true,
      "occupied_since": "2026-09-14T19:22:00-05:00",
      "diner_count": 4,
      "waiter_name": "Juan Pérez",
      "current_session_id": "ses-01",
      "pending_balance": 94.60
    },
    {
      "id": "tbl-8",
      "code": "M-08",
      "name": "M-08",
      "capacity": 4,
      "status": "PAYMENT_PENDING",
      "is_active": true,
      "occupied_since": "2026-09-14T18:30:00-05:00",
      "diner_count": 3,
      "waiter_name": "Juan Pérez",
      "current_session_id": "ses-02",
      "pending_balance": 80.00
    },
    {
      "id": "tbl-12",
      "code": "M-12",
      "name": "M-12",
      "capacity": 8,
      "status": "OUT_OF_SERVICE",
      "is_active": false,
      "occupied_since": null,
      "diner_count": null,
      "waiter_name": null,
      "current_session_id": null,
      "pending_balance": 0
    }
  ]
}
```

Permiso: `mesas.ver`

---

### 2. GET `/api/tables/waiters`

Meseros para el select de abrir mesa.

**Response 200:**

```json
{
  "success": true,
  "data": [
    { "id": "waiter-1", "name": "Juan Pérez" },
    { "id": "waiter-2", "name": "María López" }
  ]
}
```

---

### 3. GET `/api/tables/{id}`

Ficha de una mesa (mismo objeto `table`).

**Response 200:** `{ "success": true, "data": { ...table } }`  
**404:** mesa inexistente.

---

### 4. GET `/api/tables/{id}/service`

Pantalla operacional completa.

**Response 200:**

```json
{
  "success": true,
  "data": {
    "table": {
      "id": "tbl-5",
      "code": "M-05",
      "name": "M-05",
      "capacity": 4,
      "status": "OCCUPIED",
      "is_active": true,
      "occupied_since": "2026-09-14T20:10:00-05:00",
      "diner_count": 3,
      "waiter_name": "Juan Pérez",
      "current_session_id": "ses-01",
      "pending_balance": 94.60
    },
    "session": {
      "id": "ses-01",
      "table_id": "tbl-5",
      "waiter_id": "waiter-1",
      "waiter_name": "Juan Pérez",
      "diner_count": 3,
      "notes": "",
      "opened_at": "2026-09-14T20:10:00-05:00",
      "closed_at": null,
      "status": "OPEN",
      "command_count": 1,
      "consumed_total": 94.60
    },
    "diners": [],
    "accounts": [
      {
        "id": "acc-01",
        "session_id": "ses-01",
        "table_id": "tbl-5",
        "name": "Cuenta General",
        "diner_count": 3,
        "assigned_diner_ids": [],
        "status": "OPEN",
        "subtotal": 80.17,
        "tax_amount": 14.43,
        "service_charge": 0,
        "total": 94.60,
        "paid_amount": 0,
        "pending_balance": 94.60,
        "is_general": true
      }
    ],
    "allocations": [
      {
        "id": "alc-01",
        "account_id": "acc-01",
        "order_item_id": "itm-01",
        "quantity": 1,
        "amount": 38.00
      }
    ],
    "orders": [
      {
        "id": "ord-01",
        "number": 1042,
        "session_id": "ses-01",
        "table_id": "tbl-5",
        "status": "SENT",
        "notes": "",
        "created_at": "2026-09-14T20:14:00-05:00",
        "sent_at": "2026-09-14T20:15:00-05:00",
        "items": [
          {
            "id": "itm-01",
            "order_id": "ord-01",
            "account_id": "acc-01",
            "product_id": "dish-12",
            "product_name": "Lomo Saltado",
            "product_image_url": null,
            "kitchen_area_id": "area-hot",
            "kitchen_area_name": "Cocina Caliente",
            "kitchen_area_color": "red",
            "unit_price": 38.00,
            "quantity": 1,
            "line_total": 38.00,
            "modifiers": [
              {
                "group_id": "mod-cooking",
                "group_name": "Término",
                "option_id": "term-three-quarters",
                "option_name": "3/4",
                "price_delta": 0
              }
            ],
            "removed_ingredients": [],
            "allergen_ids": [],
            "allergen_warning": false,
            "allergen_acknowledged": false,
            "notes": "",
            "status": "PENDING",
            "sent_at": "2026-09-14T20:15:00-05:00",
            "started_at": null,
            "ready_at": null,
            "served_at": null,
            "cancelled_at": null,
            "cancellation_reason_id": null,
            "cancellation_reason_name": null,
            "cancellation_note": null
          }
        ]
      }
    ],
    "payments": [],
    "tax_percent": 18,
    "include_tax_in_prices": true,
    "service_charge_percent": 0
  }
}
```

---

### 5. POST `/api/tables/{id}/open`

Abre la mesa: `OCCUPIED`, registra hora/mesero/comensales, crea **Cuenta General**, devuelve el snapshot.

**Request:**

```json
{
  "diner_count": 4,
  "waiter_id": "waiter-1",
  "waiter_name": "Juan Pérez",
  "notes": "Mesa junto a la ventana",
  "service_mode": "COORDINATED"
}
```

`notes` opcional. `{id}` en la URL es la mesa; no hace falta `table_id` en el body.

**Response 201/200:** mismo `data` que `GET /tables/{id}/service`.

**422:** `diner_count` < 1 o > capacidad, `waiter_id` vacío.  
**409:** mesa ocupada o fuera de servicio.

Permiso: `mesas.sesion`

---

### 6. POST `/api/tables/{id}/close`

Cierra sesión y deja la mesa `AVAILABLE`.

**Request:** sin body.

**Response 200:**

```json
{
  "success": true,
  "message": "Mesa liberada",
  "data": {
    "session": {
      "id": "ses-01",
      "table_id": "tbl-5",
      "waiter_id": "waiter-1",
      "waiter_name": "Juan Pérez",
      "diner_count": 3,
      "notes": "",
      "opened_at": "2026-09-14T20:10:00-05:00",
      "closed_at": "2026-09-14T22:05:00-05:00",
      "status": "CLOSED",
      "command_count": 2,
      "consumed_total": 146.00
    },
    "table": {
      "id": "tbl-5",
      "code": "M-05",
      "name": "M-05",
      "capacity": 4,
      "status": "AVAILABLE",
      "is_active": true,
      "occupied_since": null,
      "diner_count": null,
      "waiter_name": null,
      "current_session_id": null,
      "pending_balance": 0
    }
  }
}
```

**409:** hay cuentas con `pending_balance > 0`, o existe borrador con items.

Permiso: `mesas.sesion`

---

### 7. GET `/api/catalog/products`

Catálogo operativo (no el CRUD de settings). Modificadores y alérgenos **desde configuración**, no hardcodeados en UI.

**Response 200:**

```json
{
  "success": true,
  "data": {
    "products": [
      {
        "id": "dish-12",
        "name": "Lomo Saltado",
        "description": "Lomo salteado con cebolla, tomate, papas y arroz.",
        "price": 38.00,
        "category_id": "Platos Fuertes / Fondos",
        "category_name": "Platos Fuertes / Fondos",
        "kitchen_area_id": "area-hot",
        "kitchen_area_name": "Cocina Caliente",
        "kitchen_area_color": "red",
        "image_url": "https://...",
        "available": true,
        "time_minutes": 15,
        "allergen_ids": ["alg-soy"],
        "modifier_group_ids": ["mod-cooking", "mod-sides", "mod-restrictions"]
      }
    ],
    "categories": [
      {
        "id": "Platos Fuertes / Fondos",
        "name": "Platos Fuertes / Fondos",
        "short_name": "Fondos"
      },
      {
        "id": "Entradas y Piques",
        "name": "Entradas y Piques",
        "short_name": "Entradas"
      }
    ],
    "modifier_groups": [
      {
        "id": "mod-cooking",
        "name": "Término",
        "dish_modifier_name": "Término de Cocción",
        "selection": "single",
        "required": true,
        "options": [
          { "id": "term-half", "name": "1/2", "price_delta": 0 },
          { "id": "term-three-quarters", "name": "3/4", "price_delta": 0 },
          { "id": "term-well", "name": "Bien cocido", "price_delta": 0 }
        ]
      },
      {
        "id": "mod-sides",
        "name": "Acompañamiento",
        "dish_modifier_name": "Acompañamiento Extra",
        "selection": "multiple",
        "required": false,
        "options": [
          { "id": "side-fries", "name": "Papas", "price_delta": 0 },
          { "id": "side-rice", "name": "Arroz", "price_delta": 0 },
          { "id": "side-salad", "name": "Ensalada", "price_delta": 4 }
        ]
      }
    ],
    "allergens": [
      {
        "id": "alg-soy",
        "code": "SOY",
        "name": "Soya",
        "contains_label": "salsa de soya"
      },
      {
        "id": "alg-gluten",
        "code": "GLUTEN",
        "name": "Gluten",
        "contains_label": "trigo / gluten"
      }
    ],
    "kitchen_areas": [
      {
        "id": "area-hot",
        "name": "Cocina Caliente",
        "color": "red",
        "target_time_minutes": 15
      },
      {
        "id": "area-cold",
        "name": "Cocina Fría",
        "color": "blue",
        "target_time_minutes": 15
      },
      {
        "id": "area-bar",
        "name": "Barra",
        "color": "green",
        "target_time_minutes": 15
      }
    ]
  }
}
```

`selection`: `single` \| `multiple`

---

### 8. POST `/api/accounts`

Nueva cuenta en la sesión (además de Cuenta General).

**Request:**

```json
{
  "session_id": "ses-01",
  "name": "Pareja ventana",
  "diner_count": 2,
  "assigned_diner_ids": []
}
```

`assigned_diner_ids` opcional.

**Response 201:**

```json
{
  "success": true,
  "message": "Cuenta creada",
  "data": {
    "id": "acc-02",
    "session_id": "ses-01",
    "table_id": "tbl-5",
    "name": "Pareja ventana",
    "diner_count": 2,
    "assigned_diner_ids": [],
    "status": "OPEN",
    "subtotal": 0,
    "tax_amount": 0,
    "service_charge": 0,
    "total": 0,
    "paid_amount": 0,
    "pending_balance": 0,
    "is_general": false
  }
}
```

Permiso: `cuentas.gestionar`

---

### 9. POST `/api/accounts/{id}/split`

`{id}` = cuenta origen. Tres estrategias. **No duplicar `order_item`**: crear/mover `allocations`.

#### 9a. Por productos

**Request:**

```json
{
  "strategy": "BY_PRODUCTS",
  "targets": [
    {
      "account_id": null,
      "name": "Cuenta 2",
      "diner_count": 1,
      "allocations": [
        { "order_item_id": "itm-02", "quantity": 1, "amount": 42.00 }
      ]
    }
  ]
}
```

`account_id` null o omitido = crear cuenta nueva.  
`quantity` / `amount` opcionales: si se omiten, se mueve el allocation completo.

#### 9b. Por monto

**Request:**

```json
{
  "strategy": "BY_AMOUNT",
  "targets": [
    { "name": "Cuenta 2", "diner_count": 1, "amount": 40.00 }
  ]
}
```

El backend reparte `amount` proporcional en allocations del mismo `order_item_id`.

#### 9c. Partes iguales

**Request:**

```json
{
  "strategy": "EQUAL_PARTS",
  "parts": 3
}
```

La cuenta origen es la parte 1; se crean `parts - 1` cuentas. Cada allocation se divide.

**Response 200:** array de **todas** las cuentas de la sesión (ya recalculadas):

```json
{
  "success": true,
  "message": "Cuenta dividida",
  "data": [
    { "id": "acc-01", "name": "Cuenta General", "status": "OPEN", "total": 54.60, "pending_balance": 54.60 },
    { "id": "acc-02", "name": "Cuenta 2", "status": "OPEN", "total": 40.00, "pending_balance": 40.00 }
  ]
}
```

(Campos completos de `account` en cada elemento.)

**409:** cuenta `PAID` o `CANCELLED`.

---

### 10. POST `/api/accounts/{id}/items`

Mover un item a la cuenta `{id}` (destino). Solo cobro; **no cambia comanda ni cocina**.

**Request:**

```json
{
  "order_item_id": "itm-01",
  "quantity": 1
}
```

`quantity` es opcional. Si se omite, se mueve el allocation completo. Si el item tiene más de una unidad, `quantity` permite trasladar solo parte del consumo **sin duplicar** el `order_item` ni alterar cocina.

Para un traslado parcial a una cuenta ya creada, el frontend también puede usar `POST /api/accounts/{origen}/split` con `strategy: "BY_PRODUCTS"`, `account_id` destino y `quantity`.

**Response 200:**

```json
{
  "success": true,
  "message": "Producto movido",
  "data": null
}
```

**409:** cuenta destino pagada, item cancelado, o allocation ya pagada.

Permiso: `cuentas.gestionar`

---

### 11. POST `/api/accounts/{id}/pre-bill`

Pre-cuenta. **No cierra** la cuenta. Puede marcar la mesa `PAYMENT_PENDING`.

**Request:** sin body.

**Response 200:**

```json
{
  "success": true,
  "data": {
    "account_id": "acc-01",
    "account_name": "Cuenta General",
    "table_code": "M-05",
    "diner_count": 3,
    "items": [
      {
        "order_item_id": "itm-01",
        "name": "Lomo Saltado",
        "quantity": 1,
        "unit_price": 38.00,
        "line_total": 38.00,
        "modifiers": ["3/4", "Papas", "Arroz"]
      },
      {
        "order_item_id": "itm-02",
        "name": "Ceviche Clásico de Corvina",
        "quantity": 1,
        "unit_price": 42.00,
        "line_total": 42.00,
        "modifiers": ["Medio"]
      }
    ],
    "subtotal": 80.17,
    "tax_percent": 18,
    "tax_amount": 14.43,
    "include_tax_in_prices": true,
    "service_charge_percent": 0,
    "service_charge": 0,
    "total": 94.60,
    "paid_amount": 0,
    "pending_balance": 94.60,
    "generated_at": "2026-09-14T21:00:00-05:00"
  }
}
```

---

### 12. POST `/api/accounts/{id}/payments`

Varios métodos en un mismo request. Métodos desde `GET /api/settings/payment-methods` (solo `is_active: true`). **No hardcodear** Efectivo/Yape/Plin.

**Request:**

```json
{
  "lines": [
    {
      "payment_method_id": "pay-1",
      "amount": 30.00,
      "received_amount": 50.00,
      "reference": null
    },
    {
      "payment_method_id": "pay-2",
      "amount": 50.00,
      "received_amount": 50.00,
      "reference": "AUTH-8891"
    },
    {
      "payment_method_id": "pay-4",
      "amount": 14.60,
      "received_amount": 14.60,
      "reference": "YAPE-10293"
    }
  ]
}
```

- `amount`: aplicado a la cuenta  
- `received_amount`: lo que entregó el cliente (efectivo puede ser mayor)  
- `reference`: obligatorio si el método tiene `requires_reference: true`

**Response 200:**

```json
{
  "success": true,
  "message": "Pago registrado",
  "data": [
    {
      "id": "pay-01",
      "account_id": "acc-01",
      "payment_method_id": "pay-1",
      "payment_method_name": "Efectivo (Caja)",
      "amount": 30.00,
      "received_amount": 50.00,
      "change_amount": 20.00,
      "reference": null,
      "created_at": "2026-09-14T21:05:00-05:00"
    },
    {
      "id": "pay-02",
      "account_id": "acc-01",
      "payment_method_id": "pay-2",
      "payment_method_name": "Tarjeta Visa",
      "amount": 50.00,
      "received_amount": 50.00,
      "change_amount": 0,
      "reference": "AUTH-8891",
      "created_at": "2026-09-14T21:05:01-05:00"
    }
  ]
}
```

Después el backend recalcula:

- `paid_amount < total` → cuenta `PARTIALLY_PAID`  
- `pending_balance = 0` → cuenta `PAID`

Permiso: `ventas.cobrar`

---

### 13. POST `/api/orders/drafts`

Obtiene el borrador de la sesión o lo crea. Una sesión tiene **como máximo un** `DRAFT`. Tras enviar, el siguiente pedido crea otra comanda.

**Request:**

```json
{
  "session_id": "ses-01"
}
```

**Response 200/201:** objeto `order` con `status: "DRAFT"` e `items` (puede ir `[]`).

`service_mode` nace en `null`: esta comanda hereda la modalidad de la sesión hasta que se persista un valor propio.

```json
{
  "success": true,
  "data": {
    "id": "ord-99",
    "number": 1059,
    "session_id": "ses-01",
    "table_id": "tbl-5",
    "status": "DRAFT",
    "notes": "",
    "service_mode": null,
    "created_at": "2026-09-14T21:10:00-05:00",
    "sent_at": null,
    "items": []
  }
}
```

Permiso: `comandas.crear`

---

### 13b. PATCH `/api/orders/{id}`

Actualiza un **borrador**. No modifica la modalidad de la mesa ni comandas ya enviadas.

**Request:**

```json
{
  "service_mode": "AS_READY"
}
```

`service_mode`: `AS_READY` | `COORDINATED`. Una vez persistido, el GET de servicio debe devolver ese valor y no reescribirlo con el default de la sesión.

**Response 200:** objeto `order`.

**409:** la comanda ya no es `DRAFT`, o la mesa no está abierta.

Permiso: `comandas.modificar`

---

### 14. POST `/api/orders/{id}/items`

Agregar producto al borrador `{id}`. Las alergias van en el **item**, no en la mesa.

**Request:**

```json
{
  "account_id": "acc-01",
  "product_id": "dish-12",
  "quantity": 1,
  "modifiers": [
    {
      "group_id": "mod-cooking",
      "group_name": "Término",
      "option_id": "term-three-quarters",
      "option_name": "3/4",
      "price_delta": 0
    },
    {
      "group_id": "mod-sides",
      "group_name": "Acompañamiento",
      "option_id": "side-fries",
      "option_name": "Papas",
      "price_delta": 0
    }
  ],
  "removed_ingredients": ["Sin cebolla"],
  "allergen_ids": ["alg-soy"],
  "allergen_acknowledged": true,
  "notes": "Sin picante, por favor."
}
```

El backend debe:

1. Calcular `line_total` (precio + `price_delta` × cantidad)  
2. Poner `allergen_warning: true` si `allergen_ids` ∩ alérgenos del producto  
3. Crear `allocation` a `account_id`  
4. Copiar `kitchen_area_*` del producto  

**Response 201:** objeto `order_item` con `status: "DRAFT"`.

**409:** la comanda ya no es `DRAFT`, o la cuenta está `PAID`.

---

### 15. PATCH `/api/order-items/{id}`

Editar solo si el item está `DRAFT`. Campos opcionales.

**Request:**

```json
{
  "quantity": 2,
  "modifiers": [],
  "removed_ingredients": ["Sin tomate"],
  "allergen_ids": [],
  "allergen_acknowledged": false,
  "notes": "",
  "account_id": "acc-02"
}
```

**Response 200:** `order_item` actualizado. Recalcular `line_total` y allocations.

Permiso: `comandas.modificar`

---

### 16. DELETE `/api/order-items/{id}`

Quitar item `DRAFT` (sin motivo). También borrar sus allocations.

**Response 200:**

```json
{
  "success": true,
  "message": "Producto eliminado",
  "data": null
}
```

**409:** el item ya no es `DRAFT` (usar cancel).

---

### 17. POST `/api/orders/{id}/send`

Confirma la comanda y la envía a cocina. El backend enruta por `kitchen_area` de cada item. Los precios, modificadores, impuestos y disponibilidad se validan en servidor; no se confía en importes del cliente.

**Request:** body opcional. Si `service_mode` viene informado, se congela en **esta** comanda. Si no viene, se usa `order.service_mode` o, si es `null`, el de la sesión. No se altera `table_sessions.service_mode` ni comandas anteriores.

```json
{
  "service_mode": "AS_READY"
}
```

Al confirmar la transacción:

1. `orders.service_mode` queda con el valor efectivo.
2. Cada `order_item.service_mode` copia ese valor (lo consumen KDS y Pase / Entrega).
3. Se publican los eventos de cocina **después del commit**.

**Response 200:** `order` con `status: "SENT"`, `sent_at` ISO, `service_mode` efectivo, e items en `PENDING` (salvo cancelados).

```json
{
  "success": true,
  "message": "Comanda enviada a cocina",
  "data": {
    "id": "ord-01",
    "number": 1042,
    "session_id": "ses-01",
    "table_id": "tbl-5",
    "status": "SENT",
    "notes": "",
    "created_at": "2026-09-14T20:14:00-05:00",
    "sent_at": "2026-09-14T20:15:00-05:00",
    "items": [
      {
        "id": "itm-01",
        "status": "PENDING",
        "kitchen_area_id": "area-hot",
        "kitchen_area_name": "Cocina Caliente"
      },
      {
        "id": "itm-02",
        "status": "PENDING",
        "kitchen_area_id": "area-cold",
        "kitchen_area_name": "Cocina Fría"
      },
      {
        "id": "itm-03",
        "status": "PENDING",
        "kitchen_area_id": "area-bar",
        "kitchen_area_name": "Barra"
      }
    ]
  }
}
```

(Items con el resto de campos de `order_item`.)

**409:** comanda vacía o ya enviada.

Tras el send, el frontend vuelve a `GET /tables/{id}/service`, **no** al listado.

---

### 18. POST `/api/order-items/{id}/cancel`

Cancelar item ya enviado. Motivos: `GET /api/settings/reasons?kind=cancellation` (solo `is_active`). **No hardcodear.**

- `DRAFT` → usar DELETE, no este endpoint  
- `PENDING` → cancelar con motivo  
- `IN_PREPARATION` → permitir, puede generar merma (el frontend avisa)  
- `SERVED` / `CANCELLED` → 409  

**Request:**

```json
{
  "reason_id": "reason-c1",
  "note": "Se digitó el plato equivocado"
}
```

`note` obligatorio si el motivo tiene `requires_note: true`.

**Response 200:** `order_item` con `status: "CANCELLED"`, `cancelled_at`, `cancellation_reason_id`, `cancellation_reason_name`, `cancellation_note`. Quitar o anular allocations y recalcular cuentas.

Si todos los items de la comanda quedan cancelados, `order.status = "CANCELLED"`.

Permiso: `comandas.cancelar`

---

### 19. POST `/api/order-items/{id}/serve`

Marcar servido (`READY` \| `READY_TO_SERVE` \| `WAITING_COORDINATION`).

**Request:** sin body.

**Response 200:** `order_item` con `status: "SERVED"` y `served_at`.

---

## Maestros que ya existen (reutilizar)

No redefinirlos aquí. Ver `docs/backend-settings-contract.md`.

| Método | Ruta | Uso en este módulo |
|--------|------|--------------------|
| GET | `/api/settings/payment-methods` | Métodos de cobro |
| GET | `/api/settings/reasons?kind=cancellation` | Motivos de cancelación |
| GET | `/api/settings/taxes` | IGV / precios con impuesto |
| GET | `/api/settings/dishes` | Origen del catálogo |
| GET | `/api/settings/kitchen-areas` | Destino cocina / barra |

Ejemplo de método de pago (settings):

```json
{
  "id": "pay-1",
  "code": "CASH",
  "name": "Efectivo (Caja)",
  "description": "Caja Física",
  "requires_reference": false,
  "allows_change": true,
  "is_active": true
}
```

Ejemplo de motivo:

```json
{
  "id": "reason-c1",
  "kind": "cancellation",
  "code": "ERROR_MESERO",
  "name": "Error al digitar del mesero",
  "description": "Se ingresó una orden equivocada en comanda",
  "requires_note": false,
  "is_active": true
}
```

---

## Mapeo snake_case → camelCase (solo en el servicio)

| Laravel | Frontend |
|---------|----------|
| `is_active` | `isActive` |
| `occupied_since` | `occupiedSince` |
| `diner_count` | `dinerCount` |
| `waiter_name` / `waiter_id` | `waiterName` / `waiterId` |
| `current_session_id` | `currentSessionId` |
| `pending_balance` | `pendingBalance` |
| `opened_at` / `closed_at` / `sent_at` | `openedAt` / `closedAt` / `sentAt` |
| `command_count` | `commandCount` |
| `consumed_total` | `consumedTotal` |
| `session_id` / `table_id` | `sessionId` / `tableId` |
| `assigned_diner_ids` | `assignedDinerIds` |
| `tax_amount` / `tax_percent` | `taxAmount` / `taxPercent` |
| `service_charge` / `service_charge_percent` | `serviceCharge` / `serviceChargePercent` |
| `paid_amount` | `paidAmount` |
| `is_general` | `isGeneral` |
| `order_item_id` | `orderItemId` |
| `product_id` / `product_name` / `product_image_url` | `productId` / `productName` / `productImageUrl` |
| `kitchen_area_id` / `_name` / `_color` | `kitchenAreaId` / `Name` / `Color` |
| `unit_price` / `line_total` / `price_delta` | `unitPrice` / `lineTotal` / `priceDelta` |
| `removed_ingredients` | `removedIngredients` |
| `allergen_ids` / `allergen_warning` / `allergen_acknowledged` | `allergenIds` / `allergenWarning` / `allergenAcknowledged` |
| `include_tax_in_prices` | `includeTaxInPrices` |
| `payment_method_id` / `_name` | `paymentMethodId` / `Name` |
| `received_amount` / `change_amount` | `receivedAmount` / `changeAmount` |
| `modifier_groups` / `kitchen_areas` | `modifierGroups` / `kitchenAreas` |
| `time_minutes` / `target_time_minutes` | `timeMinutes` / `targetTimeMinutes` |
| `contains_label` | `containsLabel` |
| `short_name` | `shortName` |
| `dish_modifier_name` | `dishModifierName` |
| `image_url` | `imageUrl` |
| `requires_reference` / `allows_change` | `requiresReference` / `allowsChange` |

---

## Reglas de negocio

- Mesa no se libera con cuentas `OPEN` o `PARTIALLY_PAID` y `pending_balance > 0`.
- Mover un item entre cuentas no altera la comanda ni cocina.
- Una comanda puede mezclar áreas; el backend enruta por `kitchen_area`.
- Métodos de pago y motivos **no** van hardcodeados.
- Alergias se guardan en el `order_item`.
- `service_mode` de comanda es independiente del de la mesa: un envío individual no cambia la atención ni los siguientes borradores.
- Tras `send`, el cliente recarga el detalle de mesa, no el listado.

## Cómo sustituir los mocks

1. Implementar estos endpoints (o ajustar `API_ENDPOINTS` si cambian las rutas).
2. Agregar mappers DTO snake_case → camelCase **solo en los services**.
3. Poner `VITE_USE_MOCKS=false`.
4. Las pantallas no deben tocarse.
