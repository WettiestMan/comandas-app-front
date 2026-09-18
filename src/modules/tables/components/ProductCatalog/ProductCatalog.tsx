import { SearchInput } from '@/design-system'
import { ProductCard } from '@/modules/tables/components/ProductCard/ProductCard'
import type { Product, ProductCatalog } from '@/modules/tables/types'
import { CATEGORY_SHORT_NAME } from '@/modules/tables/constants/catalog'

interface ProductCatalogPanelProps {
  catalog: ProductCatalog
  search: string
  categoryId: string
  onSearch: (value: string) => void
  onCategory: (value: string) => void
  onAdd: (product: Product) => void
}

export function ProductCatalogPanel({
  catalog,
  search,
  categoryId,
  onSearch,
  onCategory,
  onAdd,
}: ProductCatalogPanelProps) {
  const query = search.trim().toLowerCase()
  const products = catalog.products.filter((product) => {
    const matchesCategory = categoryId === 'all' || product.categoryId === categoryId
    const matchesSearch =
      !query ||
      product.name.toLowerCase().includes(query) ||
      (product.kitchenAreaName ?? '').toLowerCase().includes(query)
    return matchesCategory && matchesSearch
  })

  return (
    <div>
      <div className="tables-catalog__toolbar">
        <SearchInput
          className="tables-catalog__search"
          label=""
          aria-label="Buscar plato"
          placeholder="Buscar platos"
          value={search}
          onChange={(event) => onSearch(event.target.value)}
        />
      </div>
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
      <div className="tables-products">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} onAdd={onAdd} />
        ))}
      </div>
    </div>
  )
}
