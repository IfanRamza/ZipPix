import { BatchControls } from '@/components/BatchControls';
import { BatchQueue } from '@/components/BatchQueue';
import { BatchUploader } from '@/components/BatchUploader';
import { ControlPanel } from '@/components/ControlPanel';
import { Landing } from '@/components/Landing';
import { PageShell, WaveUnderline } from '@/components/PageShell';
import { useBatchProcessor } from '@/hooks/useBatchProcessor';
import { useBatchStats, useBatchStore } from '@/store/batchStore';

export function BatchPage() {
  const settings = useBatchStore((s) => s.settings);
  const updateSettings = useBatchStore((s) => s.updateSettings);
  const resetSettings = useBatchStore((s) => s.resetSettings);
  const { total } = useBatchStats();
  const { start, isProcessing } = useBatchProcessor();

  if (total === 0) {
    return (
      <Landing
        title={
          <>
            Many images.
            <br />
            <WaveUnderline>One ZIP.</WaveUnderline>
          </>
        }
        subtitle='Up to 20 images, same settings, processed in parallel.'
        uploader={<BatchUploader />}
      />
    );
  }

  return (
    <PageShell className='py-6 sm:py-10'>
      <div className='mb-6 flex flex-wrap items-end justify-between gap-4'>
        <h1 className='text-[28px] font-semibold sm:text-[34px]'>Batch</h1>
        <BatchUploader compact />
      </div>

      <div className='grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8'>
        <div className='min-w-0 space-y-6'>
          <BatchControls onStart={start} />
          <BatchQueue />
        </div>
        <aside className='lg:sticky lg:top-20 lg:self-start'>
          <fieldset disabled={isProcessing} className='disabled:opacity-60'>
            <legend className='sr-only'>Batch settings</legend>
            <ControlPanel
              settings={settings}
              onSettingsChange={updateSettings}
              onReset={resetSettings}
            />
          </fieldset>
        </aside>
      </div>
    </PageShell>
  );
}
