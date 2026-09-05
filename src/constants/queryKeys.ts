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
  },
  orders: {
    all: ['orders'] as const,
    detail: (id: string) => ['orders', id] as const,
  },
  kitchen: {
    queue: ['kitchen', 'queue'] as const,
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
} as const
