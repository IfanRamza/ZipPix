import { Slider } from '@/components/ui/slider';

/** Slider with its current value, for use inside a Group */
export function SliderRow({
  label,
  showLabel = false,
  value,
  onChange,
  min,
  max,
  unit = '',
}: {
  label: string;
  /** Off when the surrounding Group title already names the slider */
  showLabel?: boolean;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  unit?: string;
}) {
  return (
    <div className='flex items-center gap-4 px-4 py-3'>
      {showLabel && (
        <span aria-hidden className='w-16 shrink-0 text-[15px]'>
          {label}
        </span>
      )}
      <Slider
        aria-label={label}
        value={[value]}
        onValueChange={([v]) => onChange(v)}
        min={min}
        max={max}
        step={1}
      />
      <span className='tabular min-w-10 text-right text-[15px] font-medium'>
        {value}
        {unit}
      </span>
    </div>
  );
}
