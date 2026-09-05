# Contrato Backend — Autenticación, Sesión y Dashboard (Fase 2)

Este documento describe **exactamente** lo que el frontend (React) espera de Laravel
para que la autenticación, la restauración de sesión, el menú por permisos y el
dashboard inicial funcionen. Mientras Laravel no implemente estos endpoints, el
frontend permanece funcional usando mocks (`VITE_USE_MOCKS=true`) para lecturas y
mostrando errores controlados para escrituras (login/logout/etc.).

## Convenciones generales

- Base URL: `VITE_API_URL` (por defecto `http://localhost:8000/api` en desarrollo).
- Content type: `application/json` en request y response.
- Autenticación: header `Authorization: Bearer <token>` en toda request autenticada.
  El frontend lee el token de `localStorage` y lo adjunta automáticamente
  (ver `src/services/api/interceptors.ts`).
- **Formato de respuesta exitosa** (siempre):
  ```json
  {
    "success": true,
    "message": "Operación realizada correctamente",
    "data": { }
  }
  ```
- **Formato de error de validación** (HTTP 422):
  ```json
  {
    "success": false,
    "message": "Existen errores de validación",
    "errors": {
      "email": ["El correo es obligatorio."]
    }
  }
  ```
- **Formato de error general** (HTTP 401/403/404/500, etc.):
  ```json
  {
    "success": false,
    "message": "No fue posible completar la operación"
  }
  ```
- El frontend **nunca** muestra `message` de errores de credenciales directamente
  al usuario (usa un mensaje genérico), y **nunca** muestra stack traces. Su lógica
  se basa en el código HTTP y la forma de los datos, no en el texto de `message`.
- Roles y permisos:
  - `roles`: array de objetos `{ id, code, name }`. `code` es el identificador
    estable usado por el frontend (ver `src/constants/roles.ts`):
    `ADMIN`, `SUPERVISOR`, `WAITER`, `KITCHEN_HOT`, `KITCHEN_COLD`, `BAR`,
    `CASHIER`, `WAREHOUSE`.
  - `permissions`: array plano de strings con notación `recurso.accion` (ver
    `src/constants/permissions.ts` para la lista completa, p. ej.
    `dashboard.view`, `tables.manage`, `orders.create`, `users.manage`).
  - El frontend gatea rutas/menú por **permisos**, no por rol. Laravel debe emitir
    permisos granulares por usuario (vía roles o asignación directa).
  - `default_route`: ruta sugerida por el backend para el primer redirect tras
    login o al refrescar sesión (p. ej. `"/dashboard"`, `"/tables"`). Si no se
    envía, el frontend calcula una por defecto según el/los rol(es) del usuario.

---

## 1. POST /api/auth/login

Autentica un usuario y devuelve token + sesión completa.

**Headers:** `Content-Type: application/json`, `Accept: application/json`

**Request:**
```json
{
  "email": "admin@restaurant.com",
  "password": "password"
}
```

**Response 200 — éxito:**
```json
{
  "success": true,
  "message": "Autenticación correcta",
  "data": {
    "token": "1|abcdef...",
    "token_type": "Bearer",
    "expires_in": 3600,
    "user": {
      "id": 1,
      "name": "Administrador",
      "email": "admin@restaurant.com"
    },
    "roles": [
      { "id": 1, "code": "ADMIN", "name": "Administrador" }
    ],
    "permissions": [
      "dashboard.view",
      "tables.view",
      "orders.view",
      "orders.create",
      "kitchen.view",
      "inventory.view",
      "products.view",
      "recipes.view",
      "cash.view",
      "sales.view",
      "reports.view",
      "users.manage",
      "settings.manage"
    ],
    "restaurant": { "id": 1, "name": "Mi Restaurante" },
    "branch": { "id": 1, "name": "Sucursal Principal" },
    "default_route": "/dashboard"
  }
}
```

**Response 401/422 — credenciales inválidas:**
```json
{
  "success": false,
  "message": "Credenciales incorrectas",
  "errors": {
    "email": ["Las credenciales proporcionadas no son válidas."]
  }
}
```

El frontend muestra siempre: *"Correo o contraseña incorrectos. Verifica tus datos
e inténtalo de nuevo."* — independientemente del `message` recibido.

---

## 2. POST /api/auth/logout

**Headers:** `Authorization: Bearer <token>`

**Request:** sin body.

**Response 200:**
```json
{
  "success": true,
  "message": "Sesión cerrada correctamente"
}
```

El frontend limpia la sesión local (store, `localStorage`, cache de TanStack Query,
conexión WebSocket) **incluso si esta llamada falla o no hay red** — el logout
local nunca depende de la respuesta del servidor.

---

## 3. GET /api/auth/me

Usado al cargar la aplicación (refresh de página) para restaurar la sesión a
partir del token guardado. Mientras se resuelve, el frontend muestra un loader y
no redirige a `/login` prematuramente.

**Headers:** `Authorization: Bearer <token>`

