import { Badge, Button } from '@/design-system'
import type { Product } from '@/modules/tables/types'
import { formatCurrency } from '@/utils/formatCurrency'
import { CATEGORY_SHORT_NAME } from '@/modules/tables/constants/catalog'

interface ProductCardProps {
  product: Product
  onAdd: (product: Product) => void
}

export function ProductCard({ product, onAdd }: ProductCardProps) {
  const category = CATEGORY_SHORT_NAME[product.categoryName] ?? product.categoryName

  return (
    <article className={`tables-product${product.available ? '' : ' tables-product--unavailable'}`}>
      <div className="tables-product__body">
        <div className="tables-product__copy">
          {product.imageUrl ? (
            <img className="tables-product__thumb" src={product.imageUrl} alt="" />
          ) : null}
          <div>
            <p className="tables-product__name">{product.name}</p>
            <p className="tables-item__meta">
              {category} · {product.kitchenAreaName}
            </p>
          </div>
        </div>
        <div className="tables-product__footer">
          <p className="tables-product__price">{formatCurrency(product.price)}</p>
          {product.available ? (
            <Button size="sm" variant="ghost" onClick={() => onAdd(product)}>
              + Agregar
            </Button>
          ) : (
            <Badge variant="default">Agotado</Badge>
          )}
        </div>
      </div>
    </article>
  )
}
