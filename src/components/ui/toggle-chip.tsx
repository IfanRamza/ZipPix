import { cn } from '@/lib/utils';
import type { ComponentProps } from 'react';

/** Pill that is either on or off, for picking a preset */
export function ToggleChip({
  pressed,
  className,
  ...props
}: Omit<ComponentProps<'button'>, 'type'> & { pressed: boolean }) {
  return (
    <button
      type='button'
      aria-pressed={pressed}
      className={cn(
        'focus-visible:ring-ring rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors outline-none focus-visible:ring-2',
        pressed ? 'bg-primary text-primary-foreground' : 'bg-secondary hover:bg-foreground/10',
        className,
      )}
      {...props}
    />
  );
}
