import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

export function PageShell({
  children,
  className,
  bleed = false,
}: {
  children: ReactNode;
  className?: string;
  /** Let sections run edge to edge; they bring their own container */
  bleed?: boolean;
}) {
  return (
    <div className='flex min-h-dvh flex-col'>
      <Navbar />
      <main className={cn('flex-1', !bleed && 'mx-auto w-full max-w-6xl px-4 sm:px-6', className)}>
        {children}
      </main>
      <Footer />
    </div>
  );
}

export function Hero({
  title,
  subtitle,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-3 space-y-4 duration-700',
        className,
      )}
    >
      <h1 className='text-[42px] leading-[1.05] font-semibold text-balance sm:text-[56px] lg:text-[60px]'>
        {title}
      </h1>
      {subtitle && (
        <p className='text-muted-foreground max-w-md text-[18px] leading-snug sm:text-[20px]'>
          {subtitle}
        </p>
      )}
    </div>
  );
}

/** Headline phrase with a coral wave drawn underneath */
export function WaveUnderline({ children }: { children: ReactNode }) {
  return (
    <span className='text-primary dark:text-link relative inline-block pb-3'>
      {children}
      <svg
        viewBox='0 0 300 14'
        preserveAspectRatio='none'
        aria-hidden
        className='text-coral absolute bottom-0 left-0 h-3 w-full'
      >
        <path
          d='M3 8Q21 -2 39 8T75 8T111 8T147 8T183 8T219 8T255 8T297 7'
          pathLength='1'
          strokeDasharray='1'
          className='animate-draw'
          fill='none'
          stroke='currentColor'
          strokeWidth='5'
          strokeLinecap='round'
        />
      </svg>
    </span>
  );
}
