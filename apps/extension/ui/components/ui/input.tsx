import * as React from 'react';
import { cn } from '@/ui/lib/utils';

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'h-12 w-full min-w-0 rounded-2xl bg-surface px-4 text-[15px] text-ink outline-none transition-shadow duration-150 placeholder:text-faint focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50',
        className,
      )}
      {...props}
    />
  );
}

export { Input };
