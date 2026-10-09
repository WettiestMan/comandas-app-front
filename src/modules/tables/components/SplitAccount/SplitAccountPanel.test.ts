import { describe, expect, it } from 'vitest'
import { newAccountProductIds } from '@/modules/tables/utils/splitAccount'

describe('newAccountProductIds', () => {
  it('moves every product that was not explicitly marked to stay in the original account', () => {
    expect(newAccountProductIds(['item-1', 'item-2', 'item-3'], ['item-2'])).toEqual(['item-1', 'item-3'])
  })

  it('moves every product by default when none were marked to stay', () => {
    expect(newAccountProductIds(['item-1', 'item-2'], [])).toEqual(['item-1', 'item-2'])
  })
})
