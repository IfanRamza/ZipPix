import { drawWatermark } from '@/lib/watermark';
import { cn } from '@/lib/utils';
import type { ImageDimensions, Watermark } from '@/types';
import { useEffect, useRef, type PointerEvent } from 'react';

/** Plenty for any screen; the full-size mark is drawn on export */
const MAX_SIDE = 1600;

/**
 * Live watermark layer. It lays itself out exactly like an <img> of `size`
 * with max-w-full and max-h-full, so stack it on that image in one grid cell.
 */
export function WatermarkPreview({
  size,
  watermark,
  onMove,
}: {
  size: ImageDimensions;
  watermark?: Watermark;
  /** Makes the text draggable. Reports its new centre as a fraction of the image. */
  onMove?: (position: { x: number; y: number }) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  /** Where the text was last drawn, which is where a drag starts from */
  const centerRef = useRef<{ x: number; y: number } | null>(null);
  const dragRef = useRef<{ x: number; y: number; center: { x: number; y: number } } | null>(null);
  const draggable = !!onMove && !!watermark?.text.trim() && !watermark.repeat;
  const factor = Math.min(1, MAX_SIDE / Math.max(size.width, size.height));
  const width = Math.max(1, Math.round(size.width * factor));
  const height = Math.max(1, Math.round(size.height * factor));

  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    centerRef.current = drawWatermark(ctx, { width, height }, watermark);
  }, [width, height, watermark]);

  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!centerRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { x: e.clientX, y: e.clientY, center: centerRef.current };
  };

  const onPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    // object-contain: the image may be smaller than the element
    const box = e.currentTarget.getBoundingClientRect();
    const scale = Math.min(box.width / size.width, box.height / size.height);
    const clamp = (v: number) => Math.min(1, Math.max(0, v));
    onMove?.({
      x: clamp(drag.center.x + (e.clientX - drag.x) / (size.width * scale)),
      y: clamp(drag.center.y + (e.clientY - drag.y) / (size.height * scale)),
    });
  };

  const endDrag = () => {
    dragRef.current = null;
  };

  return (
    <canvas
      ref={ref}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      width={width}
      height={height}
      aria-hidden
      style={{ width: size.width, aspectRatio: `${size.width} / ${size.height}` }}
      className={cn(
        'max-h-full max-w-full object-contain [grid-area:1/1]',
        draggable ? 'cursor-grab touch-none active:cursor-grabbing' : 'pointer-events-none',
      )}
    />
  );
}
