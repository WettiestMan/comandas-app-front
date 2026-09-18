# Contrato Backend — Módulo de Configuraciones (pendiente de confirmar)

El frontend consume estas operaciones en `src/modules/settings/services/settings.service.ts`.
Mientras `VITE_USE_MOCKS` no sea `false`, los datos viven en memoria
(`settings.mocks.ts`) y **no se llama a Laravel**.

Las rutas **aún no existen** en el backend. Este documento es el JSON que el
frontend espera para cada acción de las pantallas de Configuración.

El módulo está gateado por rol `ADMIN` (aún no hay permiso `configuracion.*`).

## Convenciones

- Base URL: `VITE_API_URL` (ej. `http://localhost:8000/api`)
- Header: `Authorization: Bearer <token>`
- Content-Type: `application/json`
- IDs: `string` (uuid / ulid)
- Montos: `number` (ej. `48.00`)

**Laravel debe responder en `snake_case`.** El frontend mapea a camelCase
solo en el servicio (igual que auth y mesas).

### Éxito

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
    "tax_id": ["Ingresa un RUC / ID fiscal válido."]
  }
}
```

### Negocio HTTP 409

```json
{
  "success": false,
  "message": "No se puede eliminar: hay platos asociados a esta área."
}
```

### No encontrado HTTP 404

```json
{
  "success": false,
  "message": "El recurso no existe."
}
```

DELETE exitoso: HTTP 200 con `"data": null` (o HTTP 204 sin body).

### Listados paginados (`dishes`, `supplies`)

Query: `search`, `page`, `pageSize`, `sortBy`, `sortDir` (`asc`|`desc`), más filtros propios.

`data`:

```json
{
  "items": [],
  "total": 12,
  "page": 1,
  "page_size": 8,
  "total_pages": 2
}
```

Listados no paginados (sedes, áreas, almacenes, métodos, motivos, estados): `data` es un **array**.

### Códigos correlativos (`code` / `sku`)

El backend **genera** el código en el `POST` (create). El cliente **no lo envía**. En `PUT` el código se conserva; no es editable.

| Recurso | Prefijo | Ejemplo |
|---------|---------|---------|
| Insumos | `INS` | `INS-001` |
| Platos (fondos) | `PLT` | `PLT-001` |
| Entradas | `ENT` | `ENT-001` |
| Bebidas | `BEB` | `BEB-001` |
| Postres | `POS` | `POS-001` |
| Almacenes | `ALM` | `ALM-001` |
| Sedes | `SED` | `SED-001` |
| Métodos de pago | `PAG` | `PAG-001` |
| Motivos de cancelación | `CAN` | `CAN-001` |
| Motivos de merma | `MER` | `MER-001` |
| Mesas (interno) | `MES` | `MES-001` |

El nombre visible de la mesa (`M-01`) lo escribe el usuario. `MES-*` es el código interno único.

### Datos de demostración

En `comandas-app-back`, el catálogo de prueba (restaurante, sede, horario, 4 áreas, 2 zonas, 12 mesas, 3 almacenes, 11 insumos, 12 platos con receta, 5 pagos, IGV, 10 motivos, 5 estados) se instala con:

```bash
php artisan db:seed --class=SettingsDemoSeeder
```

O desde cero (roles + usuarios + catálogo):

```bash
php artisan migrate:fresh --seed
```

El seeder es **idempotente**: no duplica registros que ya existan por nombre.

---

## Pantallas → APIs

| Pestaña UI | Rutas Laravel |
|------------|----------------|
| Restaurante & Sedes | `/settings/restaurant`, `/settings/branches` |
| Mesas & Zonas | `/settings/tables`, `/settings/zones` |
| Áreas Cocina & Tiempos | `/settings/kitchen-areas` |
| Platos & Recetas | `/settings/dishes` (+ áreas para el select) |
| Insumos & Almacenes | `/settings/warehouses`, `/settings/supplies` |
| Pagos & Impuestos | `/settings/payment-methods`, `/settings/taxes` |
| Motivos Cancel. / Merma | `/settings/reasons` |
| Estados de Pedido | `/settings/order-statuses` |
| Usuarios | `/settings/users` |
| Roles | `/settings/roles` |
| Permisos | `/settings/permissions` |

Checklist y flags generales existen en el servicio pero **no tienen pestaña propia** hoy (el mock deriva el checklist). El horario sigue en el service **sin pestaña**. Mesas y zonas se configuran en `/settings/tables`. POST/PUT de mesas envía `zone_id` (obligatorio).

---

# 1. Restaurante & Sedes

## 1.1 GET `/api/settings/restaurant`

**Request:** sin body.

**Response 200:**

```json
{
  "success": true,
  "data": {
    "id": "restaurant-1",
    "commercial_name": "Restaurante Sabores del Perú",
    "legal_name": "Sabores del Perú Gastronomía S.A.C.",
    "tax_id": "20601234567",
    "phone": "+51 (01) 445-6789",
    "email": "contacto@saboresdelperu.pe",
    "address": "Av. Larco 789, Miraflores, Lima",
    "currency": "PEN",
    "currency_symbol": "S/",
    "timezone": "America/Lima",
    "service_charge_percent": 0,
    "apply_service_charge_to_all_accounts": false
  }
}
```

## 1.2 PUT `/api/settings/restaurant`

**Request:** mismos campos **sin** `id`.

```json
{
  "commercial_name": "Restaurante Sabores del Perú",
  "legal_name": "Sabores del Perú Gastronomía S.A.C.",
  "tax_id": "20601234567",
  "phone": "+51 (01) 445-6789",
  "email": "contacto@saboresdelperu.pe",
  "address": "Av. Larco 789, Miraflores, Lima",
  "currency": "PEN",
  "currency_symbol": "S/",
  "timezone": "America/Lima",
  "service_charge_percent": 10,
  "apply_service_charge_to_all_accounts": true
}
```

**Response 200:** objeto restaurante completo (como GET).

**422:** `commercial_name`, `legal_name`, `tax_id` (mín. 8), `phone`, `email`, `address`, `currency`, `currency_symbol`, `timezone`, `service_charge_percent` (0–100).

## 1.3 GET `/api/settings/branches`

**Response 200:**

```json
{
  "success": true,
  "data": [
    {
      "id": "branch-1",
      "name": "Sede Principal Miraflores",
      "address": "Av. Larco 789, Miraflores",
      "is_primary": true,
      "zone_count": 2,
      "warehouse_count": 3
    }
  ]
}
```

`zone_count` y `warehouse_count` son calculados (solo lectura).

La UI actual edita **solo la sede principal**. El service igual soporta crear/eliminar.

## 1.4 POST `/api/settings/branches`

**Request:**

```json
{
  "name": "Sede San Isidro",
  "address": "Av. Conquistadores 500, San Isidro",
  "is_primary": false
}
```

**Response 201:** objeto `branch` (con `id`, `zone_count: 0`, `warehouse_count: 0`).

## 1.5 PUT `/api/settings/branches/{id}`

**Request:** igual que POST.

```json
{
  "name": "Sede Principal Miraflores",
  "address": "Av. Larco 789, Miraflores",
  "is_primary": true
}
```

**Response 200:** `branch` actualizado.

La pantalla “Editar sede” usa este endpoint.

## 1.6 DELETE `/api/settings/branches/{id}`

**Response 200:** `{ "success": true, "data": null }`

**409:** no dejar el restaurante sin sede, o no borrar la única `is_primary`.

---

# 2. Áreas Cocina & Tiempos

`color`: `red` | `blue` | `green` | `orange` | `purple` | `amber`

## 2.1 GET `/api/settings/kitchen-areas`

```json
{
  "success": true,
  "data": [
    {
      "id": "area-hot",
      "name": "Cocina Caliente",
      "slug": "cocina-caliente",
      "description": "Parrilla, wok y fondos calientes.",
      "icon": "flame",
      "color": "red",
      "sort_order": 1,
      "is_active": true,
      "target_time_minutes": 15,
      "warning_percent": 70,
      "delay_percent": 100
    },
    {
      "id": "area-cold",
      "name": "Cocina Fría",
      "slug": "cocina-fria",
      "color": "blue",
      "target_time_minutes": 15,
      "warning_percent": 70,
      "delay_percent": 100
    },
    {
      "id": "area-bar",
      "name": "Barra",
      "slug": "barra",
      "color": "green",
      "target_time_minutes": 15,
      "warning_percent": 70,
      "delay_percent": 100
    }
  ]
}
```

## 2.2 POST `/api/settings/kitchen-areas`

**Request:**

```json
{
  "name": "Postres",
  "slug": "postres",
  "description": "Repostería y postres de servicio.",
  "icon": "cake",
  "color": "orange",
  "sort_order": 4,
  "is_active": true,
  "target_time_minutes": 12,
  "warning_percent": 70,
  "delay_percent": 100
}
```

`slug` puede ir vacío: el backend lo genera desde `name`. Debe ser único.

**Response 201:** área con `id`.

**422:** `name` obligatorio, `target_time_minutes` ≥ 1, percents 0–100 / 0–200, `slug` duplicado.

## 2.3 PUT `/api/settings/kitchen-areas/{id}`

**Request:** igual que POST. **Response 200:** área actualizada.

## 2.4 DELETE `/api/settings/kitchen-areas/{id}`

**409** si hay platos con `kitchen_area_id` = esta área.

**Response 200:** `{ "success": true, "data": null }`

---

# 3. Platos & Recetas

### Enums (valores exactos que envía el frontend)

`category`:

- `Platos Fuertes / Fondos`
- `Entradas y Piques`
- `Bebidas y Coctelería`
- `Postres`

`modifiers[]`:

- `Término de Cocción`
- `Acompañamiento Extra`
- `Restricciones de Ingredientes`
- `Nivel de Picante`

`allergens[]`:

- `Wheat Gluten`
- `Shell Mariscos`
- `Fish Pescado`
- `Milk Lácteos`
- `Egg Huevo`
- `Nut Maní / Frutos Secos`
- `Bean Soya`

## 3.1 GET `/api/settings/dishes`

**Query:**

```
?search=lomo
&page=1
&pageSize=8
&sortBy=name
&sortDir=asc
&category=Platos%20Fuertes%20/%20Fondos
&kitchenAreaId=area-hot
```

`category` y `kitchenAreaId` opcionales. La UI usa `search`, `page`, `pageSize=8`, `sortBy=name`.

**Response 200:**

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "dish-12",
        "name": "Lomo Saltado",
        "slug": "lomo-saltado",
        "category": "Platos Fuertes / Fondos",
        "kitchen_area_id": "area-hot",
        "service_course": "MAIN",
        "sale_price": 38.00,
        "cost": 16.00,
        "time_minutes": 15,
        "sku": "PLT-005",
        "description": "Lomo salteado con cebolla, tomate, papas y arroz.",
        "modifiers": [
          "Término de Cocción",
          "Acompañamiento Extra",
          "Restricciones de Ingredientes"
        ],
        "allergens": ["Bean Soya"],
        "recipe_item_count": 6,
        "recipe_items": [
          { "id": "ri-1", "supply_id": "sup-7", "quantity": 0.16 },
          { "id": "ri-2", "supply_id": "sup-2", "quantity": 0.07 }
        ]
      }
    ],
    "total": 12,
    "page": 1,
    "page_size": 8,
    "total_pages": 2
  }
}
```

