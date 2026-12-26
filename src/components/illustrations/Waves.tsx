import { cn } from '@/lib/utils';

// One 1200-wide period drawn twice, so sliding by half loops seamlessly.
// It starts and ends at the same height and slope to avoid a kink at the seam.
const CREST = 'M0 32C120 12 240 4 400 22S640 58 800 40S1080 52 1200 32';
const WAVE = `${CREST}V90H0Z`;

const LAYERS = [
  { fill: 'var(--wave-back)', className: 'h-full animate-wave [animation-duration:22s]' },
  {
    fill: 'var(--wave-mid)',
    className: 'h-4/5 animate-wave [animation-duration:15s] [animation-direction:reverse]',
  },
  { fill: 'var(--wave-front)', className: 'h-3/5 animate-wave [animation-duration:10s]' },
];

/** Rolling water edge between two page sections. Colours come from --wave-* tokens. */
export function Waves({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn('ambient relative -mb-px h-16 overflow-hidden sm:h-24', className)}
    >
      {LAYERS.map(({ fill, className: layer }) => (
        <svg
          key={fill}
          viewBox='0 0 2400 90'
          preserveAspectRatio='none'
          className={cn('absolute -bottom-0.5 left-0 w-[200%] min-w-[1800px]', layer)}
        >
          <path d={WAVE} fill={fill} />
          <path d={WAVE} fill={fill} transform='translate(1200)' />
        </svg>
      ))}
    </div>
  );
}
