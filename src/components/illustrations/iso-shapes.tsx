import { at, iso, PLANE } from '@/lib/iso';
import type { ReactNode } from 'react';

/** Three-faced box with its back corner at the local origin */
export function IsoBox({
  w,
  d,
  h,
  top,
  left,
  right,
}: {
  w: number;
  d: number;
  h: number;
  top: string;
  left: string;
  right: string;
}) {
  return (
    <>
      <polygon fill={left} points={[iso(0, d, h), iso(w, d, h), iso(w, d), iso(0, d)].join(' ')} />
      <polygon fill={right} points={[iso(w, 0, h), iso(w, d, h), iso(w, d), iso(w, 0)].join(' ')} />
      <polygon
        fill={top}
        points={[iso(0, 0, h), iso(w, 0, h), iso(w, d, h), iso(0, d, h)].join(' ')}
      />
    </>
  );
}

/** Lays flat 2D artwork on the ground, optionally raised by z */
export function IsoGround({ z = 0, children }: { z?: number; children: ReactNode }) {
  return (
    <g transform={at(0, 0, z)}>
      <g transform={PLANE.ground}>{children}</g>
    </g>
  );
}

/**
 * Gives any flat glyph a thickness: the same path stacked, with a lighter face.
 * It lies on the ground, or stands up facing front-left when `upright`.
 */
export function IsoExtrude({
  d,
  h,
  top,
  side,
  upright = false,
}: {
  d: string;
  h: number;
  top: string;
  side: string;
  upright?: boolean;
}) {
  return Array.from({ length: h * 2 + 1 }, (_, i) => (
    // Half steps keep the stacked edges from looking jagged when scaled up
    <g key={i} transform={upright ? at(0, i / 2) : at(0, 0, i / 2)}>
      <path
        d={d}
        transform={upright ? PLANE.left : PLANE.ground}
        fill={i === h * 2 ? top : side}
        fillRule='evenodd'
      />
    </g>
  ));
}

/** A printed photo lying flat: the thing ZipPix makes smaller */
export function PhotoTile({ size = 80, h = 7 }: { size?: number; h?: number }) {
  return (
    <>
      <IsoBox w={size} d={size} h={h} top='#ffffff' left='#c3dfe6' right='#a5cbd6' />
      <IsoGround z={h}>
        <g transform={`scale(${size / 80})`}>
          <rect x='7' y='7' width='66' height='66' fill='#8fdcea' />
          <circle cx='56' cy='24' r='8' fill='var(--scene-sun)' />
          <path d='M7 58L28 32L45 54L54 44L73 64V73H7Z' fill='#1596b3' />
          <path d='M7 66Q18 60 29 66T51 66T73 66V73H7Z' fill='#f3d9a4' />
        </g>
      </IsoGround>
    </>
  );
}
