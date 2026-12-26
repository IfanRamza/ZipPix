import { at, iso, PLANE } from '@/lib/iso';
import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';
import { IsoBox, IsoExtrude, IsoGround, PhotoTile } from './iso-shapes';

const SIZE = 300;
const BEACH = 'M0 0H205C214 58 156 66 134 116C114 160 78 150 64 196C54 230 26 240 0 236Z';
const LEAF = 'M0 0C16 -20 50 -22 72 6C48 -2 22 4 0 0Z';
const LEAVES = [-150, -112, -68, -28, 14, 170];

/** Places artwork in the world and lets it pop in, then move on its own */
function Prop({
  x,
  y,
  z = 0,
  delay = 0,
  motion,
  children,
}: {
  x: number;
  y: number;
  z?: number;
  delay?: number;
  motion?: string;
  children: ReactNode;
}) {
  return (
    <g transform={at(x, y, z)}>
      <g className='animate-rise' style={{ animationDelay: `${delay}ms` }}>
        <g className={motion} style={{ animationDelay: `${-delay * 3}ms` }}>
          {children}
        </g>
      </g>
    </g>
  );
}

function FormatFlag({ label, height = 46 }: { label: string; height?: number }) {
  return (
    <>
      <path d={`M0 0V${-height}`} stroke='var(--scene-ink)' strokeWidth='2.5' />
      <rect x='-1' y={-height - 4} width='54' height='23' rx='4' fill='var(--scene-ink)' />
      <text
        x='26'
        y={-height + 12}
        textAnchor='middle'
        className='font-display'
        fontSize='14'
        fontWeight='600'
        fill='#ffffff'
      >
        {label}
      </text>
    </>
  );
}

function Palm() {
  return (
    <>
      <path d='M-7 0C-5 -48 4 -88 24 -122L34 -118C20 -86 12 -46 9 0Z' fill='#a8703f' />
      <path d='M2 0C4 -46 12 -86 29 -120L34 -118C20 -86 12 -46 9 0Z' fill='#85542c' />
      <g transform='translate(29 -120)'>
        <g className='animate-sway'>
          {LEAVES.map((angle, i) => (
            <path
              key={angle}
              d={LEAF}
              transform={`rotate(${angle})${Math.abs(angle) > 90 ? ' scale(1 -1)' : ''}`}
              fill={i % 2 ? '#2a8f68' : '#45b98a'}
            />
          ))}
          <circle cx='-5' cy='6' r='6' fill='#6f4422' />
          <circle cx='7' cy='8' r='6' fill='#85542c' />
        </g>
      </g>
    </>
  );
}

function Umbrella() {
  return (
    <g transform='rotate(-10)'>
      <path d='M0 0V-74' stroke='#ffffff' strokeWidth='4' />
      <path d='M-50 -62A50 44 0 0 1 50 -62Z' fill='#ff8465' />
      <path d='M-30 -62Q-26 -98 0 -106Q-8 -90 -10 -62Z' fill='#ffffff' />
      <path d='M30 -62Q26 -98 0 -106Q8 -90 10 -62Z' fill='#ffe9e2' />
      <circle cy='-107' r='3.5' fill='#d9573a' />
    </g>
  );
}

function Sailboat() {
  return (
    <>
      <path d='M4 -10V-74L40 -20Z' fill='#ff8465' />
      <path d='M-2 -10V-66L-28 -20Z' fill='#ffffff' />
      <path d='M1 -6V-78' stroke='#85542c' strokeWidth='3' />
      <path d='M-34 -12H44L30 6H-22Z' fill='#ffffff' />
      <path d='M-28 -4H38L30 6H-22Z' fill='#0c7793' />
    </>
  );
}

function Cloud({ className }: { className?: string }) {
  return (
    <path
      className={cn('animate-drift', className)}
      d='M0 0A15 15 0 0 1 14 -22A22 22 0 0 1 54 -26A17 17 0 0 1 78 0Z'
      fill='var(--scene-cloud)'
    />
  );
}

/**
 * Isometric beach: a big PNG raft sails off and lands as a small WebP one.
 * Decorative, so it is hidden from assistive tech.
 */
