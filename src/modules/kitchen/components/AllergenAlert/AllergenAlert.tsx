import { AlertTriangle } from 'lucide-react'

export function AllergenAlert({ allergens }: { allergens: string[] }) {
  if (allergens.length === 0) return null
  return (
    <p className="kitchen-allergen" role="alert">
      <AlertTriangle size={14} aria-hidden /> Alergia: {allergens.join(' · ')}
    </p>
  )
}
