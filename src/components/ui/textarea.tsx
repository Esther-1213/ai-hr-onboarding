import * as React from 'react'

import { cn } from '@/lib/utils'

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        'flex field-sizing-content min-h-20 w-full rounded-lg border border-transparent bg-surface px-3 py-2 text-sm leading-relaxed transition-colors outline-none placeholder:text-[#9aa0aa] disabled:cursor-not-allowed disabled:opacity-50 read-only:text-muted-foreground',
        'focus-visible:border-ring focus-visible:bg-background focus-visible:outline-none',
        'aria-invalid:border-destructive',
        className,
      )}
      {...props}
    />
  )
}

export { Textarea }
