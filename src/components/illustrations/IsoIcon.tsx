import { at } from '@/lib/iso';
import { cn } from '@/lib/utils';
import { IsoBox, IsoExtrude, PhotoTile } from './iso-shapes';

/** Flat glyphs on a 24×24 grid; IsoIcon gives them depth */
const GLYPHS = {
  shield: 'M12 1L21 4.5V11C21 17 17 21 12 23C7 21 3 17 3 11V4.5Z',
  bolt: 'M14 1L3 14H11L9.5 23L21 9.5H13Z',
  star: 'M12 1L15.4 8L23 9L17.4 14.3L18.8 22L12 18.2L5.2 22L6.6 14.3L1 9L8.6 8Z',
  drop: 'M12 1C16.5 7 20 11 20 15.2A8 8 0 0 1 4 15.2C4 11 7.5 7 12 1Z',
  ring: 'M12 1A11 11 0 1 0 12 23A11 11 0 1 0 12 1ZM12 7A5 5 0 1 1 12 17A5 5 0 1 1 12 7Z',
};

const TONES = {
  coral: { top: '#ff8465', side: '#d9573a' },
  sun: { top: '#ffc94d', side: '#dd9a1c' },
  palm: { top: '#45b98a', side: '#2a8f68' },
  sea: { top: '#1ea5c4', side: '#0c7793' },
};

export type IsoIconName = keyof typeof GLYPHS | 'photo' | 'photos';

/** Isometric icon: a flat glyph (or photos) floating above a slab of water */
export function IsoIcon({
  name,
  tone = 'sea',
  className,
}: {
  name: IsoIconName;
  tone?: keyof typeof TONES;
  className?: string;
}) {
  return (
    <svg
      viewBox='-56 -46 112 116'
      aria-hidden
      className={cn('group/iso size-20 overflow-visible', className)}
    >
      <IsoBox
        w={60}
        d={60}
        h={8}
        top='var(--scene-shallow)'
        left='var(--scene-side-left)'
        right='var(--scene-side-right)'
      />
      <g className='transition-transform duration-300 ease-out group-hover:-translate-y-2'>
        {name === 'photo' || name === 'photos' ? (
          (name === 'photos' ? [0, 11, 22] : [4]).map((z) => (
            <g key={z} transform={at(9, 9, 12 + z)}>
              <PhotoTile size={42} h={5} />
            </g>
          ))
        ) : (
          // Stands on the slab: 24 glyph units tall, scaled up, centred on the tile
          <g transform={`${at(4, 24, 62)} scale(2.15)`}>
            <IsoExtrude upright d={GLYPHS[name]} h={5} {...TONES[tone]} />
          </g>
        )}
      </g>
    </svg>
  );
}
