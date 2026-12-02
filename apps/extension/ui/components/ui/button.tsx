import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import { cn } from '@/ui/lib/utils';

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap outline-none transition-[transform,background-color,color,opacity] duration-150 active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[18px]",
  {
    variants: {
      variant: {
        default: 'bg-ink text-white hover:bg-ink/85 disabled:bg-field disabled:text-faint',
        secondary: 'bg-field text-ink hover:bg-ink/15 disabled:opacity-40',
        ghost: 'text-ink hover:bg-ink/[0.07] disabled:opacity-40',
        danger: 'text-conflict hover:bg-conflict/10',
        link: 'text-subtle underline-offset-4 hover:text-ink hover:underline',
      },
      size: {
        default: 'h-10 px-4 text-sm',
        lg: 'h-12 w-full px-6 text-[15px]',
        sm: 'h-8 px-3.5 text-[13px]',
        icon: 'size-9',
        'icon-sm': "size-8 [&_svg:not([class*='size-'])]:size-4",
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  type = 'button',
  ...props
}: React.ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'button';
  return (
    <Comp
      data-slot="button"
      type={asChild ? undefined : type}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
