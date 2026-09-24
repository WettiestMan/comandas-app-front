# Comandas App Front

Frontend profesional desacoplado para gestión de restaurante (comandas, cocina, inventario y más).

## Stack

- React + TypeScript + Vite
- React Router (lazy loading / code splitting)
- Zustand (estado global de UI/sesión)
- TanStack Query (datos de servidor)
- Axios (HTTP) + scaffold WebSocket
- React Hook Form + Zod
- Atomic Design (`src/design-system`)
- Módulos por funcionalidad (`src/modules`)
- Vitest + Testing Library
- ESLint

## Arquitectura

```text
src/
  app/            # App, router, providers, guards
  design-system/  # Atomic Design reutilizable
  layouts/        # AuthLayout / DashboardLayout
  modules/        # Features de negocio
  services/       # API, websocket, storage
  store/          # Zustand
  hooks/ types/ utils/ constants/ config/ styles/
```

- **Atomic Design**: solo componentes visuales reutilizables.
- **Feature modules**: lógica/UI de un dominio vive en `modules/<feature>`.
- **Zustand**: sesión, UI (sidebar), contexto de restaurante, notificaciones locales.
- **TanStack Query**: preparado para cache de datos remotos (sin peticiones reales en Fase 1).
- **React Router**: rutas con lazy loading; guards solo para UX (la autorización real es backend).

## Scripts

```bash
npm install
npm run dev
npm run lint
npm run typecheck
npm run test
npm run build
```

## Variables de entorno

Copia `.env.example` a `.env`:

```bash
VITE_API_URL=http://localhost:8000/api
VITE_WS_URL=ws://localhost:8000/ws
```

Las variables `VITE_*` son públicas en el navegador (se incrustan en el JS compilado). No colocar secretos.
`VITE_API_URL`/`VITE_WS_URL` apuntan al futuro backend Laravel; hoy no hay backend real.

## Docker

Dos imágenes separadas, cada una para un propósito distinto:

- **`Dockerfile`** → desarrollo. Node + Vite dev server con HMR.
- **`Dockerfile.prod`** → producción. Build multi-stage (Node compila, Nginx sirve `dist/`).
- **Nginx** solo se usa en producción; en desarrollo el servidor es Vite.

### Desarrollo

Requiere Node >= 22.12 (ver `engines` en `package.json` y `.nvmrc`). El contenedor usa `node:24-alpine`.

```bash
docker compose up --build
```

Abre <http://localhost:5173>. Los archivos se montan como volumen (`.:/app`), así que editar código en Cursor/tu IDE dispara HMR dentro del contenedor sin reconstruir la imagen. `node_modules` usa un volumen anónimo (`/app/node_modules`) para no ser sobrescrito por el bind mount del host.

El watcher de archivos de Vite usa *polling* (`server.watch.usePolling`) únicamente dentro del contenedor (activado por la variable `VITE_DOCKER_DEV=true` en `compose.yaml`), porque los bind mounts de Docker Desktop en macOS no siempre propagan eventos nativos del sistema de archivos. Ejecutar `npm run dev` directamente en el host sigue usando el watcher normal, sin polling.

Detener:

```bash
docker compose down
```

Ver logs:

```bash
docker compose logs -f frontend
```

Reconstruir sin cache (solo si cambian dependencias o el Dockerfile):

```bash
docker compose build --no-cache frontend
```

### Producción local

Las variables `VITE_*` se incrustan en el JavaScript durante `npm run build`. Cambiarlas en el contenedor de Nginx **después** del build no modifica el bundle ya compilado — deben pasarse como `--build-arg` en el momento de construir la imagen.

```bash
docker build -f Dockerfile.prod \
  --build-arg VITE_API_URL=http://localhost:8000/api \
  --build-arg VITE_WS_URL=ws://localhost:8000/ws \
  -t restaurant-frontend:prod .

docker run --rm -p 8080:80 restaurant-frontend:prod
```

Abre <http://localhost:8080>. Prueba también una ruta interna con recarga directa, por ejemplo <http://localhost:8080/dashboard> (Nginx hace fallback a `index.html` para que React Router la resuelva; si `AuthGuard` redirige a `/login`, es el comportamiento esperado). Un endpoint de salud simple está disponible en `/health`.

### Puertos

| Entorno     | Servicio        | Puerto |
|-------------|------------------|--------|
| Desarrollo  | Vite dev server  | 5173   |
| Producción  | Nginx            | 8080 (host) → 80 (contenedor) |

## Fase 1

Base de arquitectura, routing, providers y design system. Sin lógica de negocio completa ni conexión real al backend.

## Fase 1.5

Dockerización del frontend (desarrollo con HMR y producción con Nginx). Sin backend, sin autenticación real todavía.
