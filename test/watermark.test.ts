import { autoWatermark, DEFAULT_WATERMARK, drawWatermark } from '@/lib/watermark';
import type { Watermark } from '@/types';
import { describe, expect, test } from 'bun:test';

const out = { width: 2000, height: 1000 };

/** Runs drawWatermark on a fake context where every character is half the font size wide */
function draw(watermark?: Partial<Watermark>) {
  const texts: { text: string; x: number; y: number }[] = [];
  let center = [0, 0];
  const ctx = {
    font: '',
    strokeStyle: '',
    strokeText() {},
    save() {},
    restore() {},
    rotate() {},
    translate: (x: number, y: number) => (center = [x, y]),
    px: () => Number(/([\d.]+)px/.exec(ctx.font)![1]),
    measureText: (t: string) => ({ width: (t.length * ctx.px()) / 2 }),
    fillText: (text: string, x: number, y: number) => texts.push({ text, x, y }),
  };
  const drawn = drawWatermark(
    ctx as unknown as OffscreenCanvasRenderingContext2D,
    out,
    watermark && { ...DEFAULT_WATERMARK, ...watermark },
  );
  return { drawn, texts, center, px: ctx.font ? ctx.px() : 0, outline: ctx.strokeStyle };
}

describe('drawWatermark', () => {
  test('draws nothing when off or blank', () => {
    expect(draw().drawn).toBeNull();
    expect(draw({ text: ' \n ' })).toMatchObject({ drawn: null, texts: [] });
  });

  test('sizes text from the shorter side and keeps it inside the margin', () => {
    // 'me' at 100px: a 100×125 box, 40px margin
    expect(draw({ text: 'me', size: 10 })).toMatchObject({ px: 100, center: [1000, 500] });
    expect(draw({ text: 'me', size: 10, position: 'bottom-right' }).center).toEqual([1910, 897.5]);
    expect(draw({ text: 'me', size: 10, position: 'top-left' }).center).toEqual([90, 102.5]);
    expect(draw({ text: 'me', size: 10, position: 'center-left' }).center).toEqual([90, 500]);
    expect(draw({ text: 'me', size: 10, position: 'top-center' }).center).toEqual([1000, 102.5]);
  });

  test('shrinks text that would run off the image, taking rotation into account', () => {
    const text = 'x'.repeat(40);
    const flat = draw({ text, size: 10 }).px;
    const upright = draw({ text, size: 10, rotation: 90 }).px;
    expect(flat * 20).toBeCloseTo(out.width - 80);
    expect(upright * 20).toBeCloseTo(out.height - 80);
  });

  test('follows a dragged position but stays inside the margin', () => {
    const at = (x: number, y: number) => draw({ text: 'me', size: 10, position: { x, y } });
    expect(at(0.25, 0.5)).toMatchObject({ center: [500, 500], drawn: { x: 0.25, y: 0.5 } });
    expect(at(1, 0).center).toEqual([1910, 102.5]);
  });

  test('repeats across the whole image, whatever the angle', () => {
    for (const rotation of [0, -30, 90]) {
      const { texts, center } = draw({ text: 'me', size: 10, rotation, repeat: true });
      expect(center).toEqual([1000, 500]);
      const rad = (rotation * Math.PI) / 180;
      const placed = texts.map(({ x, y }) => ({
        x: 1000 + x * Math.cos(rad) - y * Math.sin(rad),
        y: 500 + x * Math.sin(rad) + y * Math.cos(rad),
      }));
      // Every 500px square of the image holds at least one copy
      for (const left of [0, 500, 1000, 1500]) {
        for (const top of [0, 500]) {
          expect(
            placed.some((p) => p.x >= left && p.x < left + 500 && p.y >= top && p.y < top + 500),
          ).toBe(true);
        }
      }
      expect(texts.length).toBeLessThan(100);
    }
  });

  test('centres several lines around the anchor', () => {
    expect(draw({ text: 'a\nb', size: 10 }).texts).toEqual([
      { text: 'a', x: 0, y: -62.5 },
      { text: 'b', x: 0, y: 62.5 },
    ]);
  });

  test('outlines the text in a contrasting colour', () => {
    expect(draw({ text: 'a', color: '#000000' }).outline).toBe('#ffffff');
    expect(draw({ text: 'a', color: '#ffee88' }).outline).toBe('#000000');
  });
});

test('autoWatermark fills in the purpose and date but keeps the chosen style', () => {
  const now = new Date(2026, 0, 5);
  const current = { ...DEFAULT_WATERMARK, color: '#ff0000' };
  expect(autoWatermark(current, now, 'id-ID')).toMatchObject({
    text: 'Verifikasi, 05-01-2026',
    color: '#ff0000',
    rotation: -15,
    opacity: 30,
  });
  expect(autoWatermark(current, now, 'en-US').text).toBe('Verification, 05-01-2026');
});
