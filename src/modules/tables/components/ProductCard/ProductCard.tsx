import { Badge, Button } from '@/design-system'
import type { Product } from '@/modules/tables/types'
import { formatCurrency } from '@/utils/formatCurrency'
import { CATEGORY_SHORT_NAME } from '@/modules/tables/constants/catalog'

interface ProductCardProps {
  product: Product
  onAdd: (product: Product) => void
}

export function ProductCard({ product, onAdd }: ProductCardProps) {
  return (
    <article className="tables-product">
      {product.imageUrl ? (
        <img className="tables-product__image" src={product.imageUrl} alt="" />
      ) : (
        <div className="tables-product__image" />
      )}
      <div className="tables-product__body">
        <p className="tables-product__name">{product.name}</p>
        <p className="tables-product__price">{formatCurrency(product.price)}</p>
        <p className="tables-item__meta">
          {CATEGORY_SHORT_NAME[product.categoryName] ?? product.categoryName} · {product.kitchenAreaName}
        </p>
        <Badge variant={product.available ? 'success' : 'default'}>
          {product.available ? 'Disponible' : 'Agotado'}
        </Badge>
        <Button size="sm" disabled={!product.available} onClick={() => onAdd(product)}>
          + Agregar
        </Button>
      </div>
    </article>
  )
}