**Response 200:**
```json
{
  "success": true,
  "message": "OK",
  "data": {
    "user": {
      "id": 1,
      "name": "Administrador",
      "email": "admin@restaurant.com"
    },
    "roles": [
      { "id": 1, "code": "ADMIN", "name": "Administrador" }
    ],
    "permissions": [
      "dashboard.view",
      "tables.view",
      "orders.view",
      "orders.create",
      "kitchen.view",
      "inventory.view",
      "products.view",
      "recipes.view",
      "cash.view",
      "sales.view",
      "reports.view",
      "users.manage",
      "settings.manage"
    ],
    "restaurant": { "id": 1, "name": "Mi Restaurante" },
    "branch": { "id": 1, "name": "Sucursal Principal" },
    "default_route": "/dashboard"
  }
}
```

**Response 401 — token inválido/expirado:**
```json
{
  "success": false,
  "message": "No autenticado"
}
```
El frontend limpia la sesión local y redirige a `/login` (ver `interceptors.ts`).

---

## 4. POST /api/auth/forgot-password

**Request:**
```json
{ "email": "usuario@correo.com" }
```

**Response 200 (siempre, exista o no el correo — no revelar existencia):**
```json
{
  "success": true,
  "message": "Si el correo está registrado, recibirás instrucciones para restablecer tu contraseña."
}
```

El frontend muestra este mismo mensaje genérico sin importar el resultado real.

---

## 5. POST /api/auth/reset-password

El enlace del correo debe apuntar a `FRONTEND_URL/reset-password?email=...&token=...`
— el frontend lee `email` y `token` de la query string.

**Request:**
```json
{
  "email": "usuario@correo.com",
  "token": "TOKEN_RECUPERACION",
  "password": "NuevaPassword123",
  "password_confirmation": "NuevaPassword123"
}
```

**Response 200:**
```json
{
  "success": true,
  "message": "Contraseña actualizada correctamente."
}
```

**Response 422 — token inválido/expirado o contraseñas no coinciden:**
```json
{
  "success": false,
  "message": "Existen errores de validación",
  "errors": {
    "token": ["Este token de restablecimiento de contraseña no es válido."]
  }
}
```

---

## 6. GET /api/dashboard

Resumen para la vista principal del administrador. Mientras no exista, el
frontend usa datos mock (ver `modules/dashboard/services/dashboard.service.ts`).

**Headers:** `Authorization: Bearer <token>`

**Response 200:**
```json
{
  "success": true,
  "message": "OK",
  "data": {
    "summary": {
      "sales_today": 1520.5,
      "open_tables": 8,
      "active_orders": 12,
      "pending_kitchen": 4,
      "critical_stock": 3
    },
    "recent_activity": [
      {
        "id": "act-1",
        "description": "Mesa 4 cerró su cuenta",
        "occurred_at": "2026-09-05T21:10:00-05:00"
      }
    ],
    "alerts": [
      {
        "id": "alert-1",
        "message": "Insumo 'Limón' por debajo del stock mínimo",
        "severity": "warning"
      }
    ]
  }
}
```

Notas:
- `summary.*` son números (enteros o decimales para montos). `sales_today` es un
  monto en la moneda del restaurante (actualmente formateado como PEN en el
  frontend).
- `recent_activity` y `alerts` pueden ser arrays vacíos — el frontend los
  consume ya pero aún no los renderiza en el layout inicial (queda para una
  fase posterior).

---

## Recomendaciones para la implementación en Laravel

1. **Autenticación:** usar [Laravel Sanctum](https://laravel.com/docs/sanctum)
   con tokens personales (`Bearer`) es el camino más simple y compatible con
   este contrato. El frontend no está acoplado a Sanctum específicamente —
   solo espera un Bearer token en la respuesta de login y lo reenvía en
   `Authorization`. Si más adelante se prefiere autenticación por cookie
   `HttpOnly`, solo hace falta:
   - Quitar el envío del header `Authorization` en `interceptors.ts`.
   - Agregar `withCredentials: true` en `httpClient.ts`.
   - Dejar de guardar el token en `localStorage` en `auth.store.ts`.
   - Ningún otro módulo del frontend depende de dónde vive el token.
2. **Roles y permisos:** modelar con tablas `roles`, `permissions` y una tabla
   pivote usuario-rol y rol-permiso (o usar un paquete como
   [spatie/laravel-permission](https://spatie.be/docs/laravel-permission)).
   Cada request privilegiado debe validarse con middleware/policies/gates en
   Laravel — el menú oculto y los guards del frontend son solo UX, **no son
   seguridad real**.
3. **Formato de respuesta:** centralizar `success/message/data` con un
   `Resource`/`Trait` común para no repetir la forma en cada controlador.
4. **CORS:** habilitar el origen del frontend (`http://localhost:5173` en
   desarrollo, dominio de producción después) para peticiones con
   `Authorization` y, si se migra a cookies, `credentials`.
5. **Rate limiting** en `/auth/login` y `/auth/forgot-password` para mitigar
   fuerza bruta y abuso de envío de correos.

## Decisiones pendientes que requieren definición del backend

- Formato exacto de `expires_in` (segundos) y si habrá refresh token — hoy el
  frontend no implementa renovación automática, solo re-loguea al recibir 401.
- Estructura final de `branch`/`restaurant` si un usuario puede pertenecer a
  más de una sucursal (¿selector de sucursal en el header?).
- Si `permissions` incluirá scoping por sucursal (p. ej. permisos distintos por
  sucursal para el mismo usuario).
- Definir si `GET /api/dashboard` acepta parámetros de rango de fechas o
  siempre es "hoy".
