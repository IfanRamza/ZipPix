import { CropCanvas, CropPanel } from '@/components/CropTool';
import { EditorActions } from '@/components/EditorActions';
import { FilterPresets } from '@/components/FilterPresets';
import { Waves } from '@/components/illustrations/Waves';
import { Button } from '@/components/ui/button';
import { Group, GroupRow } from '@/components/ui/group';
import { SegmentedControl } from '@/components/ui/segmented';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { WatermarkControls } from '@/components/WatermarkControls';
import { WatermarkPreview } from '@/components/WatermarkPreview';
import { useCropSelection } from '@/hooks/useCropSelection';
import { useHistory } from '@/hooks/useHistory';
import { preloadBackgroundRemovalModel } from '@/lib/backgroundRemover';
import { buildCssFilter, hasGeometryEdits } from '@/lib/editPipeline';
import { renderPreview } from '@/lib/image';
import { cn } from '@/lib/utils';
import { useImageStore } from '@/store/imageStore';
import { DEFAULT_EDIT_STATE, type EditState, type ImageDimensions } from '@/types';
import {
  RotateCcw,
  RotateCw,
  TrianglesCenterlineDashedHorizontal,
  TrianglesCenterlineDashedVertical,
} from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

interface ImageEditorProps {
  file: File;
  imageUrl: string;
  onClose: () => void;
}

type Tool = 'adjust' | 'crop' | 'watermark';

const ADJUSTMENTS = [
  { key: 'brightness', label: 'Brightness' },
  { key: 'contrast', label: 'Contrast' },
  { key: 'saturation', label: 'Saturation' },
] as const;

/** Geometry-only preview (crop/rotate/flip), downscaled; colour is applied via CSS */
function useGeometryPreview(file: File, imageUrl: string, edit: EditState) {
  const geometry = useMemo(
    () => ({
      ...DEFAULT_EDIT_STATE,
      crop: edit.crop,
      rotation: edit.rotation,
      flipHorizontal: edit.flipHorizontal,
      flipVertical: edit.flipVertical,
    }),
    [edit.crop, edit.rotation, edit.flipHorizontal, edit.flipVertical],
  );
  const needsRender = hasGeometryEdits(geometry);
  const [url, setUrl] = useState<string | null>(null);
  const urlRef = useRef<string | null>(null);

  useEffect(() => {
    if (!needsRender) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      renderPreview(file, geometry, 1600)
        .then((result) => {
          if (cancelled) return URL.revokeObjectURL(result.url);
          if (urlRef.current) URL.revokeObjectURL(urlRef.current);
          urlRef.current = result.url;
          setUrl(result.url);
        })
        .catch((error) => console.error('Preview failed', error));
    }, 60);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [file, geometry, needsRender]);

  useEffect(
    () => () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    },
    [],
  );

  return needsRender ? (url ?? imageUrl) : imageUrl;
}