Esta pantalla también llama `GET /api/settings/kitchen-areas` para mostrar el nombre del área.
El listado **incluye** `recipe_items` porque no hay GET de un plato.

## 3.2 POST `/api/settings/dishes`

**Request:**

```json
{
  "name": "Ají de Gallina",
  "slug": "",
  "category": "Platos Fuertes / Fondos",
  "kitchen_area_id": "area-hot",
  "sale_price": 36.00,
  "cost": 12.00,
  "time_minutes": 18,
  "description": "Pechuga deshilachada en crema de ají amarillo.",
  "modifiers": ["Restricciones de Ingredientes"],
  "allergens": ["Milk Lácteos", "Wheat Gluten"]
}
```

`slug` vacío → generarlo. Único. `sku` lo genera el backend según la categoría (`PLT-001`, `ENT-001`, `BEB-001`, `POS-001`). `recipe_item_count` lo calcula el backend a partir de `recipe_items`. En create, si omites `recipe_items`, queda `0`.

**Request (con receta):**

```json
{
  "name": "Ají de Gallina",
  "slug": "",
  "category": "Platos Fuertes / Fondos",
  "kitchen_area_id": "area-hot",
  "sale_price": 36.00,
  "cost": 12.00,
  "time_minutes": 18,
  "description": "Pechuga deshilachada en crema de ají amarillo.",
  "modifiers": ["Restricciones de Ingredientes"],
  "allergens": ["Milk Lácteos", "Wheat Gluten"],
  "recipe_items": [
    { "supply_id": "sup-8", "quantity": 0.2 },
    { "supply_id": "sup-2", "quantity": 0.06 },
    { "supply_id": "sup-4", "quantity": 1 }
  ]
}
```

