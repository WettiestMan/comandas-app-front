import { Button, EmptyState } from '@/design-system'
import { PERMISSIONS } from '@/constants/permissions'
import { Can } from '@/design-system'
import { AccountCard } from '@/modules/tables/components/AccountCard/AccountCard'
import type { Account, AccountItemAllocation, Order } from '@/modules/tables/types'
import { accountUnitCount } from '@/modules/tables/utils/accountLines'
import { WalletCards } from 'lucide-react'

interface AccountPanelProps {
  accounts: Account[]
  orders: Order[]
  allocations: AccountItemAllocation[]
  selectedAccountId: string | null
  busy?: boolean
  onSelect: (account: Account) => void
  onCreate: () => void
}

export function AccountPanel({
  accounts,
  orders,
  allocations,
  selectedAccountId,
  busy,
  onSelect,
  onCreate,
}: AccountPanelProps) {
  return (
    <section className="tables-billing__accounts">
      <div className="tables-panel__header">
        <h2 className="tables-panel__title">Cuentas ({accounts.length})</h2>
        <Can permission={PERMISSIONS.CUENTAS_GESTIONAR}>
          <Button size="sm" variant="ghost" onClick={onCreate} disabled={busy}>
            + Nueva cuenta
          </Button>
        </Can>
      </div>
      {accounts.length === 0 ? (
        <EmptyState icon={WalletCards} title="Sin cuentas" description="Abre la mesa para crear la cuenta general." />
      ) : (
        accounts.map((account) => (
          <AccountCard
            key={account.id}
            account={account}
            selected={account.id === selectedAccountId}
            unitCount={accountUnitCount(account.id, orders, allocations)}
            onSelect={onSelect}
          />
        ))
      )}
    </section>
  )
}
