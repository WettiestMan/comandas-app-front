import type { ReactNode } from 'react'
import { Spinner } from '@/design-system/atoms/Spinner'
import { EmptyState } from '@/design-system/molecules/EmptyState'

export interface TableColumn<T> {
  key: string
  header: string
  render: (row: T) => ReactNode
  /** Extra class for the `<th>`/`<td>` pair (e.g. text alignment, fixed width). */
  className?: string
}

export interface TableProps<T> {
  columns: TableColumn<T>[]
  data: T[]
  getRowId: (row: T) => string
  isLoading?: boolean
  emptyTitle?: string
  emptyDescription?: string
  emptyAction?: ReactNode
  /** Called when a row is activated (click/Enter) — omit to render a static table. */
  onRowClick?: (row: T) => void
}

/**
 * Generic, presentation-only data table. Horizontal scroll on narrow
 * viewports keeps every column reachable instead of squeezing content.
 */
export function Table<T>({
  columns,
  data,
  getRowId,
  isLoading = false,
  emptyTitle = 'Sin registros',
  emptyDescription,
  emptyAction,
  onRowClick,
}: TableProps<T>) {
  return (
    <div className="ds-table-wrapper">
      <table className="ds-table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} className={column.className}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {isLoading ? (
            <tr>
              <td colSpan={columns.length} className="ds-table__state-cell">
                <Spinner size="md" label="Cargando registros" />
              </td>
            </tr>
          ) : data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="ds-table__state-cell">
                <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />
              </td>
            </tr>
          ) : (
            data.map((row) => (
              <tr
                key={getRowId(row)}
                className={onRowClick ? 'ds-table__row--clickable' : undefined}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                tabIndex={onRowClick ? 0 : undefined}
                onKeyDown={
                  onRowClick
                    ? (event) => {
                        if (event.key === 'Enter') {
                          onRowClick(row)
                        }
                      }
                    : undefined
                }
              >
                {columns.map((column) => (
                  <td key={column.key} className={column.className}>
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
