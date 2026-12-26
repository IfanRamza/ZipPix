import { Dropzone } from '@/components/Dropzone';
import { ACCEPTED_TYPES } from '@/components/ImageUploader';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { Button } from '@/components/ui/button';
import { usePasteImages } from '@/hooks/usePasteImages';
import { useBatchStats, useBatchStore } from '@/store/batchStore';
import { AlertTriangle, ImagePlus } from 'lucide-react';
import { useRef, useState } from 'react';

interface BatchUploaderProps {
  compact?: boolean;
}

export function BatchUploader({ compact = false }: BatchUploaderProps) {
  const [isOpening, setIsOpening] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const addFiles = useBatchStore((s) => s.addFiles);
  const notice = useBatchStore((s) => s.notice);
  const setNotice = useBatchStore((s) => s.setNotice);
  const { canAddMore, remainingSlots, maxSize } = useBatchStats();

  const handleFiles = async (list: FileList | File[] | null) => {
    if (!list?.length || isOpening) return;
    setIsOpening(true);
    try {
      await addFiles(Array.from(list));
    } finally {
      setIsOpening(false);
    }
  };

  usePasteImages((files) => {
    if (canAddMore) void handleFiles(files);
    else setNotice(`The batch is full (${maxSize} images).`);
  });

  const input = (
    <input
      type='file'
      ref={fileInputRef}
      className='hidden'
      accept={ACCEPTED_TYPES}
      multiple
      onClick={(e) => e.stopPropagation()}
      aria-label='Choose images'
      onChange={(e) => {
        void handleFiles(e.target.files);
        e.target.value = '';
      }}
    />
  );

  const noticeEl = isOpening ? (
    <p role='status' className='text-muted-foreground flex items-center gap-1.5 text-[13px]'>
      <LoadingSpinner size={16} />
      Opening images…
    </p>
  ) : (
    notice && (
      <p role='status' className='text-warning flex items-center gap-1.5 text-[13px]'>
        <AlertTriangle className='size-4 shrink-0' />
        {notice}
      </p>
    )
  );

  if (compact) {
    return (
      <div className='flex flex-wrap items-center justify-end gap-3'>
        {input}
        {noticeEl}
        <Button
          variant='secondary'
          onClick={() => fileInputRef.current?.click()}
          disabled={!canAddMore}
        >
          <ImagePlus />
          Add Images
          <span className='text-muted-foreground tabular'>({remainingSlots} left)</span>
        </Button>
      </div>
    );
  }

  return (
    <div className='space-y-3'>
      <Dropzone
        title={`Drop up to ${maxSize} images`}
        buttonLabel='Select Images'
        icon='photos'
        busy={isOpening}
        onOpenPicker={() => fileInputRef.current?.click()}
        onFiles={(files) => canAddMore && void handleFiles(files)}
      >
        {input}
      </Dropzone>
      {noticeEl}
    </div>
  );
}
