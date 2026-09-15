import { Button, EmptyState } from '@/design-system'
import { PERMISSIONS } from '@/constants/permissions'
import { Can } from '@/design-system'
import { AccountCard } from '@/modules/tables/components/AccountCard/AccountCard'
import type { Account } from '@/modules/tables/types'
import { WalletCards } from 'lucide-react'

interface AccountPanelProps {
  accounts: Account[]
  selectedAccountId: string | null
  onSelect: (account: Account) => void
  onCreate: () => void
}

export function AccountPanel({ accounts, selectedAccountId, onSelect, onCreate }: AccountPanelProps) {
  return (
    <section className="tables-panel">
      <div className="tables-panel__header">
        <h2 className="tables-panel__title">Cuentas ({accounts.length})</h2>
        <Can permission={PERMISSIONS.CUENTAS_GESTIONAR}>
          <Button size="sm" variant="secondary" onClick={onCreate}>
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
            onSelect={onSelect}
          />
        ))
      )}
    </section>
  )
}
