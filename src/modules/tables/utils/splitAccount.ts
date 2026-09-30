export function newAccountProductIds(sourceItemIds: string[], stayItemIds: string[]): string[] {
  const stay = new Set(stayItemIds)
  return sourceItemIds.filter((itemId) => !stay.has(itemId))
}
