import { Suspense } from 'react'
import { RouterProvider } from 'react-router-dom'
import { Spinner } from '@/design-system/atoms/Spinner'
import { router } from '@/app/router'
import { LogoutBroadcastListener } from '@/modules/auth/hooks/useLogout'
import { useSessionBootstrap } from '@/app/useSessionBootstrap'

export function App() {
  useSessionBootstrap()

  return (
    <>
      <LogoutBroadcastListener />
      <Suspense
        fallback={
          <div className="route-fallback">
            <Spinner size="lg" label="Cargando aplicación" />
            <span>Cargando…</span>
          </div>
        }
      >
        <RouterProvider router={router} />
      </Suspense>
    </>
  )
}
