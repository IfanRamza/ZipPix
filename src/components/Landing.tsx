import { BeachScene } from '@/components/illustrations/BeachScene';
import { Waves } from '@/components/illustrations/Waves';
import { Hero, PageShell } from '@/components/PageShell';
import type { ReactNode } from 'react';

/** Start screen shared by single and batch mode: headline and dropzone beside the beach */
export function Landing({
  title,
  subtitle,
  uploader,
  children,
}: {
  title: ReactNode;
  subtitle: ReactNode;
  uploader: ReactNode;
  /** Shown on the sand below the shoreline */
  children?: ReactNode;
}) {
  return (
    <PageShell bleed>
      <section className='bg-sky'>
        <div className='mx-auto grid max-w-6xl items-center gap-x-12 gap-y-10 px-4 pt-10 pb-6 sm:px-6 lg:grid-cols-[1fr_1.05fr] lg:pt-14'>
          <div>
            <Hero title={title} subtitle={subtitle} />
            <div className='motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 mt-8 duration-700'>
              {uploader}
            </div>
          </div>
          <BeachScene className='mx-auto max-w-lg lg:max-w-none' />
        </div>
        {children && <Waves className='shoreline' />}
      </section>
      {/* The sand runs on underneath the footer's waves */}
      {children && (
        <section className='bg-sand -mb-12 pb-12 sm:-mb-16 sm:pb-16'>{children}</section>
      )}
    </PageShell>
  );
}
