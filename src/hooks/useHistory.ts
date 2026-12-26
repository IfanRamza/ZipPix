import { useCallback, useEffect, useRef, useState } from 'react';

/** Changes of the same kind closer together than this become one undo step */
const MERGE_MS = 600;

/** State with undo and redo. `kind` groups a burst of changes, such as one slider drag. */
export function useHistory<T>(initial: T) {
  const [history, setHistory] = useState({ past: [] as T[], present: initial, future: [] as T[] });
  const last = useRef({ kind: '', time: 0 });

  // Every click or drag is its own step, however quickly it follows the last one
  useEffect(() => {
    const onPointerDown = () => {
      last.current.kind = '';
    };
    window.addEventListener('pointerdown', onPointerDown, true);
    return () => window.removeEventListener('pointerdown', onPointerDown, true);
  }, []);

  const update = useCallback((change: (current: T) => T, kind: string) => {
    const time = Date.now();
    const merge = kind === last.current.kind && time - last.current.time < MERGE_MS;
    last.current = { kind, time };
    setHistory(({ past, present }) => ({
      past: merge ? past : [...past, present],
      present: change(present),
      future: [],
    }));
  }, []);

  const undo = useCallback(() => {
    last.current.kind = '';
    setHistory((h) =>
      h.past.length
        ? { past: h.past.slice(0, -1), present: h.past.at(-1)!, future: [h.present, ...h.future] }
        : h,
    );
  }, []);

  const redo = useCallback(() => {
    last.current.kind = '';
    setHistory((h) =>
      h.future.length
        ? { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) }
        : h,
    );
  }, []);

  return {
    value: history.present,
    update,
    undo,
    redo,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
  };
}
