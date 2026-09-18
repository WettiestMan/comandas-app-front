import type { Allergen, Product } from '@/modules/tables/types'

interface AllergenWarningProps {
  product: Product
  allergens: Allergen[]
  declaredIds: string[]
}

export function AllergenWarning({ product, allergens, declaredIds }: AllergenWarningProps) {
  const conflicts = declaredIds
    .filter((id) => (product.allergenIds ?? []).includes(id))
    .map((id) => allergens.find((allergen) => allergen.id === id))
    .filter((item): item is Allergen => Boolean(item))

  if (conflicts.length === 0) {
    return null
  }

  return (
    <div className="tables-warning" role="alert">
      <p className="tables-warning__title">Advertencia de alérgeno</p>
      {conflicts.map((allergen) => (
        <p key={allergen.id}>
          El cliente declaró alergia a <strong>{allergen.name.toUpperCase()}</strong>. Este producto contiene{' '}
          {allergen.containsLabel}.
        </p>
      ))}
      <p>Debe informarse al cliente. La autorización de supervisor quedará registrada cuando el backend la active.</p>
    </div>
  )
}
