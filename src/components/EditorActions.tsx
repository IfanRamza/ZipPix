import { Button } from '@/components/ui/button';
import { Eye, Redo2, Undo2 } from 'lucide-react';

interface EditorActionsProps {
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  comparing: boolean;
  onCompare: (comparing: boolean) => void;
}

/** Undo, redo and "hold to see the original", shown under the image */
export function EditorActions({
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  comparing,
  onCompare,
}: EditorActionsProps) {
  const stop = () => onCompare(false);

  return (
    <div className='flex shrink-0 items-center justify-center gap-2'>
      <Button
        variant='secondary'
        size='icon'
        aria-label='Undo'
        disabled={!canUndo}
        onClick={onUndo}
      >
        <Undo2 />
      </Button>
      <Button
        variant='secondary'
        size='icon'
        aria-label='Redo'
        disabled={!canRedo}
        onClick={onRedo}
      >
        <Redo2 />
      </Button>
      <Button
        variant='secondary'
        aria-pressed={comparing}
        className='touch-none select-none'
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          onCompare(true);
        }}
        onPointerUp={stop}
        onPointerCancel={stop}
        onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && onCompare(true)}
        onKeyUp={stop}
        onBlur={stop}
        onContextMenu={(e) => e.preventDefault()}
      >
        <Eye />
        Hold for original
      </Button>
    </div>
  );
}