export default function ImageEditor({ file, imageUrl, onClose }: ImageEditorProps) {
  const storedEdit = useImageStore((s) => s.editState);
  const updateEditState = useImageStore((s) => s.updateEditState);

  const { value: edit, update, undo, redo, canUndo, canRedo } = useHistory<EditState>(storedEdit);
  const [comparing, setComparing] = useState(false);
  const [tool, setTool] = useState<Tool>('adjust');
  const cropTool = useCropSelection();
  const [previewSize, setPreviewSize] = useState<ImageDimensions>();

  const previewUrl = useGeometryPreview(file, imageUrl, edit);
  const cssFilter = buildCssFilter(edit);

  // A native modal keeps focus inside, makes the page behind inert, and gives focus back
  const dialogRef = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);

  // The crop selection isn't part of the history until it is applied
  const historyEnabled = tool !== 'crop';
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (!historyEnabled || !(e.ctrlKey || e.metaKey) || (key !== 'z' && key !== 'y')) return;
      // Text fields have their own undo
      if (e.target instanceof Element && e.target.closest('input, textarea')) return;
      e.preventDefault();
      if (key === 'y' || e.shiftKey) redo();
      else undo();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo, historyEnabled]);

  const patch = (p: Partial<EditState>) =>
    update((prev) => ({ ...prev, ...p }), Object.keys(p).join());

  const rotate = (dir: 1 | -1) =>
    patch({
      rotation: ((((edit.rotation + dir * 90) % 360) + 360) % 360) as EditState['rotation'],
    });

  const commitCrop = () => {
    const crop = cropTool.result();
    if (crop) patch({ crop });
    setTool('adjust');
  };

  /** Leave without saving, but never throw away edits by accident */
  const cancel = () => {
    const unsaved = canUndo || (tool === 'crop' && cropTool.result());
    if (!unsaved || window.confirm('Discard your edits?')) onClose();
  };

  const changeTool = (next: Tool) => {
    if (tool === 'crop') commitCrop();
    setTool(next);
  };

  const done = () => {
    const finalCrop = (tool === 'crop' && cropTool.result()) || edit.crop;
    // Styling without any text is not an edit
    const watermark = edit.watermark?.text.trim() ? edit.watermark : undefined;
    updateEditState({ ...edit, crop: finalCrop, watermark });
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label='Edit image'
      onCancel={(e) => {
        // Escape: let React unmount the editor instead of only hiding it
        e.preventDefault();
        cancel();
      }}
      // The browser may close a dialog on a repeated Escape without asking us
      onClose={() => {
        const dialog = dialogRef.current;
        if (dialog && !dialog.open) dialog.showModal();
      }}
      className='motion-safe:animate-in motion-safe:fade-in editor-theme text-foreground bg-background fixed inset-0 m-0 flex size-full max-h-none max-w-none flex-col duration-200'
    >
      {/* Top bar */}
      <div className='flex shrink-0 flex-wrap items-center justify-between gap-y-2 px-3 py-2 sm:px-5'>
        <Button variant='ghost' onClick={cancel}>
          Cancel
        </Button>
        <SegmentedControl<Tool>
          label='Editing tool'
          value={tool}
          onChange={changeTool}
          options={[
            { value: 'adjust', label: 'Adjust' },
            { value: 'crop', label: 'Crop' },
            { value: 'watermark', label: 'Watermark' },
          ]}
          className='order-last w-full sm:order-none sm:w-72'
        />
        <Button onClick={done} className='font-semibold'>
          Done
        </Button>
      </div>

      <div className='flex min-h-0 flex-1 flex-col md:flex-row'>
        {/* Canvas */}
        <div className='flex min-h-0 flex-1 flex-col items-center justify-center gap-4 overflow-hidden bg-(--photo-surround) p-4 md:p-8'>
          {tool === 'crop' ? (
            <CropCanvas tool={cropTool} imageUrl={imageUrl} crop={edit.crop} />
          ) : (
            <>
              <div className='grid min-h-0 w-full flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] place-items-center'>
                <img
                  src={previewUrl}
                  alt='Edited preview'
                  style={{ filter: cssFilter === 'none' ? undefined : cssFilter }}
                  className={cn(
                    'max-h-full max-w-full object-contain [grid-area:1/1]',
                    comparing && 'invisible',
                  )}
                  onLoad={({ currentTarget: { naturalWidth: width, naturalHeight: height } }) =>
                    setPreviewSize({ width, height })
                  }
                />
                {comparing ? (
                  <img
                    src={imageUrl}
                    alt='Original'
                    className='max-h-full max-w-full object-contain [grid-area:1/1]'
                  />
                ) : (
                  previewSize && (
                    <WatermarkPreview
                      size={previewSize}
                      watermark={edit.watermark}
                      onMove={
                        tool === 'watermark'
                          ? (position) =>
                              edit.watermark &&
                              patch({ watermark: { ...edit.watermark, position } })
                          : undefined
                      }
                    />
                  )
                )}
              </div>
              <EditorActions
                canUndo={canUndo}
                canRedo={canRedo}
                onUndo={undo}
                onRedo={redo}
                comparing={comparing}
                onCompare={setComparing}
              />
            </>
          )}
        </div>

        {/* Inspector */}
        <aside className='relative isolate flex max-h-[42dvh] shrink-0 flex-col md:max-h-none md:w-80'>
          {/* Behind the scrolling controls. Still, because the pause button is out of reach here */}
          <Waves className='absolute inset-x-0 bottom-0 -z-10 [&_svg]:animate-none' />
          <div className='min-h-0 flex-1 overflow-y-auto p-4 md:p-5'>
            {tool === 'crop' ? (
              <CropPanel
                tool={cropTool}
                onApply={commitCrop}
                onCancel={() => setTool('adjust')}
                onRemove={
                  edit.crop &&
                  (() => {
                    patch({ crop: undefined });
                    setTool('adjust');
                  })
                }
              />
            ) : tool === 'watermark' ? (
              <WatermarkControls
                value={edit.watermark}
                onChange={(watermark) => patch({ watermark })}
              />
            ) : (
              <div className='space-y-5'>
                <Group title='Transform'>
                  <div className='grid grid-cols-4 gap-2 p-3'>
                    <ToolButton label='Rotate left' onClick={() => rotate(-1)}>
                      <RotateCcw />
                    </ToolButton>
                    <ToolButton label='Rotate right' onClick={() => rotate(1)}>
                      <RotateCw />
                    </ToolButton>
                    <ToolButton
                      label='Flip horizontal'
                      active={edit.flipHorizontal}
                      onClick={() => patch({ flipHorizontal: !edit.flipHorizontal })}
                    >
                      <TrianglesCenterlineDashedVertical />
                    </ToolButton>
                    <ToolButton
                      label='Flip vertical'
                      active={edit.flipVertical}
                      onClick={() => patch({ flipVertical: !edit.flipVertical })}
                    >
                      <TrianglesCenterlineDashedHorizontal />
                    </ToolButton>
                  </div>
                </Group>

                <FilterPresets file={file} edit={edit} onChange={patch} />

                <Group title='Light & Color'>
                  {ADJUSTMENTS.map(({ key, label }) => (
                    <div key={key} className='space-y-1 px-4 py-3'>
                      <div className='flex justify-between text-[13px]'>
                        <span>{label}</span>
                        <button
                          type='button'
                          onClick={() => patch({ [key]: 0 })}
                          className={cn(
                            'tabular text-muted-foreground',
                            edit[key] !== 0 && 'text-link',
                          )}
                          aria-label={`Reset ${label.toLowerCase()}`}
                        >
                          {edit[key] > 0 ? '+' : ''}
                          {edit[key]}
                        </button>
                      </div>
                      <Slider
                        aria-label={label}
                        value={[edit[key]]}
                        onValueChange={([v]) => patch({ [key]: v })}
                        min={-100}
                        max={100}
                        step={1}
                      />
                    </div>
                  ))}
                </Group>

                <Group
                  title='Background'
                  footer='Runs an AI model on your device. The first use downloads it (~40 MB).'
                >
                  <GroupRow label='Remove background' htmlFor='remove-bg'>
                    <Switch
                      id='remove-bg'
                      checked={edit.removeBackground}
                      onCheckedChange={(checked) => {
                        // Start the download while the user finishes editing
                        if (checked) preloadBackgroundRemovalModel();
                        patch({ removeBackground: checked });
                      }}
                    />
                  </GroupRow>
                </Group>

                <button
                  type='button'
                  onClick={() => update(() => DEFAULT_EDIT_STATE, 'revert')}
                  className='text-destructive w-full text-center text-[15px] hover:underline'
                >
                  Revert to original
                </button>
              </div>
            )}
          </div>
        </aside>
      </div>
    </dialog>
  );
}

function ToolButton({
  label,
  active,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type='button'
      aria-label={label}
      title={label}
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'focus-visible:ring-ring flex h-11 items-center justify-center rounded-xl transition-colors outline-none focus-visible:ring-2 [&_svg]:size-5',
        active ? 'bg-primary text-primary-foreground' : 'bg-secondary hover:bg-foreground/15',
      )}
    >
      {children}
    </button>
  );
}
