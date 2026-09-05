import { Outlet } from 'react-router-dom'

export function AuthLayout() {
  return (
    <div className="ds-auth-template">
      <Outlet />
    </div>
  )
}