Cada ítem: `supply_id` de un insumo existente, `quantity` > 0. Sin insumos duplicados. La unidad es la del insumo.

**Response 201:** objeto `dish` completo, con `recipe_item_count` y `recipe_items` (cada ítem incluye `id`).

**422:** `name`, `category` (enum), `kitchen_area_id` existente, precios ≥ 0, `time_minutes` ≥ 1, `slug` duplicado, `recipe_items.*.supply_id`, `recipe_items.*.quantity`.

## 3.3 PUT `/api/settings/dishes/{id}`

**Request:** igual que POST, incluyendo `recipe_items`. Si envías `recipe_items`, **reemplaza** la receta completa (un array vacío la borra). Si omites `recipe_items`, la receta no se toca.

**Response 200:** `dish` con `recipe_items` y `recipe_item_count`.

## 3.4 GET `/api/settings/dishes/{id}`

Laravel **no** expone este show (`405 Method Not Allowed`). El editor usa la fila del listado, que debe incluir `recipe_items`.

Si el backend añade este GET más adelante, el payload es el mismo objeto `dish` del listado.

**Response 200:**

```json
{
  "success": true,
  "data": {
    "id": "dish-12",
    "name": "Lomo Saltado",
    "slug": "lomo-saltado",
    "category": "Platos Fuertes / Fondos",
    "kitchen_area_id": "area-hot",
    "sale_price": 38.00,
    "cost": 16.00,
    "time_minutes": 15,
    "sku": "PLT-005",
    "description": "Lomo salteado con cebolla, tomate, papas y arroz.",
    "modifiers": [
      "Término de Cocción",
      "Acompañamiento Extra",
      "Restricciones de Ingredientes"
    ],
    "allergens": ["Bean Soya"],
    "recipe_item_count": 6,
    "recipe_items": [
      { "id": "ri-1", "supply_id": "sup-7", "quantity": 0.16 },
      { "id": "ri-2", "supply_id": "sup-2", "quantity": 0.07 },
      { "id": "ri-3", "supply_id": "sup-11", "quantity": 0.07 },
      { "id": "ri-4", "supply_id": "sup-8", "quantity": 0.18 },
      { "id": "ri-5", "supply_id": "sup-1", "quantity": 0.12 },
      { "id": "ri-6", "supply_id": "sup-10", "quantity": 0.025 }
    ]
  }
}
```

