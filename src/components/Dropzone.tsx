import { IsoIcon } from '@/components/illustrations/IsoIcon';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { Button } from '@/components/ui/button';
import { Kbd } from '@/components/ui/kbd';
import { WaterFill } from '@/components/ui/water-fill';
import { PASTE_SHORTCUT } from '@/hooks/usePasteImages';
import { cn } from '@/lib/utils';
import { useState, type ReactNode } from 'react';

interface DropzoneProps {
  title: string;
  buttonLabel: string;
  /** Size or count limit, shown after the accepted formats */
  hint?: string;
  icon: 'photo' | 'photos';
  busy?: boolean;
  onOpenPicker: () => void;
  onFiles: (files: FileList) => void;
  /** The hidden file input and any message to show below the button */
  children?: ReactNode;
}

/** Drop target whose water rises while files hover over it */
export function Dropzone({
  title,
  buttonLabel,
  hint,
  icon,
  busy = false,
  onOpenPicker,
  onFiles,
  children,
}: DropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        if (!busy) setIsDragging(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setIsDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        onFiles(e.dataTransfer.files);
      }}
      onClick={onOpenPicker}
      className={cn(
        'group bg-card shadow-card relative isolate cursor-pointer overflow-hidden rounded-[28px] p-2 transition-shadow duration-300',
        isDragging && 'ring-primary ring-4',
        busy && 'cursor-wait',
      )}
    >
      <WaterFill level={busy ? 85 : isDragging ? 60 : 14} />
      <div
        className={cn(
          'flex flex-col items-center justify-center rounded-[22px] border-2 border-dashed px-6 py-8 text-center transition-colors',
          isDragging ? 'border-primary' : 'border-hairline group-hover:border-primary/50',
        )}
      >
        <div className='mb-3 flex h-24 items-center justify-center'>
          {busy ? <LoadingSpinner size={36} /> : <IsoIcon name={icon} className='size-24' />}
        </div>
        <h2 className='text-[24px] font-semibold'>
          {busy ? 'Opening…' : isDragging ? 'Drop to start' : title}
        </h2>
        <p className='text-muted-foreground mt-1 mb-5 text-[15px]'>
          JPEG, PNG, WebP, AVIF, GIF or HEIC{hint}
          <span className='mt-1 block'>
            or paste with <Kbd>{PASTE_SHORTCUT}</Kbd>
          </span>
        </p>
        <Button
          size='lg'
          className='min-w-44'
          disabled={busy}
          onClick={(e) => {
            e.stopPropagation();
            onOpenPicker();
          }}
        >
          {buttonLabel}
        </Button>
        {children}
      </div>
    </div>
  );
}
