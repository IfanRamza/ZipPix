import { Button } from '@/components/ui/button';
import { useBatchStore } from '@/store/batchStore';
import { useImageStore } from '@/store/imageStore';
import { useEffect, type ReactNode } from 'react';

const RELOADED_AT = 'zippix:reloaded-at';

/** Reload into the new version, unless that loses work or didn't help a moment ago */
function reloadIfSafe() {
  if (useImageStore.getState().originalImage || useBatchStore.getState().items.length) return;
  try {
    if (Date.now() - Number(sessionStorage.getItem(RELOADED_AT)) < 30_000) return;
    sessionStorage.setItem(RELOADED_AT, String(Date.now()));
  } catch {
    return; // Without storage there is no way to notice a reload loop
  }
  location.reload();
}

/**
 * Shown when part of the app could not be loaded, usually because a deploy
 * replaced the files an open tab still refers to.
 */
export function LoadError({ children }: { children?: ReactNode }) {
  useEffect(reloadIfSafe, []);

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
