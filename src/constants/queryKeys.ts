export const queryKeys = {
  auth: {
    me: ['auth', 'me'] as const,
  },
  dashboard: {
    summary: ['dashboard', 'summary'] as const,
  },
  tables: {
    all: ['tables'] as const,
    detail: (id: string) => ['tables', id] as const,
    service: (id: string) => ['tables', id, 'service'] as const,
    waiters: ['tables', 'waiters'] as const,
    catalog: ['tables', 'catalog'] as const,
    paymentMethods: ['tables', 'payment-methods'] as const,
  },
  orders: {
    all: ['orders'] as const,
    detail: (id: string) => ['orders', id] as const,
  },
  kitchen: {
    queue: ['kitchen', 'queue'] as const,
    board: ['kitchen', 'board'] as const,
    area: (areaId: string) => ['kitchen', 'board', areaId] as const,
    coordination: ['kitchen', 'coordination'] as const,
    coordinationCourse: (course: string) => ['kitchen', 'coordination', course] as const,
    pass: ['kitchen', 'pass'] as const,
    events: ['kitchen', 'events'] as const,
    dispatch: ['kitchen', 'dispatch'] as const,
    history: (id: string) => ['kitchen', 'history', id] as const,
  },
  inventory: {
    all: ['inventory'] as const,
    detail: (id: string) => ['inventory', id] as const,
  },
  products: {
    all: ['products'] as const,
    detail: (id: string) => ['products', id] as const,
  },
  recipes: {
    all: ['recipes'] as const,
    detail: (id: string) => ['recipes', id] as const,
  },
  cashRegister: {
    current: ['cash-register', 'current'] as const,
  },
  sales: {
    all: ['sales'] as const,
  },
  reports: {
    summary: ['reports', 'summary'] as const,
  },
  users: {
    all: ['users'] as const,
    detail: (id: string) => ['users', id] as const,
  },
  settings: {
    restaurant: ['settings', 'restaurant'] as const,
    branches: ['settings', 'branches'] as const,
    kitchenAreas: ['settings', 'kitchen-areas'] as const,
    dishes: ['settings', 'dishes'] as const,
    dish: (id: string) => ['settings', 'dishes', id] as const,
    supplies: ['settings', 'supplies'] as const,
    warehouses: ['settings', 'warehouses'] as const,
    paymentMethods: ['settings', 'payment-methods'] as const,
    taxes: ['settings', 'taxes'] as const,
    reasons: ['settings', 'reasons'] as const,
    orderStatuses: ['settings', 'order-statuses'] as const,
    general: ['settings', 'general'] as const,
    checklist: ['settings', 'checklist'] as const,
    zones: ['settings', 'zones'] as const,
    tables: ['settings', 'tables'] as const,
    schedule: ['settings', 'schedule'] as const,
    users: ['settings', 'users'] as const,
    roles: ['settings', 'roles'] as const,
    permissions: ['settings', 'permissions'] as const,
  },
} as const
