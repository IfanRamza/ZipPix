import { removeImageBackground } from '@/lib/backgroundRemover';
import { useImageStore } from '@/store/imageStore';
import type { CompressionSettings, EditState, ImageFileState } from '@/types';
import {
  createCompressionWorker,
  WORKER_FAILED,
  type CompressionRequest,
  type CompressionResponse,
} from '@/workers';
import { useCallback, useEffect, useRef } from 'react';

/**
 * Drives the single-image compression worker.
 *
 * - Only the latest request's result is applied; stale results are dropped.
 * - While the worker is busy, newer requests replace each other so we never
 *   queue up work for slider positions the user has already moved past.
 * - Background removal runs on the main thread (ONNX/WASM requirement) and is
 *   cached per image, so tweaking quality doesn't re-run the model.
 */
export function useCompressionWorker() {
  const workerRef = useRef<Worker | null>(null);
  const busyRef = useRef(false);
  const latestIdRef = useRef(0);
  const pendingRef = useRef<CompressionRequest | null>(null);

  // Reached through a ref because a finished request dispatches the next one
  const dispatchRef = useRef<(request: CompressionRequest) => void>(() => undefined);

  const createWorker = useCallback(() => {
    const worker = createCompressionWorker();
    const { setCompressedImage, setError } = useImageStore.getState();

    /** Start the request that was waiting, if any */
    const next = () => {
      busyRef.current = false;
      const pending = pendingRef.current;
      pendingRef.current = null;
      if (pending) dispatchRef.current(pending);
      return !!pending;
    };

    worker.onmessage = (event: MessageEvent<CompressionResponse>) => {
      const response = event.data;
      next();

      if (Number(response.id) !== latestIdRef.current) return; // stale
      if (response.type === 'SUCCESS') {
        setCompressedImage(
          response.blob,
          response.dimensions,
          response.target,
          response.reusedSource,
        );
      } else {
        setError(response.error);
      }
    };

    // A worker that failed never answers again, so the next request gets a new one
    worker.onerror = () => {
      worker.terminate();
      workerRef.current = null;
      if (!next()) setError(WORKER_FAILED);
    };
    return worker;
  }, []);

  const dispatch = useCallback(
    (request: CompressionRequest) => {
      if (busyRef.current) {
        pendingRef.current = request;
        return;
      }
      busyRef.current = true;
      workerRef.current ??= createWorker();
      workerRef.current.postMessage(request);
    },
    [createWorker],
  );

  useEffect(() => {
    dispatchRef.current = dispatch;
    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
      busyRef.current = false;
      pendingRef.current = null;
    };
  }, [dispatch]);

  const compress = useCallback(
    async (image: ImageFileState, settings: CompressionSettings, editState: EditState) => {
      const { setError, setProcessing, setRemovingBackground } = useImageStore.getState();
      const id = ++latestIdRef.current;
      setProcessing(true);
      setRemovingBackground(editState.removeBackground);

      try {
        let source: Blob = image.file;
        let cacheKey = image.id;

        if (editState.removeBackground) {
          source = await removeImageBackground(image.file);
          cacheKey = `${image.id}:no-bg`;
          if (id !== latestIdRef.current) return;
          setRemovingBackground(false);
        }

        dispatch({
          type: 'COMPRESS',
          id: String(id),
          source,
          cacheKey,
          settings,
          // Background removal has already been applied above
          editState: { ...editState, removeBackground: false },
        });
      } catch (error) {
        if (id !== latestIdRef.current) return;
        setError(error instanceof Error ? error.message : 'Failed to process image');
      }
    },
    [dispatch],
  );

  return { compress };
}
