import { createBrowserRouter } from 'react-router-dom'
import { AuthGuard } from '@/app/guards/AuthGuard'
import { PermissionGuard } from '@/app/guards/PermissionGuard'
import { RoleGuard } from '@/app/guards/RoleGuard'
import { RootRedirect } from '@/app/RootRedirect'
import { PERMISSIONS } from '@/constants/permissions'
import { ROLES } from '@/constants/roles'
import { ROUTES } from '@/constants/routes'
import { AuthLayout } from '@/layouts/AuthLayout'
import { DashboardLayout } from '@/layouts/DashboardLayout'

const loadLoginPage = () => import('@/modules/auth/pages/LoginPage')
const loadForgotPasswordPage = () => import('@/modules/auth/pages/ForgotPasswordPage')
const loadResetPasswordPage = () => import('@/modules/auth/pages/ResetPasswordPage')
const loadDashboardPage = () => import('@/modules/dashboard/pages/DashboardPage')
const loadTablesPage = () => import('@/modules/tables/pages/TablesPage')
const loadTableServicePage = () => import('@/modules/tables/pages/TableServicePage')
const loadTableCatalogPage = () => import('@/modules/tables/pages/TableCatalogPage')
const loadTableConfirmPage = () => import('@/modules/tables/pages/TableConfirmPage')
const loadTableSplitPage = () => import('@/modules/tables/pages/TableSplitPage')
const loadTablePaymentPage = () => import('@/modules/tables/pages/TablePaymentPage')
const loadOrdersPage = () => import('@/modules/orders/pages/OrdersPage')
const loadKitchenPage = () => import('@/modules/kitchen/pages/KitchenPage')
const loadKitchenCoordinationPage = () => import('@/modules/kitchen/pages/KitchenCoordinationPage')
const loadKitchenDispatchPage = () => import('@/modules/kitchen/pages/KitchenDispatchPage')
const loadInventoryPage = () => import('@/modules/inventory/pages/InventoryPage')
const loadProductsPage = () => import('@/modules/products/pages/ProductsPage')
const loadRecipesPage = () => import('@/modules/recipes/pages/RecipesPage')
const loadCashRegisterPage = () =>
  import('@/modules/cash-register/pages/CashRegisterPage')
