import { cn } from '@/lib/utils';
import { useRef, type KeyboardEvent, type ReactNode } from 'react';

export interface SegmentOption<T extends string> {
  value: T;
  label: ReactNode;
  disabled?: boolean;
  title?: string;
}

interface SegmentedControlProps<T extends string> {
  /** Undefined when none of the options applies */
  value: T | undefined;
  options: SegmentOption<T>[];
  onChange: (value: T) => void;
  label: string;
  className?: string;
  size?: 'sm' | 'default';
  /** Lay the options out as a grid; up and down then move by a row */
  columns?: number;
}

/** iOS-style segmented control with radio-group semantics and arrow-key navigation */
export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  label,
  className,
  size = 'default',
  columns,
}: SegmentedControlProps<T>) {
  const groupRef = useRef<HTMLDivElement>(null);
  // With nothing selected, the first option keeps the group reachable by keyboard
  const focusable = options.some((o) => o.value === value)
    ? value
    : options.find((o) => !o.disabled)?.value;

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    const enabled = options.filter((o) => !o.disabled);
    const index = enabled.findIndex((o) => o.value === value);
    const step = e.key === 'ArrowUp' || e.key === 'ArrowDown' ? (columns ?? 1) : 1;
    const delta = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -step : step;
    const next = enabled[(index + delta + enabled.length) % enabled.length];
    onChange(next.value);
    groupRef.current
      ?.querySelector<HTMLButtonElement>(`[data-value="${CSS.escape(next.value)}"]`)
      ?.focus();
  };

  return (
    <div
      ref={groupRef}
      role='radiogroup'
      aria-label={label}
      onKeyDown={handleKeyDown}
      className={cn(
        'bg-secondary grid rounded-[10px] p-0.5',
        !columns && 'auto-cols-fr grid-flow-col',
        className,
      )}
      style={columns ? { gridTemplateColumns: `repeat(${columns}, 1fr)` } : undefined}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type='button'
            role='radio'
            aria-checked={selected}
            data-value={option.value}
            tabIndex={option.value === focusable ? 0 : -1}
            disabled={option.disabled}
            title={option.title}
            onClick={() => onChange(option.value)}
            className={cn(
              'focus-visible:ring-ring rounded-[8px] px-2 font-medium whitespace-nowrap transition-all duration-200 outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-35',
              size === 'sm' ? 'h-7 text-[12px]' : 'h-8 text-[13px]',
              selected
                ? 'bg-raised text-foreground shadow-[0_2px_6px_rgb(11_43_58/0.16)]'
                : 'text-foreground/80 hover:text-foreground',
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
