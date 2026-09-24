import { EmptyState, SearchInput, Spinner } from '@/design-system'
import { ProductCard } from '@/modules/tables/components/ProductCard/ProductCard'
import type { Product, ProductCatalog } from '@/modules/tables/types'
import { CATEGORY_SHORT_NAME } from '@/modules/tables/constants/catalog'
import { SearchX, UtensilsCrossed } from 'lucide-react'

interface ProductCatalogPanelProps {
  catalog: ProductCatalog | undefined
  search: string
  categoryId: string
  loading?: boolean
  error?: string | null
  onSearch: (value: string) => void
  onCategory: (value: string) => void
  onAdd: (product: Product) => void
  onRetry?: () => void
}

export function ProductCatalogPanel({
  catalog,
  search,
  categoryId,
  loading,
  error,
  onSearch,
  onCategory,
  onAdd,
  onRetry,
}: ProductCatalogPanelProps) {
  const query = search.trim().toLowerCase()
  const products = (catalog?.products ?? []).filter((product) => {
    const matchesCategory = categoryId === 'all' || product.categoryId === categoryId
    const matchesSearch = !query || product.name.toLowerCase().includes(query)
    return matchesCategory && matchesSearch
  })

  return (
    <div className="tables-catalog__main">
      <div className="tables-catalog__toolbar">
        <SearchInput
          className="tables-catalog__search"
          label=""
          aria-label="Buscar platos o bebidas"
          placeholder="Buscar platos o bebidas…"
          value={search}
          onChange={(event) => onSearch(event.target.value)}
        />
      </div>
      {catalog ? (
        <div className="tables-filters">
          <button
            type="button"
            className={`tables-filter${categoryId === 'all' ? ' tables-filter--active' : ''}`}
            onClick={() => onCategory('all')}
          >
            Todas
          </button>
          {catalog.categories.map((category) => (
            <button
              key={category.id}
              type="button"
              className={`tables-filter${categoryId === category.id ? ' tables-filter--active' : ''}`}
              onClick={() => onCategory(category.id)}
            >
              {CATEGORY_SHORT_NAME[category.name] ?? category.shortName}
            </button>
          ))}
        </div>
      ) : null}
      {loading ? (
        <Spinner size="md" label="Cargando catálogo" />
      ) : error ? (
        <EmptyState
          icon={UtensilsCrossed}
          title="No se pudo cargar el catálogo"
          description={error}
          action={
            onRetry ? (
              <button type="button" className="tables-link-back" onClick={onRetry}>
                Reintentar
              </button>
            ) : null
          }
        />
      ) : products.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title={query ? 'Sin resultados' : 'Catálogo vacío'}
          description={
            query
              ? `No hay platos ni bebidas que coincidan con “${search.trim()}”.`
              : 'No hay productos disponibles en esta categoría.'
          }
        />
      ) : (
        <div className="tables-products">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} onAdd={onAdd} />
          ))}
        </div>
      )}
    </div>
  )
}
