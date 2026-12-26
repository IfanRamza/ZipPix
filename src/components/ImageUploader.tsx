import { Dropzone } from '@/components/Dropzone';
import { usePasteImages } from '@/hooks/usePasteImages';
import { INTAKE_MESSAGES, MAX_FILE_SIZE, prepareImage } from '@/lib/intake';
import { AlertCircle } from 'lucide-react';
import { useCallback, useRef, useState, type ChangeEvent } from 'react';

interface ImageUploaderProps {
  onUpload: (file: File) => void | Promise<void>;
  /** Called instead of onUpload for several images. Resolves with a message if none could be used. */
  onMultiple?: (files: File[]) => Promise<string | null>;
  maxSize?: number; // in bytes
}

export const ACCEPTED_TYPES =
  'image/jpeg,image/png,image/webp,image/avif,image/gif,image/heic,image/heif,.heic,.heif';

export function ImageUploader({
  onUpload,
  onMultiple,
  maxSize = MAX_FILE_SIZE,
}: ImageUploaderProps) {
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = useCallback(
    async (file: File) => {
      setError(null);
      setIsVerifying(true);
      try {
        // Security: magic bytes are verified so a renamed file can't masquerade as an image
        const result = await prepareImage(file, maxSize);
        if (!result.ok) {
          setError(
            result.error === 'size'
              ? `File is larger than ${Math.round(maxSize / 1024 / 1024)} MB.`
              : INTAKE_MESSAGES[result.error],
          );
          return;
        }
        await onUpload(result.file);
      } catch (e) {
        console.warn('Upload failed', e);
        setError(INTAKE_MESSAGES.corrupt);
      } finally {
        setIsVerifying(false);
      }
    },
    [maxSize, onUpload],
  );

  const processSeveral = async (files: File[], handle: NonNullable<typeof onMultiple>) => {
    setError(null);
    setIsVerifying(true);
    try {
      setError(await handle(files));
    } finally {
      setIsVerifying(false);
    }
  };

  // Several files at once belong in batch mode, when the page offers it
  const handleFiles = (list: FileList | File[] | null | undefined) => {
    const files = Array.from(list ?? []);
    if (isVerifying || !files.length) return;
    if (files.length > 1 && onMultiple) void processSeveral(files, onMultiple);
    else void processFile(files[0]);
  };

  usePasteImages(handleFiles);

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    handleFiles(e.target.files);
    e.target.value = '';
  };

  const openPicker = () => !isVerifying && fileInputRef.current?.click();

  return (
    <Dropzone
      title='Drop your image here'
      buttonLabel='Select Image'
      hint={`, up to ${Math.round(maxSize / 1024 / 1024)} MB`}
      icon='photo'
      busy={isVerifying}
      onOpenPicker={openPicker}
      onFiles={handleFiles}
    >
      <input
        type='file'
        ref={fileInputRef}
        className='hidden'
        accept={ACCEPTED_TYPES}
        multiple={!!onMultiple}
        onChange={handleFileSelect}
        onClick={(e) => e.stopPropagation()}
        disabled={isVerifying}
        aria-label='Choose an image'
      />
      {error && (
        <div
          role='alert'
          className='bg-card text-destructive motion-safe:animate-in motion-safe:fade-in mt-5 flex items-center gap-2 rounded-2xl px-4 py-2 text-[13px] font-medium'
        >
          <AlertCircle className='size-4 shrink-0' />
          {error}
        </div>
      )}
    </Dropzone>
  );
}
