import { Button } from '@/components/ui/button';
import { Group } from '@/components/ui/group';
import { ToggleChip } from '@/components/ui/toggle-chip';
import { ASPECT_PRESETS, type CropSelection } from '@/hooks/useCropSelection';
import type { CropArea } from '@/types';
import ReactCrop from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';

/** The image with a draggable selection */
export function CropCanvas({
  tool,
  imageUrl,
  crop,
}: {
  tool: CropSelection;
  imageUrl: string;
  crop?: CropArea;
}) {
  return (
    <ReactCrop
      crop={tool.selection}
      onChange={(_, percent) => tool.select(percent)}
      aspect={tool.aspect}
      keepSelection
      // The library makes the image inherit this, so a limit on the <img> has no effect
      className='max-h-[calc(58dvh-8rem)] md:max-h-[calc(100dvh-8rem)]'
    >
      <img src={imageUrl} alt='Crop area' onLoad={(e) => tool.start(e, crop)} />
    </ReactCrop>
  );
}

/** Aspect ratios and actions, for the side panel */
export function CropPanel({
  tool,
  onApply,
  onCancel,
  onRemove,
}: {
  tool: CropSelection;
  onApply: () => void;
  onCancel: () => void;
  /** Present when the image is already cropped */
  onRemove?: () => void;
}) {
  return (
    <div className='space-y-5'>
      <Group title='Aspect ratio'>
        <div className='grid grid-cols-3 gap-2 p-3'>
          {ASPECT_PRESETS.map(({ label, value }) => (
            <ToggleChip
              key={label}
              pressed={tool.aspect === value}
              onClick={() => tool.changeAspect(value)}
            >
              {label}
            </ToggleChip>
          ))}
        </div>
      </Group>
      <div className='flex gap-2'>
        <Button variant='secondary' className='flex-1' onClick={onCancel}>
          Cancel crop
        </Button>
        <Button className='flex-1' onClick={onApply}>
          Apply crop
        </Button>
      </div>
      {onRemove && (
        <button
          type='button'
          onClick={onRemove}
          className='text-link w-full text-center text-[13px] hover:underline'
        >
          Remove existing crop
        </button>
      )}
    </div>
  );
}
