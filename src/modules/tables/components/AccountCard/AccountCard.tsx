import { Badge } from '@/design-system'
import { ACCOUNT_STATUS_BADGE, ACCOUNT_STATUS_LABELS } from '@/modules/tables/constants/labels'
import type { Account } from '@/modules/tables/types'

interface AccountCardProps {
  account: Account
  selected?: boolean
  unitCount?: number
  onSelect: (account: Account) => void
}

export function AccountCard({ account, selected, unitCount = 0, onSelect }: AccountCardProps) {
  return (
    <button
      type="button"
      className={`tables-account${selected ? ' tables-account--active' : ''}`}
      onClick={() => onSelect(account)}
      aria-pressed={selected}
    >
      <div className="tables-account__top">
        <span className="tables-account__name">{account.name}</span>
        <Badge variant={ACCOUNT_STATUS_BADGE[account.status]}>{ACCOUNT_STATUS_LABELS[account.status]}</Badge>
      </div>
      <span className="tables-card__meta">
        {account.dinerCount} persona{account.dinerCount === 1 ? '' : 's'}
        {` · ${unitCount} unidad${unitCount === 1 ? '' : 'es'}`}
      </span>
    </button>
  )
}
