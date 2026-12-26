import type { ImageDimensions, Watermark, WatermarkAnchor } from '@/types';

type Ctx2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export const WATERMARK_FONTS: Record<Watermark['font'], string> = {
  sans: "Arial, 'Helvetica Neue', sans-serif",
  serif: "'Times New Roman', Times, serif",
  mono: "'Courier New', Courier, monospace",
};

export const DEFAULT_WATERMARK: Watermark = {
  text: '',
  font: 'sans',
  position: 'center',
  repeat: false,
  size: 8,
  color: '#000000',
  rotation: 0,
  opacity: 50,
};

/** Ready-made mark for sharing an ID: what the copy is for and when it was made */
export function autoWatermark(current: Watermark, now: Date, language: string): Watermark {
  const pad = (n: number) => String(n).padStart(2, '0');
  const date = `${pad(now.getDate())}-${pad(now.getMonth() + 1)}-${now.getFullYear()}`;
  const purpose = language.startsWith('id') ? 'Verifikasi' : 'Verification';
  return {
    ...current,
    text: `${purpose}, ${date}`,
    position: 'center',
    rotation: -15,
    opacity: 30,
  };
}

/** Dark text gets a light outline and the other way round, so it reads on any photo */
function outlineFor(color: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b > 140 ? '#000000' : '#ffffff';
}

const LINE_HEIGHT = 1.25;
const CENTER = { x: 0.5, y: 0.5 };

function anchorPoint(anchor: WatermarkAnchor) {
  const at = (low: string, high: string) =>
    anchor.includes(low) ? 0 : anchor.includes(high) ? 1 : 0.5;
  return { x: at('left', 'right'), y: at('top', 'bottom') };
}

/** Nearest centre that keeps a box of `size` inside the margins */
function clampCenter(center: number, size: number, total: number, margin: number): number {
  const reach = margin + size / 2;
  // Rounding can leave a box that exactly fits without any room
  if (reach >= total / 2) return total / 2;
  return Math.min(total - reach, Math.max(reach, center));
}

/** Brick pattern in rotated coordinates around the image centre, skipping copies off the image */
function tileOffsets(
  out: ImageDimensions,
  angle: number,
  stepX: number,
  stepY: number,
  { boxW, boxH }: { boxW: number; boxH: number },
) {
  const radius = Math.hypot(out.width, out.height) / 2;
  const rows = Math.ceil(radius / stepY) + 1;
  const cols = Math.ceil(radius / stepX) + 1;
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  const offsets: { x: number; y: number }[] = [];
  for (let row = -rows; row <= rows; row++) {
    for (let col = -cols; col <= cols; col++) {
      const x = (col + (row % 2 ? 0.5 : 0)) * stepX;
      const y = row * stepY;
      const visible =
        Math.abs(x * cos - y * sin) < (out.width + boxW) / 2 &&
        Math.abs(x * sin + y * cos) < (out.height + boxH) / 2;
      if (visible) offsets.push({ x, y });
    }
  }
  return offsets;
}

/**
 * Stamp the watermark onto a finished canvas. Everything is relative to `out`,
 * so the editor preview and the export match. Returns where the text's centre
 * ended up as a fraction of the image, or null when there was nothing to draw.
 */
export function drawWatermark(
  ctx: Ctx2D,
  out: ImageDimensions,
  watermark?: Watermark,
): { x: number; y: number } | null {
  const text = watermark?.text.trim();
  if (!watermark || !text) return null;

  const lines = text.split('\n');
  const shorter = Math.min(out.width, out.height);
  const margin = shorter * 0.04;
  const angle = (watermark.rotation * Math.PI) / 180;
  const font = (px: number) => `600 ${px}px ${WATERMARK_FONTS[watermark.font]}`;

  ctx.save();
  let px = (shorter * watermark.size) / 100;
  ctx.font = font(px);
  const width = Math.max(...lines.map((line) => ctx.measureText(line).width));
  const height = lines.length * px * LINE_HEIGHT;

  // Bounding box of the rotated text; shrink it if it would run off the image
  const sin = Math.abs(Math.sin(angle));
  const cos = Math.abs(Math.cos(angle));
  let boxW = width * cos + height * sin;
  let boxH = width * sin + height * cos;
  const fit = Math.min(1, (out.width - margin * 2) / boxW, (out.height - margin * 2) / boxH);
  px *= fit;
  boxW *= fit;
  boxH *= fit;

  const { repeat, position } = watermark;
  const target = repeat ? CENTER : typeof position === 'string' ? anchorPoint(position) : position;
  const x = clampCenter(target.x * out.width, boxW, out.width, margin);
  const y = clampCenter(target.y * out.height, boxH, out.height, margin);
  ctx.translate(x, y);
  ctx.rotate(angle);

  ctx.font = font(px);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.globalAlpha = watermark.opacity / 100;
  ctx.fillStyle = watermark.color;
  ctx.strokeStyle = outlineFor(watermark.color);
  ctx.lineWidth = px * 0.08;
  ctx.lineJoin = 'round';
  const copies = repeat
    ? tileOffsets(out, angle, width * fit + px * 2, height * fit + px * 1.5, { boxW, boxH })
    : [{ x: 0, y: 0 }];
  for (const copy of copies) {
    lines.forEach((line, i) => {
      const lineY = copy.y + (i - (lines.length - 1) / 2) * px * LINE_HEIGHT;
      ctx.strokeText(line, copy.x, lineY);
      ctx.fillText(line, copy.x, lineY);
    });
  }
  ctx.restore();
  return { x: x / out.width, y: y / out.height };
}
