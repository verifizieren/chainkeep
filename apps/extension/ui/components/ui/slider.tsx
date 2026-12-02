import * as React from 'react';
import { Slider as SliderPrimitive } from 'radix-ui';
import { cn } from '@/ui/lib/utils';

function Slider({ className, ...props }: React.ComponentProps<typeof SliderPrimitive.Root>) {
  return (
    <SliderPrimitive.Root
      data-slot="slider"
      className={cn('relative flex h-6 w-full touch-none items-center select-none', className)}
      {...props}
    >
      <SliderPrimitive.Track
        data-slot="slider-track"
        className="relative h-1.5 grow overflow-hidden rounded-full bg-field"
      >
        <SliderPrimitive.Range data-slot="slider-range" className="absolute h-full bg-ink" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb
        data-slot="slider-thumb"
        className="block size-6 rounded-full bg-surface shadow-[0_1px_4px_rgb(20_22_26/0.25)] outline-none transition-transform duration-150 hover:scale-110 focus-visible:ring-2 focus-visible:ring-accent active:scale-95"
      />
    </SliderPrimitive.Root>
  );
}

export { Slider };
