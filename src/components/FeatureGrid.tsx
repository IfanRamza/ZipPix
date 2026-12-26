import { IsoIcon } from '@/components/illustrations/IsoIcon';
import { cn } from '@/lib/utils';
import type { ComponentProps } from 'react';

const FEATURES: (Pick<ComponentProps<typeof IsoIcon>, 'name' | 'tone'> & {
  title: string;
  body: string;
})[] = [
  {
    name: 'shield',
    tone: 'palm',
    title: 'Private',
    body: 'Runs on your device. Metadata is stripped.',
  },
  { name: 'bolt', tone: 'sun', title: 'Fast', body: 'Off the main thread, in parallel.' },
  { name: 'photos', title: 'Batch', body: 'Up to 20 images, one ZIP.' },
  { name: 'drop', tone: 'sea', title: 'Watermark', body: 'Mark an ID before you share it.' },
  { name: 'star', tone: 'coral', title: 'AI cutout', body: 'Remove backgrounds in one tap.' },
  { name: 'ring', tone: 'coral', title: 'Offline', body: 'Install it and skip the network.' },
];

export function FeatureGrid({ className }: { className?: string }) {
  return (
    <section
      aria-label='Features'
      className={cn('grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-3', className)}
    >
      {FEATURES.map(({ title, body, ...icon }) => (
        <div key={title} className='group flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5'>
          <IsoIcon {...icon} className='shrink-0 sm:size-24' />
          <div>
            <h2 className='font-display text-[20px] font-semibold'>{title}</h2>
            <p className='text-muted-foreground mt-0.5 text-[15px] leading-snug'>{body}</p>
          </div>
        </div>
      ))}
    </section>
  );
}