const loadSalesPage = () => import('@/modules/sales/pages/SalesPage')
const loadReportsPage = () => import('@/modules/reports/pages/ReportsPage')
const loadUsersPage = () => import('@/modules/users/pages/UsersPage')
const loadSettingsPage = () => import('@/modules/settings/pages/SettingsPage')
const loadSettingsRestaurantPage = () => import('@/modules/settings/pages/SettingsRestaurantPage')
const loadSettingsTablesPage = () => import('@/modules/settings/pages/SettingsTablesPage')
const loadSettingsKitchenPage = () => import('@/modules/settings/pages/SettingsKitchenPage')
const loadSettingsDishesPage = () => import('@/modules/settings/pages/SettingsDishesPage')
const loadSettingsSuppliesPage = () => import('@/modules/settings/pages/SettingsSuppliesPage')
const loadSettingsPaymentsPage = () => import('@/modules/settings/pages/SettingsPaymentsPage')
const loadSettingsReasonsPage = () => import('@/modules/settings/pages/SettingsReasonsPage')
const loadSettingsOrderStatusesPage = () => import('@/modules/settings/pages/SettingsOrderStatusesPage')
const loadSettingsUsersPage = () => import('@/modules/settings/pages/SettingsUsersPage')
const loadSettingsRolesPage = () => import('@/modules/settings/pages/SettingsRolesPage')
const loadSettingsPermissionsPage = () => import('@/modules/settings/pages/SettingsPermissionsPage')
const loadForbiddenPage = () => import('@/modules/shared/pages/ForbiddenPage')
const loadNotFoundPage = () => import('@/modules/shared/pages/NotFoundPage')

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootRedirect />,
  },
  {
    element: <AuthLayout />,
    children: [
      {
        path: ROUTES.login,
        lazy: async () => {
          const module = await loadLoginPage()
          return { Component: module.LoginPage }
        },
      },
      {
        path: ROUTES.forgotPassword,
        lazy: async () => {
          const module = await loadForgotPasswordPage()
          return { Component: module.ForgotPasswordPage }
        },
      },
      {
        path: ROUTES.resetPassword,
        lazy: async () => {
          const module = await loadResetPasswordPage()
          return { Component: module.ResetPasswordPage }
        },
      },
    ],
  },
  {
    element: <AuthGuard />,
    children: [
      {
        element: <DashboardLayout />,
        children: [
          {
            // No permission is tied to the dashboard in the backend contract —
            // ADMIN and SUPERVISOR both land here by default without a
            // dedicated permission, so it's open to any authenticated user.
            path: ROUTES.dashboard,
            lazy: async () => {
              const module = await loadDashboardPage()
              return { Component: module.DashboardPage }
            },
          },
          {
            element: <PermissionGuard permission={PERMISSIONS.MESAS_VER} />,
            children: [
              {
                path: ROUTES.tables,
                lazy: async () => {
                  const module = await loadTablesPage()
                  return { Component: module.TablesPage }
                },
              },
              {
                path: ROUTES.tableService,
                lazy: async () => {
                  const module = await loadTableServicePage()
                  return { Component: module.TableServicePage }
                },
              },
              {
                path: ROUTES.tableCatalog,
                lazy: async () => {
                  const module = await loadTableCatalogPage()
                  return { Component: module.TableCatalogPage }
                },
              },
              {
                path: ROUTES.tableConfirm,
                lazy: async () => {
                  const module = await loadTableConfirmPage()
                  return { Component: module.TableConfirmPage }
                },
              },
              {
                path: ROUTES.tableSplit,
                lazy: async () => {
                  const module = await loadTableSplitPage()
                  return { Component: module.TableSplitPage }
                },
              },
              {
                path: ROUTES.tablePayment,
                lazy: async () => {
                  const module = await loadTablePaymentPage()
                  return { Component: module.TablePaymentPage }
                },
              },
            ],
          },
          {
            element: <PermissionGuard permission={PERMISSIONS.COMANDAS_CREAR} />,
            children: [
              {
                path: ROUTES.orders,
                lazy: async () => {
                  const module = await loadOrdersPage()
                  return { Component: module.OrdersPage }
                },
              },
            ],
          },
          {
            element: <PermissionGuard permission={PERMISSIONS.KDS_VER} />,
            children: [
              {
                path: ROUTES.kitchen,
                lazy: async () => {
                  const module = await loadKitchenPage()
                  return { Component: module.KitchenPage }
                },
              },
              {
                path: ROUTES.kitchenCoordination,
                lazy: async () => {
                  const module = await loadKitchenCoordinationPage()
                  return { Component: module.KitchenCoordinationPage }
                },
              },
              {
                path: ROUTES.kitchenDispatch,
                lazy: async () => {
                  const module = await loadKitchenDispatchPage()
                  return { Component: module.KitchenDispatchPage }
                },
              },
            ],
          },
          {
            element: <PermissionGuard permission={PERMISSIONS.INVENTARIO_VER} />,
            children: [
              {
                path: ROUTES.inventory,
                lazy: async () => {
                  const module = await loadInventoryPage()
                  return { Component: module.InventoryPage }
                },
              },
            ],
          },
          {
            // Pending: backend hasn't defined a `productos.*` permission yet.
            element: <RoleGuard role={ROLES.ADMIN} />,
            children: [
              {
                path: ROUTES.products,
                lazy: async () => {
                  const module = await loadProductsPage()
                  return { Component: module.ProductsPage }
                },
              },
            ],
          },
          {
            element: <PermissionGuard permission={PERMISSIONS.INVENTARIO_RECETAS} />,
            children: [
              {
                path: ROUTES.recipes,
                lazy: async () => {
                  const module = await loadRecipesPage()
                  return { Component: module.RecipesPage }
                },
              },
            ],
          },
          {
            element: <PermissionGuard permission={PERMISSIONS.VENTAS_COBRAR} />,
            children: [
              {
                path: ROUTES.cash,
                lazy: async () => {
                  const module = await loadCashRegisterPage()
                  return { Component: module.CashRegisterPage }
                },
              },
            ],
          },
          {
            // Pending: backend hasn't defined a `ventas.ver` (history) permission yet.
            element: <RoleGuard role={ROLES.ADMIN} />,
            children: [
              {
                path: ROUTES.sales,
                lazy: async () => {
                  const module = await loadSalesPage()
                  return { Component: module.SalesPage }
                },
              },
            ],
          },
          {
            element: <PermissionGuard permission={PERMISSIONS.REPORTES_VER} />,
            children: [
              {
                path: ROUTES.reports,
                lazy: async () => {
                  const module = await loadReportsPage()
                  return { Component: module.ReportsPage }
                },
              },
            ],
          },
          {
            element: <PermissionGuard permission={PERMISSIONS.USUARIOS_ADMINISTRAR} />,
            children: [
              {
                path: ROUTES.users,
                lazy: async () => {
                  const module = await loadUsersPage()
                  return { Component: module.UsersPage }
                },
              },
            ],
          },
          {
            element: (
              <PermissionGuard
                anyOf={[PERMISSIONS.CONFIGURACION_ADMINISTRAR, PERMISSIONS.USUARIOS_ADMINISTRAR]}
              />
            ),
            children: [
              {
                path: ROUTES.settings,
                lazy: async () => {
                  const module = await loadSettingsPage()
                  return { Component: module.SettingsPage }
                },
                children: [
                  {
                    index: true,
                    lazy: async () => {
                      const module = await loadSettingsPage()
                      return { Component: module.SettingsIndexRedirect }
                    },
                  },
                  {
                    path: 'restaurant',
                    lazy: async () => {
                      const module = await loadSettingsRestaurantPage()
                      return { Component: module.SettingsRestaurantPage }
                    },
                  },
                  {
                    path: 'tables',
                    lazy: async () => {
                      const module = await loadSettingsTablesPage()
                      return { Component: module.SettingsTablesPage }
                    },
                  },
                  {
                    path: 'kitchen',
                    lazy: async () => {
                      const module = await loadSettingsKitchenPage()
                      return { Component: module.SettingsKitchenPage }
                    },
                  },
                  {
                    path: 'dishes',
                    lazy: async () => {
                      const module = await loadSettingsDishesPage()
                      return { Component: module.SettingsDishesPage }
                    },
                  },
                  {
                    path: 'supplies',
                    lazy: async () => {
                      const module = await loadSettingsSuppliesPage()
                      return { Component: module.SettingsSuppliesPage }
                    },
                  },
                  {
                    path: 'payments',
                    lazy: async () => {
                      const module = await loadSettingsPaymentsPage()
                      return { Component: module.SettingsPaymentsPage }
                    },
                  },
                  {
                    path: 'reasons',
                    lazy: async () => {
                      const module = await loadSettingsReasonsPage()
                      return { Component: module.SettingsReasonsPage }
                    },
                  },
                  {
                    path: 'order-statuses',
                    lazy: async () => {
                      const module = await loadSettingsOrderStatusesPage()
                      return { Component: module.SettingsOrderStatusesPage }
                    },
                  },
                  {
                    path: 'users',
                    lazy: async () => {
                      const module = await loadSettingsUsersPage()
                      return { Component: module.SettingsUsersPage }
                    },
                  },
                  {
                    path: 'roles',
                    lazy: async () => {
                      const module = await loadSettingsRolesPage()
                      return { Component: module.SettingsRolesPage }
                    },
                  },
                  {
                    path: 'permissions',
                    lazy: async () => {
                      const module = await loadSettingsPermissionsPage()
                      return { Component: module.SettingsPermissionsPage }
                    },
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    path: ROUTES.forbidden,
    lazy: async () => {
      const module = await loadForbiddenPage()
      return { Component: module.ForbiddenPage }
    },
  },
  {
    path: '*',
    lazy: async () => {
      const module = await loadNotFoundPage()
      return { Component: module.NotFoundPage }
    },
  },
])
