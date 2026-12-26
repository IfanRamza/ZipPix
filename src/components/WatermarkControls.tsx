import { Button } from '@/components/ui/button';
import { Group, GroupRow } from '@/components/ui/group';
import { SegmentedControl } from '@/components/ui/segmented';
import { Switch } from '@/components/ui/switch';
import { SliderRow } from '@/components/ui/slider-row';
import { autoWatermark, DEFAULT_WATERMARK, WATERMARK_FONTS } from '@/lib/watermark';
import type { Watermark, WatermarkAnchor } from '@/types';
import {
  ArrowDown,
  ArrowDownLeft,
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpLeft,
  ArrowUpRight,
  Circle,
  WandSparkles,
} from 'lucide-react';

const MAX_LENGTH = 200;

const POSITIONS = [
  { value: 'top-left', label: 'Top left', icon: ArrowUpLeft },
  { value: 'top-center', label: 'Top', icon: ArrowUp },
  { value: 'top-right', label: 'Top right', icon: ArrowUpRight },
  { value: 'center-left', label: 'Left', icon: ArrowLeft },
  { value: 'center', label: 'Center', icon: Circle },
  { value: 'center-right', label: 'Right', icon: ArrowRight },
  { value: 'bottom-left', label: 'Bottom left', icon: ArrowDownLeft },
  { value: 'bottom-center', label: 'Bottom', icon: ArrowDown },
  { value: 'bottom-right', label: 'Bottom right', icon: ArrowDownRight },
] as const;

const POSITION_OPTIONS = POSITIONS.map(({ value, label, icon: Icon }) => ({
  value,
  title: label,
  label: (
    <>
      <Icon aria-hidden className='mx-auto size-4' />
      <span className='sr-only'>{label}</span>
    </>
  ),
}));

const FONT_LABELS: Record<Watermark['font'], string> = {
  sans: 'Sans',
  serif: 'Serif',
  mono: 'Mono',
};
const FONT_OPTIONS = (Object.keys(FONT_LABELS) as Watermark['font'][]).map((value) => ({
  value,
  label: <span style={{ fontFamily: WATERMARK_FONTS[value] }}>{FONT_LABELS[value]}</span>,
}));

interface WatermarkControlsProps {
  /** Undefined when the image has no watermark */
  value?: Watermark;
  onChange: (watermark: Watermark | undefined) => void;
}

export function WatermarkControls({ value, onChange }: WatermarkControlsProps) {
  const mark = value ?? DEFAULT_WATERMARK;
  const patch = (changes: Partial<Watermark>) => onChange({ ...mark, ...changes });

  return (
    <div className='space-y-5'>
      <Group title='Text' footer='Say who the copy is for and when, so it is harder to misuse.'>
        <div className='space-y-3 p-3'>
          <textarea
            value={mark.text}
            onChange={(e) => patch({ text: e.target.value })}
            maxLength={MAX_LENGTH}
            rows={2}
            placeholder='For Bank ABC only, 26-12-2026'
            aria-label='Watermark text'
            className='bg-secondary placeholder:text-muted-foreground focus-visible:ring-ring block w-full resize-y rounded-xl px-3 py-2 text-[15px] outline-none focus-visible:ring-4'
          />
          <Button
            variant='secondary'
            className='w-full'
            onClick={() => onChange(autoWatermark(mark, new Date(), navigator.language))}
          >
            <WandSparkles />
            Auto-fill for ID verification
          </Button>
        </div>
        <div className='p-3'>
          <SegmentedControl
            label='Watermark font'
            size='sm'
            value={mark.font}
            options={FONT_OPTIONS}
            onChange={(font) => patch({ font })}
          />
        </div>
      </Group>

      <Group
        title='Position'
        footer={
          mark.repeat
            ? 'Copies cover the whole image, so the mark is much harder to crop out.'
            : 'Pick a spot, or drag the text on the image.'
        }
      >
        <GroupRow label='Repeat pattern' htmlFor='watermark-repeat'>
          <Switch
            id='watermark-repeat'
            checked={mark.repeat}
            onCheckedChange={(repeat) => patch({ repeat })}
          />
        </GroupRow>
        {!mark.repeat && (
          <div className='p-3'>
            <SegmentedControl<WatermarkAnchor>
              label='Watermark position'
              columns={3}
              value={typeof mark.position === 'string' ? mark.position : undefined}
              options={POSITION_OPTIONS}
              onChange={(position) => patch({ position })}
            />
          </div>
        )}
      </Group>

      <Group title='Style'>
        <GroupRow label='Color' htmlFor='watermark-color'>
          <input
            id='watermark-color'
            type='color'
            value={mark.color}
            onChange={(e) => patch({ color: e.target.value })}
            className='focus-visible:ring-ring h-8 w-14 cursor-pointer rounded-lg bg-transparent outline-none focus-visible:ring-4'
          />
        </GroupRow>
        <SliderRow
          label='Size'
          showLabel
          value={mark.size}
          onChange={(size) => patch({ size })}
          min={2}
          max={30}
          unit='%'
        />
        <SliderRow
          label='Rotation'
          showLabel
          value={mark.rotation}
          onChange={(rotation) => patch({ rotation })}
          min={-180}
          max={180}
          unit='°'
        />
        <SliderRow
          label='Opacity'
          showLabel
          value={mark.opacity}
          onChange={(opacity) => patch({ opacity })}
          min={5}
          max={100}
          unit='%'
        />
      </Group>

      {value && (
        <Button variant='destructive' className='w-full' onClick={() => onChange(undefined)}>
          Remove watermark
        </Button>
      )}
    </div>
  );
}
