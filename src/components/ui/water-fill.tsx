import { cn } from '@/lib/utils';

/**
 * Water that rises behind a card's content to show a level (0-100).
 * The parent needs `relative isolate overflow-hidden`. Decorative: pair it
 * with text or a progressbar role.
 */
export function WaterFill({ level, className }: { level: number; className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        'pointer-events-none absolute inset-0 -z-10 transition-transform duration-1000 ease-out',
        className,
      )}
      // The extra 14px hides the crest completely at level 0
      style={{ transform: `translateY(calc(${100 - level}% + ${level > 0 ? 0 : 14}px))` }}
    >
      <svg
        viewBox='0 0 400 14'
        preserveAspectRatio='none'
        className='ambient animate-wave absolute -top-[13px] left-0 h-3.5 w-[200%] [animation-duration:5s]'
      >
        <path
          d='M0 7Q25 -5 50 7T100 7T150 7T200 7T250 7T300 7T350 7T400 7V15H0Z'
          fill='var(--water-tint)'
        />
      </svg>
      <div className='h-full bg-(--water-tint)' />
    </div>
  );
}
