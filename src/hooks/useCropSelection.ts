import type { CropArea, ImageDimensions } from '@/types';
import { useState, type SyntheticEvent } from 'react';
import { centerCrop, makeAspectCrop, type PercentCrop } from 'react-image-crop';

export const ASPECT_PRESETS: { label: string; value?: number }[] = [
  { label: 'Free' },
  { label: 'Square', value: 1 },
  { label: '16:9', value: 16 / 9 },
  { label: '4:3', value: 4 / 3 },
  { label: '4:5', value: 4 / 5 },
  { label: '9:16', value: 9 / 16 },
];

/** The selection in the crop tool. It only counts once the user has changed it. */
export function useCropSelection() {
  const [image, setImage] = useState<ImageDimensions>();
  const [selection, setSelection] = useState<PercentCrop>();
  const [aspect, setAspect] = useState<number>();
  const [touched, setTouched] = useState(false);

  return {
    selection,
    aspect,

    /** Start over from the current crop, or the whole image. Call when the image loads. */
    start: (e: SyntheticEvent<HTMLImageElement>, crop?: CropArea) => {
      const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
      const { x, y, width, height } = crop ?? { x: 0, y: 0, width: w, height: h };
      setImage({ width: w, height: h });
      setTouched(false);
      setAspect(undefined);
      setSelection({
        unit: '%',
        x: (x / w) * 100,
        y: (y / h) * 100,
        width: (width / w) * 100,
        height: (height / h) * 100,
      });
    },

    select: (next: PercentCrop) => {
      setSelection(next);
      setTouched(true);
    },

    changeAspect: (value?: number) => {
      setAspect(value);
      if (!value || !image) return;
      const { width: w, height: h } = image;
      setSelection(centerCrop(makeAspectCrop({ unit: '%', width: 90 }, value, w, h), w, h));
      setTouched(true);
    },

    /** The new crop in image pixels, or undefined when there is nothing to change */
    result: (): CropArea | undefined => {
      if (!touched || !image || !selection?.width || !selection.height) return undefined;
      const { width: w, height: h } = image;
      const x = Math.round((selection.x / 100) * w);
      const y = Math.round((selection.y / 100) * h);
      return {
        x,
        y,
        width: Math.max(1, Math.min(w - x, Math.round((selection.width / 100) * w))),
        height: Math.max(1, Math.min(h - y, Math.round((selection.height / 100) * h))),
      };
    },
  };
}

export type CropSelection = ReturnType<typeof useCropSelection>;
