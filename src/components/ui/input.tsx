import * as React from 'react'

import { cn } from '@/lib/utils'

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'flex h-11 w-full min-w-0 rounded-lg border border-transparent bg-surface px-3 py-1 text-sm transition-colors outline-none placeholder:text-[#9aa0aa] disabled:cursor-not-allowed disabled:opacity-50 read-only:text-muted-foreground',
        'focus-visible:border-ring focus-visible:bg-background focus-visible:outline-none',
        'aria-invalid:border-destructive aria-invalid:outline-destructive/30',
        className,
      )}
      {...props}
    />
  )
}

export { Input }