## 3.5 POST `/api/settings/dishes/{id}/duplicate`

**Request:** sin body.

**Response 201:** copia con nuevo `id`, `slug` distinto (ej. `lomo-saltado-copia`), la misma receta (`recipe_items` nuevos `id`) y el mismo resto de campos.

## 3.6 DELETE `/api/settings/dishes/{id}`

**Response 200:** `{ "success": true, "data": null }`

---

# 4. Insumos & Almacenes

`warehouse.type`: `GENERAL` | `COCINA` | `BAR`

`supply.category`:

- `Carnes y Aves`
- `Abarrotes y Condimentos`
- `Verduras y Hortalizas`
- `Pescados y Mariscos`
- `Lácteos y Huevos`
- `Licores y Bebidas`

`supply.unit`: `kg` | `L` | `und`

## 4.1 GET `/api/settings/warehouses`

```json
{
  "success": true,
  "data": [
    {
      "id": "wh-central",
      "name": "Almacén Central / Despensa",
      "description": "Almacén principal para recepción de compras y abarrotes",
      "type": "GENERAL",
      "item_count": 11
    },
    {
      "id": "wh-kitchen",
      "name": "Almacén de Cocina",
      "description": "Stock de insumos en estaciones de cocina",
      "type": "COCINA",
      "item_count": 8
    }
  ]
}
```

`item_count` solo lectura.

## 4.2 POST `/api/settings/warehouses`

```json
{
  "name": "Almacén de Barra y Licores",
  "description": "Bebidas, jarabes y frutas para coctelería",
  "type": "BAR"
}
```

**Response 201:** warehouse con `id` e `item_count: 0`.

## 4.3 PUT `/api/settings/warehouses/{id}`

**Request:** igual que POST. **Response 200:** warehouse.

## 4.4 DELETE `/api/settings/warehouses/{id}`

**409** si hay insumos con ese `warehouse_id`.

## 4.5 GET `/api/settings/supplies`

**Query:**

```
?search=lomo
&page=1
&pageSize=10
&sortBy=name
&sortDir=asc
&category=Carnes%20y%20Aves
&warehouseId=wh-kitchen
```

