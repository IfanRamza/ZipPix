import { Button } from '@/components/ui/button';
import type { ReactNode } from 'react';

/** Explains that part of the app could not be loaded and offers a way out */
export function LoadError({ children }: { children?: ReactNode }) {
  return (
    <div role='alert' className='mx-auto max-w-md space-y-4 py-20 text-center'>
      <h1 className='text-[28px] font-semibold'>This part didn’t load</h1>
      <p className='text-muted-foreground'>
        ZipPix was probably updated while this tab was open, or the connection dropped. Reloading
        fixes it, but closes the image you have open.
      </p>
      <div className='flex justify-center gap-2'>
        {children}
        <Button onClick={() => location.reload()}>Reload</Button>
      </div>
    </div>
  );
}
