import { Search } from 'lucide-react'
import type { InputHTMLAttributes } from 'react'
import { Input } from '@/design-system/atoms/Input'

export interface SearchInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string
}

export function SearchInput({
  label = 'Buscar',
  className = '',
  ...props
}: SearchInputProps) {
  return (
    <div className={`ds-search-input flex-row ${className}`.trim()}>
      <Input
        type="search"
        leadingIcon={
          <Search
            className="ds-search-input__icon"
            size={16}
            aria-hidden
          />
        }
        label={label}
        className="ds-search-input__field"
        {...props}
      />
    </div>
  )
}