La UI usa `search`, `page`, `pageSize=10`, `sortBy=name`.

**Response 200:**

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "sup-7",
        "code": "INS-001",
        "name": "Lomo Fino de Res",
        "category": "Carnes y Aves",
        "unit": "kg",
        "current_stock": 24,
        "min_stock": 5,
        "avg_cost": 42.00,
        "warehouse_id": "wh-kitchen"
      }
    ],
    "total": 11,
    "page": 1,
    "page_size": 10,
    "total_pages": 2
  }
}
```

## 4.6 POST `/api/settings/supplies`

```json
{
  "name": "Ají Amarillo",
  "category": "Abarrotes y Condimentos",
  "unit": "kg",
  "current_stock": 8,
  "min_stock": 2,
  "avg_cost": 9.50,
  "warehouse_id": "wh-kitchen"
}
```

`code` lo genera el backend (`INS-001`, `INS-002`, …). No enviarlo.

**Response 201:** `supply` con `id` y `code`.

**422:** `warehouse_id` inexistente, stocks/costos ≥ 0.

## 4.7 PUT `/api/settings/supplies/{id}`

**Request:** igual que POST. **Response 200:** `supply`.

## 4.8 DELETE `/api/settings/supplies/{id}`

**Response 200:** `{ "success": true, "data": null }`

---

# 5. Pagos & Impuestos

## 5.1 GET `/api/settings/payment-methods`

```json
{
  "success": true,
  "data": [
    {
      "id": "pay-1",
      "code": "CASH",
      "name": "Efectivo (Caja)",
      "description": "Caja Física",
      "requires_reference": false,
      "allows_change": true,
      "is_active": true
    },
    {
      "id": "pay-2",
      "code": "VISA",
      "name": "Tarjeta Visa",
      "description": "Pasarela / POS",
      "requires_reference": true,
      "allows_change": false,
      "is_active": true
    },
    {
      "id": "pay-4",
      "code": "YAPE",
      "name": "Yape (Digital)",
      "description": "Billetera Digital",
      "requires_reference": true,
      "allows_change": false,
      "is_active": true
    },
    {
      "id": "pay-5",
      "code": "PLIN",
      "name": "Plin (Digital)",
      "description": "Billetera Digital",
      "requires_reference": true,
      "allows_change": false,
      "is_active": false
    }
  ]
}
```

`code` único. Activar/desactivar es un **PUT** con el objeto y `is_active` invertido (la UI no usa PATCH parcial).

Este listado lo reutiliza el módulo Mesas al cobrar (solo `is_active: true`).

## 5.2 POST `/api/settings/payment-methods`

```json
{
  "name": "Transferencia bancaria",
  "description": "Abono a cuenta corriente",
  "requires_reference": true,
  "allows_change": false,
  "is_active": true
}
```

**Response 201:** método con `id` y `code` correlativo (`PAG-001`, …). **422:** `name` obligatorio.

## 5.3 PUT `/api/settings/payment-methods/{id}`

**Request:** igual que POST (incluye `is_active` para el switch). **Response 200:** método.

## 5.4 DELETE `/api/settings/payment-methods/{id}`

**Response 200:** `{ "success": true, "data": null }`

## 5.5 GET `/api/settings/taxes`

```json
{
  "success": true,
  "data": {
    "igv_percent": 18,
    "include_tax_in_prices": true,
    "invoice_prefix": "B001"
  }
}
```

## 5.6 PUT `/api/settings/taxes`

```json
{
  "igv_percent": 18,
  "include_tax_in_prices": true,
  "invoice_prefix": "B001"
}
```

**Response 200:** mismos campos. **422:** `igv_percent` 0–100, `invoice_prefix` obligatorio.

Lo usa el módulo Mesas para desglosar subtotal / IGV / total.

---

# 6. Motivos de cancelación / merma

`kind`: `cancellation` | `waste`

## 6.1 GET `/api/settings/reasons`

**Query opcional:** `?kind=cancellation` o `?kind=waste`

Sin `kind`, devolver todos. La UI pide la lista completa y filtra en cliente.

```json
{
  "success": true,
  "data": [
    {
      "id": "reason-c1",
      "kind": "cancellation",
      "code": "ERROR_MESERO",
      "name": "Error al digitar del mesero",
      "description": "Se ingresó una orden equivocada en comanda",
      "requires_note": false,
      "is_active": true
    },
    {
      "id": "reason-c3",
      "kind": "cancellation",
      "code": "DEMORA_EXCESIVA",
      "name": "Demora excesiva en la preparación",
      "description": "El pedido superó el tiempo límite de espera",
      "requires_note": true,
      "is_active": true
    },
    {
      "id": "reason-w1",
      "kind": "waste",
      "code": "PRODUCTO_VENCIDO",
      "name": "Insumo vencido / Caducado",
      "description": "",
      "requires_note": false,
      "is_active": true
    }
  ]
}
```

`code` único. El switch de activo es PUT con `is_active` invertido.

Cancelar items de comanda usa solo `kind=cancellation` y `is_active: true`.

## 6.2 POST `/api/settings/reasons`

```json
{
  "kind": "cancellation",
  "name": "El cliente se retiró",
  "description": "Abandonó la mesa antes de recibir",
  "requires_note": false,
  "is_active": true
}
```

**Response 201:** `reason` con `id` y `code` correlativo (`CAN-001` o `MER-001`). **422:** `kind` y `name` obligatorios.

## 6.3 PUT `/api/settings/reasons/{id}`

**Request:** igual que POST. **Response 200:** `reason`.

## 6.4 DELETE `/api/settings/reasons/{id}`

**Response 200:** `{ "success": true, "data": null }`

---

# 7. Estados de Pedido

`color`: `blue` | `orange` | `green` | `slate` | `red` | `purple`

`flow_order` entero (1, 2, 3…). Lo asigna el backend al crear (último + 1) si no viene.

## 7.1 GET `/api/settings/order-statuses`

```json
{
  "success": true,
  "data": [
    { "id": "st-1", "name": "Recibido", "color": "blue", "flow_order": 1, "is_visible": true },
    { "id": "st-2", "name": "En Preparación", "color": "orange", "flow_order": 2, "is_visible": true },
    { "id": "st-3", "name": "Listo", "color": "green", "flow_order": 3, "is_visible": true },
    { "id": "st-4", "name": "Entregado", "color": "slate", "flow_order": 4, "is_visible": true },
    { "id": "st-5", "name": "Cancelado", "color": "red", "flow_order": 5, "is_visible": false }
  ]
}
```

Ordenar por `flow_order` ascendente.

## 7.2 POST `/api/settings/order-statuses`

```json
{
  "name": "En espera de coordinación",
  "color": "purple",
  "is_visible": true
}
```

`flow_order` opcional. **Response 201:** status con `id` y `flow_order`.

## 7.3 PUT `/api/settings/order-statuses/{id}`

```json
{
  "name": "Recibido",
  "color": "blue",
  "is_visible": true
}
```

La UI **no envía** `flow_order` en el formulario; el toggle de visibilidad reenvía `name`, `color`, `is_visible`.

**Response 200:** status.

## 7.4 DELETE `/api/settings/order-statuses/{id}`

**Response 200:** `{ "success": true, "data": null }`

## 7.5 PATCH `/api/settings/order-statuses/reorder`

La UI sube/baja y manda **todos** los ids en el nuevo orden.

**Request:**

```json
{
  "ids": ["st-2", "st-1", "st-3", "st-4", "st-5"]
}
```

**Response 200:** array completo de estados con `flow_order` actualizado (1..n según el índice).

```json
{
  "success": true,
  "data": [
    { "id": "st-2", "name": "En Preparación", "color": "orange", "flow_order": 1, "is_visible": true },
    { "id": "st-1", "name": "Recibido", "color": "blue", "flow_order": 2, "is_visible": true }
  ]
}
```

---

# 8. Usuarios, roles y permisos

Permiso: `usuarios.administrar`. El `code` del rol es `UPPER(slug)` (`admin` → `ADMIN`).
El slug de un rol nuevo lo genera el backend. Los 8 roles del seeder son de sistema y **no se eliminan**.
El catálogo de permisos es de solo lectura.

## 8.1 GET `/api/settings/users`

Query: `search`, `page`, `pageSize=10`.

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "1",
        "name": "Administrador Sistema",
        "email": "admin@restaurante.com",
        "is_active": true,
        "roles": [{ "id": "1", "code": "ADMIN", "name": "Administrador" }],
        "role_ids": ["1"]
      }
    ],
    "total": 8,
    "page": 1,
    "page_size": 10,
    "total_pages": 1
  }
}
```

