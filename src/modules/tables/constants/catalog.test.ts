import { describe, expect, it } from 'vitest'
import { spanishAllergenName } from '@/modules/tables/constants/catalog'

describe('spanishAllergenName', () => {
  it('returns Spanish names for mixed English labels', () => {
    expect(spanishAllergenName('Bean Soya')).toBe('Soya')
    expect(spanishAllergenName('Milk Lácteos')).toBe('Lácteos')
    expect(spanishAllergenName('Wheat Gluten')).toBe('Gluten')
  })

  it('prefers the allergen code when present', () => {
    expect(spanishAllergenName('Bean Soya', 'SOY')).toBe('Soya')
    expect(spanishAllergenName('Milk', 'DAIRY')).toBe('Lácteos')
  })
})
