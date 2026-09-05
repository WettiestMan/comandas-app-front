import { createBrowserRouter } from 'react-router-dom'
import { AuthGuard } from '@/app/guards/AuthGuard'
import { PermissionGuard } from '@/app/guards/PermissionGuard'
import { RootRedirect } from '@/app/RootRedirect'
import { PERMISSIONS } from '@/constants/permissions'
import { ROUTES } from '@/constants/routes'
import { AuthLayout } from '@/layouts/AuthLayout'
import { DashboardLayout } from '@/layouts/DashboardLayout'

const loadLoginPage = () => import('@/modules/auth/pages/LoginPage')
const loadForgotPasswordPage = () => import('@/modules/auth/pages/ForgotPasswordPage')
const loadResetPasswordPage = () => import('@/modules/auth/pages/ResetPasswordPage')
const loadDashboardPage = () => import('@/modules/dashboard/pages/DashboardPage')
const loadTablesPage = () => import('@/modules/tables/pages/TablesPage')
const loadOrdersPage = () => import('@/modules/orders/pages/OrdersPage')
const loadKitchenPage = () => import('@/modules/kitchen/pages/KitchenPage')
const loadInventoryPage = () => import('@/modules/inventory/pages/InventoryPage')
const loadProductsPage = () => import('@/modules/products/pages/ProductsPage')
const loadRecipesPage = () => import('@/modules/recipes/pages/RecipesPage')
const loadCashRegisterPage = () =>
  import('@/modules/cash-register/pages/CashRegisterPage')
const loadSalesPage = () => import('@/modules/sales/pages/SalesPage')
const loadReportsPage = () => import('@/modules/reports/pages/ReportsPage')
const loadUsersPage = () => import('@/modules/users/pages/UsersPage')
const loadSettingsPage = () => import('@/modules/settings/pages/SettingsPage')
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
            element: <PermissionGuard permission={PERMISSIONS.DASHBOARD_VIEW} />,
            children: [
              {
                path: ROUTES.dashboard,
                lazy: async () => {
                  const module = await loadDashboardPage()
                  return { Component: module.DashboardPage }
                },
              },
            ],
          },
          {
            element: <PermissionGuard permission={PERMISSIONS.TABLES_VIEW} />,
            children: [
              {
                path: ROUTES.tables,
                lazy: async () => {
                  const module = await loadTablesPage()
                  return { Component: module.TablesPage }
                },
              },
            ],
          },
          {
            element: <PermissionGuard permission={PERMISSIONS.ORDERS_VIEW} />,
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
            element: <PermissionGuard permission={PERMISSIONS.KITCHEN_VIEW} />,
            children: [
              {
                path: ROUTES.kitchen,
                lazy: async () => {
                  const module = await loadKitchenPage()
                  return { Component: module.KitchenPage }
                },
              },
            ],
          },
          {
            element: <PermissionGuard permission={PERMISSIONS.INVENTORY_VIEW} />,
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
            element: <PermissionGuard permission={PERMISSIONS.PRODUCTS_VIEW} />,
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
            element: <PermissionGuard permission={PERMISSIONS.RECIPES_VIEW} />,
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
            element: <PermissionGuard permission={PERMISSIONS.CASH_VIEW} />,
            children: [
              {
                path: ROUTES.cashRegister,
                lazy: async () => {
                  const module = await loadCashRegisterPage()
                  return { Component: module.CashRegisterPage }
                },
              },
            ],
          },
          {
            element: <PermissionGuard permission={PERMISSIONS.SALES_VIEW} />,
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
            element: <PermissionGuard permission={PERMISSIONS.REPORTS_VIEW} />,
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
            element: <PermissionGuard permission={PERMISSIONS.USERS_VIEW} />,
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
            element: <PermissionGuard permission={PERMISSIONS.SETTINGS_VIEW} />,
            children: [
              {
                path: ROUTES.settings,
                lazy: async () => {
                  const module = await loadSettingsPage()
                  return { Component: module.SettingsPage }
                },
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