## 8.2 POST `/api/settings/users`

```json
{
  "name": "Lucia Mesa",
  "email": "lucia@restaurante.com",
  "password": "password1",
  "is_active": true,
  "role_ids": ["3"]
}
```

**422:** nombre, email único, password mín. 8, al menos un rol. **409:** no puedes desactivar/eliminar tu usuario ni dejar el sistema sin un administrador activo.

## 8.3 PUT `/api/settings/users/{id}`

Igual que POST; `password` opcional (vacío = no cambiar).

## 8.4 DELETE `/api/settings/users/{id}`

**Response 200:** `{ "success": true, "data": null }`

## 8.5 GET `/api/settings/roles`

```json
{
  "success": true,
  "data": [
    {
      "id": "1",
      "code": "ADMIN",
      "name": "Administrador",
      "slug": "admin",
      "description": "Acceso total al sistema",
      "is_system": true,
      "user_count": 1,
      "permission_ids": ["1", "2"]
    }
  ]
}
```

## 8.6 POST `/api/settings/roles`

```json
{
  "name": "Mesero Terraza",
  "description": "Atención en terraza",
  "permission_ids": ["1", "3"]
}
```

Slug autogenerado. **422:** nombre único, al menos un permiso.

## 8.7 PUT `/api/settings/roles/{id}`

