import { Group } from '@/components/ui/group';
import { buildCssFilter } from '@/lib/editPipeline';
import { createThumbnail } from '@/lib/image';
import { cn } from '@/lib/utils';
import type { EditState } from '@/types';
import { useEffect, useState } from 'react';

type Look = Pick<EditState, 'brightness' | 'contrast' | 'saturation'>;

/** Each look is a starting point: it only moves the sliders below it */
// shortcut: looks can't tint the image, add a colour step to editPipeline when one has to
const PRESETS: { label: string; look: Look }[] = [
  { label: 'Original', look: { brightness: 0, contrast: 0, saturation: 0 } },
  { label: 'Sunny', look: { brightness: 12, contrast: 6, saturation: 25 } },
  { label: 'Lagoon', look: { brightness: -4, contrast: 18, saturation: 45 } },
  { label: 'Mist', look: { brightness: 14, contrast: -22, saturation: -25 } },
  { label: 'Dusk', look: { brightness: -14, contrast: 22, saturation: -15 } },
  { label: 'Mono', look: { brightness: 4, contrast: 14, saturation: -100 } },
];

function useThumbnail(file: File) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    let current: string | undefined;
    let cancelled = false;
    createThumbnail(file)
      .then((thumb) => {
        if (cancelled) return URL.revokeObjectURL(thumb.url);
        current = thumb.url;
        setUrl(thumb.url);
      })
      // The presets work without pictures too
      .catch((error) => console.warn('Filter thumbnails unavailable', error));
    return () => {
      cancelled = true;
      if (current) URL.revokeObjectURL(current);
    };
  }, [file]);
  return url;
}

export function FilterPresets({
  file,
  edit,
  onChange,
}: {
  file: File;
  edit: EditState;
  onChange: (look: Look) => void;
}) {
  const thumbnail = useThumbnail(file);

  return (
    <Group title='Filters'>
      <div className='grid grid-cols-3 gap-2 p-3'>
        {PRESETS.map(({ label, look }) => {
          const active = (Object.keys(look) as (keyof Look)[]).every((k) => edit[k] === look[k]);
          return (
            <button
              key={label}
              type='button'
              aria-pressed={active}
              onClick={() => onChange(look)}
              className='group/look focus-visible:ring-ring rounded-xl text-[12px] font-medium outline-none focus-visible:ring-4'
            >
              <span
                className={cn(
                  'bg-secondary mb-1 block aspect-square overflow-hidden rounded-xl border-2 transition-colors',
                  active ? 'border-link' : 'border-transparent',
                )}
              >
                {thumbnail && (
                  <img
                    src={thumbnail}
                    alt=''
                    style={{ filter: buildCssFilter({ ...edit, ...look }) }}
                    className='size-full object-cover transition-transform duration-300 group-hover/look:scale-110'
                  />
                )}
              </span>
              {label}
            </button>
          );
        })}
      </div>
    </Group>
  );
}
