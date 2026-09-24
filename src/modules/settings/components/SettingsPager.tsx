interface SettingsPagerProps {
  page: number
  totalPages: number
  total: number
  onPageChange: (page: number) => void
  disabled?: boolean
}

export function SettingsPager({ page, totalPages, total, onPageChange, disabled }: SettingsPagerProps) {
  if (total === 0) {
    return null
  }

  return (
    <div className="settings-pager">
      <span>
        Página {page} de {totalPages} · {total} registro{total === 1 ? '' : 's'}
      </span>
      <div className="settings-pager__buttons">
        <button type="button" className="settings-icon-button" disabled={disabled || page <= 1} onClick={() => onPageChange(page - 1)}>
          Anterior
        </button>
        <button
          type="button"
          className="settings-icon-button"
          disabled={disabled || page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Siguiente
        </button>
      </div>
    </div>
  )
}