No cambia el slug. **409** si al quitar `usuarios.administrar` no queda otro administrador.

## 8.8 DELETE `/api/settings/roles/{id}`

**409** si es rol de sistema o tiene usuarios.

## 8.9 GET `/api/settings/permissions`

```json
{
  "success": true,
  "data": [
    {
      "id": "1",
      "name": "Ver Mesas",
      "slug": "mesas.ver",
      "group": "Mesas",
      "description": "",
      "role_ids": ["1", "3"]
    }
  ]
}
```

---

# 9. Checklist y flags (sin pestaña; el service sí los llama / puede llamarlos)

## 8.1 GET `/api/settings/checklist`

Opcional. El mock lo **deriva** del resto de maestros. Si Laravel lo implementa:

```json
{
  "success": true,
  "data": [
    {
      "key": "restaurant",
      "label": "Datos fiscales del restaurante",
      "description": "Nombre comercial, RUC y correo de contacto.",
      "complete": true,
      "route": "/settings/restaurant"
    },
    {
      "key": "branches",
      "label": "Al menos una sede",
      "description": "Registra la sucursal principal y sedes adicionales.",
      "complete": true,
      "route": "/settings/restaurant"
    },
    {
      "key": "tables",
      "label": "Mesas del salón",
      "description": "Registra las mesas que se muestran en el módulo operativo.",
      "complete": true,
      "route": "/settings/tables"
    },
    {
      "key": "kitchen",
      "label": "Áreas de cocina / KDS",
      "description": "Estaciones, tiempos objetivo y semáforos de demora.",
      "complete": true,
      "route": "/settings/kitchen"
    },
    {
      "key": "dishes",
      "label": "Catálogo de platos",
      "description": "Precios, recetas y alérgenos del menú.",
      "complete": true,
      "route": "/settings/dishes"
    },
    {
      "key": "supplies",
      "label": "Insumos y almacenes",
      "description": "Maestro de insumos con stock mínimo y costo promedio.",
      "complete": true,
      "route": "/settings/supplies"
    },
    {
      "key": "payments",
      "label": "Métodos de pago activos",
      "description": "Habilita al menos un medio de cobro.",
      "complete": true,
      "route": "/settings/payments"
    },
    {
      "key": "statuses",
      "label": "Flujo de estados de pedido",
      "description": "Ciclo operativo visible en comandas y KDS.",
      "complete": true,
      "route": "/settings/order-statuses"
    }
  ]
}
```

## 8.2 GET `/api/settings/general`

```json
{
  "success": true,
  "data": {
    "system_online": true,
    "auto_print_kitchen_tickets": true,
    "require_waiter_confirmation": false,
    "allow_negative_stock": false,
    "default_prep_time_minutes": 15,
    "default_service_mode": "COORDINATED",
    "allow_change_service_mode_on_open": true,
    "semaphore_warning_percent": 70,
    "semaphore_delay_percent": 100,
    "coordination_tolerance_minutes": 5
  }
}
```

## 8.3 PUT `/api/settings/general`

**Request:** mismo objeto. **Response 200:** mismo objeto.

Pantalla: Configuración → Áreas Cocina & Tiempos (semáforo y modo de servicio).

`default_service_mode`: `AS_READY` | `COORDINATED`.

---

# 9. Zonas, mesas y horario

## 9.1 Zonas — `/api/settings/zones`

