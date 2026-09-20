import type { OrderItem, ProductCatalog } from '@/modules/tables/types'
import { formatCurrency } from '@/utils/formatCurrency'

export function draftCatalogConflicts(items: OrderItem[], catalog: ProductCatalog): string[] {
  const messages: string[] = []
  for (const item of items) {
    const product = catalog.products.find((row) => row.id === item.productId)
    if (!product) {
      messages.push(`${item.productName} ya no está en el catálogo. Revisa el pedido.`)
      continue
    }
    if (!product.available) {
      messages.push(`${item.productName} ya no está disponible.`)
    }
    if (Math.abs(product.price - item.unitPrice) > 0.009) {
      messages.push(
        `El precio de ${item.productName} cambió de ${formatCurrency(item.unitPrice)} a ${formatCurrency(product.price)}. Revisa el pedido actualizado.`,
      )
    }
  }
  return messages
}
