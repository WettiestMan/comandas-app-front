import { TableCard } from '@/modules/tables/components/TableCard/TableCard'
import type { Table } from '@/modules/tables/types'

interface TableGridProps {
  tables: Table[]
  selectedTableId: string | null
  onSelect: (table: Table) => void
}

export function TableGrid({ tables, selectedTableId, onSelect }: TableGridProps) {
  return (
    <div className="tables-grid">
      {tables.map((table) => (
        <TableCard
          key={table.id}
          table={table}
          selected={table.id === selectedTableId}
          onSelect={onSelect}
        />
      ))}
    </div>
  )
}