Pantalla: pestaña **Mesas & Zonas**. GET lista, POST/PUT body sin `id`, DELETE por id.

**409** si el ambiente tiene mesas asignadas.

```json
{
  "id": "zone-1",
  "name": "Salón Principal",
  "description": "Área interior junto a la barra",
  "is_active": true
}
```

## 9.2 Mesas del salón — `/api/settings/tables`

Maestro del salón operativo. Pantalla: pestaña **Mesas & Zonas**. POST/PUT envía `zone_id` **obligatorio**, más `name`, `seats`, `shape`, `pos_x`, `pos_y`, `is_active`.

```json
{
  "id": "tbl-5",
  "name": "M-05",
  "zone_id": "zone-1",
  "seats": 4,
  "shape": "round",
  "pos_x": 1,
  "pos_y": 2,
  "is_active": true
}
```

`shape`: `square` | `round`. `is_active: false` → mesa `OUT_OF_SERVICE` en el módulo Mesas.

GET lista, POST/PUT sin `id`, DELETE por id.

## 9.3 Horario — GET/PUT `/api/settings/schedule`

```json
{
  "days": [
    {
      "weekday": 1,
      "label": "Lunes",
      "is_open": true,
      "open_time": "12:00",
      "close_time": "23:00"
    },
    {
      "weekday": 0,
      "label": "Domingo",
      "is_open": true,
      "open_time": "12:00",
      "close_time": "22:00"
    }
  ]
}
```

`weekday`: `0` domingo … `6` sábado.

---

## Mapeo snake_case → camelCase (solo en el servicio)

| Laravel | Frontend |
|---------|----------|
| `commercial_name` | `commercialName` |
| `legal_name` | `legalName` |
| `tax_id` | `taxId` |
| `currency_symbol` | `currencySymbol` |
| `service_charge_percent` | `serviceChargePercent` |
| `apply_service_charge_to_all_accounts` | `applyServiceChargeToAllAccounts` |
| `is_primary` | `isPrimary` |
| `zone_count` / `warehouse_count` | `zoneCount` / `warehouseCount` |
| `target_time_minutes` | `targetTimeMinutes` |
| `warning_percent` / `delay_percent` | `warningPercent` / `delayPercent` |
| `kitchen_area_id` | `kitchenAreaId` |
| `sale_price` / `time_minutes` | `salePrice` / `timeMinutes` |
| `recipe_item_count` | `recipeItemCount` |
| `recipe_items` | `recipeItems` |
| `supply_id` | `supplyId` |
| `item_count` | `itemCount` |
| `current_stock` / `min_stock` / `avg_cost` | `currentStock` / `minStock` / `avgCost` |
| `warehouse_id` | `warehouseId` |
| `requires_reference` / `allows_change` | `requiresReference` / `allowsChange` |
| `is_active` | `isActive` |
| `igv_percent` | `igvPercent` |
| `include_tax_in_prices` | `includeTaxInPrices` |
| `invoice_prefix` | `invoicePrefix` |
| `requires_note` | `requiresNote` |
| `flow_order` | `flowOrder` |
| `is_visible` | `isVisible` |
| `page_size` / `total_pages` | `pageSize` / `totalPages` |
| `system_online` | `systemOnline` |
| `auto_print_kitchen_tickets` | `autoPrintKitchenTickets` |
| `require_waiter_confirmation` | `requireWaiterConfirmation` |
| `allow_negative_stock` | `allowNegativeStock` |
| `default_prep_time_minutes` | `defaultPrepTimeMinutes` |
| `zone_id` | `zoneId` |
| `role_ids` / `permission_ids` | `roleIds` / `permissionIds` |
| `is_system` / `user_count` | `isSystem` / `userCount` |
| `is_open` / `open_time` / `close_time` | `isOpen` / `openTime` / `closeTime` |

Query params que el frontend envía hoy en **camelCase** (`pageSize`, `sortBy`, `sortDir`, `kitchenAreaId`, `warehouseId`): Laravel puede aceptar ambos o solo snake_case (`page_size`, `sort_by`, …) si se documenta; al conectar se ajusta el servicio.

---

## Cómo sustituir los mocks

1. Implementar los endpoints (o ajustar `API_ENDPOINTS.settings`).
2. Agregar mappers DTO snake_case → camelCase **solo en** `settings.service.ts`.
3. Poner `VITE_USE_MOCKS=false`.
4. Las pantallas no deben tocarse.
