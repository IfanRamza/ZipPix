import { Pause, Play } from 'lucide-react';
import { useState } from 'react';

/** Pauses the looping scenery (WCAG 2.2.2). index.css reads the attribute. */
export function MotionToggle() {
  const root = document.documentElement;
  const [paused, setPaused] = useState(root.dataset.motion === 'paused');
  const Icon = paused ? Play : Pause;

  return (
    <button
      type='button'
      onClick={() => {
        root.dataset.motion = paused ? '' : 'paused';
        setPaused(!paused);
      }}
      className='focus-visible:ring-ring inline-flex min-h-6 items-center gap-1.5 rounded-full outline-none hover:underline focus-visible:ring-4 motion-reduce:hidden'
    >
      <Icon aria-hidden className='size-3.5' />
      {paused ? 'Play animations' : 'Pause animations'}
    </button>
  );
}
