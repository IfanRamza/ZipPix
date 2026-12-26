import * as SliderPrimitive from '@radix-ui/react-slider';
import * as React from 'react';

import { cn } from '@/lib/utils';

function Slider({
  className,
  defaultValue,
  value,
  min = 0,
  max = 100,
  ...props
}: React.ComponentProps<typeof SliderPrimitive.Root>) {
  const values = value ?? defaultValue ?? [min];
  // Ranges that cross zero fill from zero, so "no change" looks empty
  const percent = (v: number) => ((v - min) / (max - min)) * 100;
  const zero = min < 0 && max > 0 ? percent(0) : null;

  return (
    <SliderPrimitive.Root
      data-slot='slider'
      defaultValue={defaultValue}
      value={value}
      min={min}
      max={max}
      className={cn(
        'relative flex h-7 w-full touch-none items-center select-none data-[disabled]:opacity-50',
        className,
      )}
      {...props}
    >
      <SliderPrimitive.Track className='bg-secondary relative h-1 grow overflow-hidden rounded-full'>
        {zero === null ? (
          <SliderPrimitive.Range className='bg-primary absolute h-full' />
        ) : (
          <span
            className='bg-primary absolute h-full'
            style={{
              left: `${Math.min(zero, percent(values[0]))}%`,
              width: `${Math.abs(percent(values[0]) - zero)}%`,
            }}
          />
        )}
      </SliderPrimitive.Track>
      {values.map((_, index) => (
        <SliderPrimitive.Thumb
          key={index}
          aria-label={props['aria-label']}
          className='focus-visible:ring-ring block size-6 rounded-full bg-white shadow-[0_0.5px_4px_rgb(0_0_0/0.12),0_6px_13px_rgb(0_0_0/0.12)] ring-black/5 transition-transform outline-none focus-visible:ring-4 active:scale-110'
        />
      ))}
    </SliderPrimitive.Root>
  );
}

export { Slider };