export function BeachScene({ className }: { className?: string }) {
  return (
    <svg
      viewBox='-275 -128 550 472'
      aria-hidden
      className={cn('ambient h-auto w-full overflow-visible', className)}
    >
      <clipPath id='beach-slab'>
        <rect width={SIZE} height={SIZE} />
      </clipPath>

      <circle cx='178' cy='-62' r='38' fill='var(--scene-sun)' />
      <g transform='translate(120 -26)'>
        <Cloud />
      </g>
      <g transform='translate(-236 -34) scale(1.15)'>
        <Cloud className='[animation-delay:-6s]' />
      </g>

      {/* Sea floor, then the water on top of it */}
      <g transform={at(0, 0, -46)}>
        <IsoBox
          w={SIZE}
          d={SIZE}
          h={14}
          top='var(--scene-sand)'
          left='var(--scene-sand)'
          right='var(--scene-sand-side)'
        />
      </g>
      <g transform={at(0, 0, -32)}>
        <IsoBox
          w={SIZE}
          d={SIZE}
          h={32}
          top='var(--scene-sea)'
          left='var(--scene-side-left)'
          right='var(--scene-side-right)'
        />
      </g>

      <g transform={PLANE.ground}>
        <g clipPath='url(#beach-slab)'>
          <path d={BEACH} fill='none' stroke='var(--scene-shallow)' strokeWidth='64' />
          {/* Foam that washes in and out: a wide band fades, the edge stays */}
          <path
            d={BEACH}
            fill='none'
            stroke='#ffffff'
            strokeWidth='30'
            opacity='0'
            className='animate-lap'
          />
          <path d={BEACH} fill='none' stroke='#ffffff' strokeWidth='10' />
          <g
            fill='none'
            stroke='#ffffff'
            strokeOpacity='.45'
            strokeWidth='4'
            strokeLinecap='round'
            className='animate-ripple'
          >
            <path d='M226 40q9 -8 18 0t18 0' />
            <path d='M150 262q9 -8 18 0t18 0' />
            <path d='M236 206q9 -8 18 0t18 0' />
            <path d='M30 272q9 -8 18 0t18 0' />
          </g>
          {/* The course from the big raft to the small one */}
          <path
            d='M206 176C200 214 176 226 150 230'
            fill='none'
            stroke='#ffffff'
            strokeWidth='5'
            strokeLinecap='round'
            strokeDasharray='2 13'
            className='animate-course'
          />
        </g>
      </g>

      <IsoExtrude d={BEACH} h={6} top='var(--scene-sand)' side='var(--scene-sand-side)' />
      <IsoGround z={6}>
        <ellipse cx='62' cy='48' rx='26' ry='20' fill='var(--scene-sand-side)' />
        <ellipse cx='150' cy='34' rx='32' ry='26' fill='var(--scene-sand-side)' />
        <g transform='translate(24 122)'>
          <rect width='34' height='64' fill='#ffffff' />
          <path d='M0 10H34V20H0ZM0 30H34V40H0ZM0 50H34V60H0Z' fill='#1ea5c4' />
        </g>
      </IsoGround>

      <Prop x={52} y={48} z={6} delay={150}>
        <Palm />
      </Prop>
      <Prop x={148} y={34} z={6} delay={250}>
        <Umbrella />
      </Prop>
      <Prop x={84} y={96} z={6} delay={350}>
        <circle cy='-11' r='12' fill='#ffc94d' />
        <path d='M-12 -11A12 12 0 0 1 0 -23Q-5 -11 0 1A12 12 0 0 1 -12 -11Z' fill='#ff8465' />
      </Prop>

      <Prop x={176} y={88} delay={450} motion='animate-bob'>
        <PhotoTile size={88} h={10} />
        <g transform={at(14, 78, 10)}>
          <FormatFlag label='PNG' height={58} />
        </g>
      </Prop>
      <Prop x={98} y={212} delay={650} motion='animate-bob'>
        <PhotoTile size={42} h={6} />
        <g transform={at(6, 36, 6)}>
          <FormatFlag label='WebP' height={48} />
        </g>
      </Prop>
      <Prop x={236} y={274} delay={800} motion='animate-bob'>
        <g transform='scale(.8)'>
          <Sailboat />
        </g>
      </Prop>

      {/* A lighter rim along the front edges of the water */}
      <polyline
        points={[iso(0, SIZE), iso(SIZE, SIZE), iso(SIZE, 0)].join(' ')}
        fill='none'
        stroke='#ffffff'
        strokeOpacity='.5'
        strokeWidth='2'
      />
    </svg>
  );
}
