export type SupportedFormat = 'jpeg' | 'png' | 'webp' | 'avif';

export interface CompressionSettings {
  format: SupportedFormat;
  quality: number; // 1-100, ignored for PNG (lossless)
  /** Relative resize in percent of the edited image. Used when width/height are not set. */
  scale: number;
  /** Explicit output size (single-image "Custom" mode). Takes precedence over scale. */
  width?: number;
  height?: number;
  maintainAspectRatio: boolean;
  /** Max output size in bytes. Lossy formats only: the encoder picks the highest quality that fits. */
  targetSize?: number;
  /** PNG only: reduce to at most this many colours (2–256) before encoding. Off when unset. */
  paletteColors?: number;
  /** JPEG and AVIF: keep full-resolution colour (4:4:4) instead of halving it (4:2:0) */
  fullChroma?: boolean;
  /** AVIF: spend more time for smaller files. Unset means balanced. */
  avifEffort?: AvifEffort;
  /** WebP: lossless encoding (quality and target size don't apply) */
  webpLossless?: boolean;
}

export type AvifEffort = 'balanced' | 'high' | 'max';

export const DEFAULT_SETTINGS: CompressionSettings = {
  format: 'webp',
  quality: 85,
  scale: 100,
  maintainAspectRatio: true,
};

export interface ImageDimensions {
  width: number;
  height: number;
}

export interface CropArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

// Non-destructive edit state - stored separately from original image
export interface EditState {
  crop?: CropArea;
  rotation: 0 | 90 | 180 | 270;
  flipHorizontal: boolean;
  flipVertical: boolean;
  brightness: number; // -100 to 100
  contrast: number; // -100 to 100
  saturation: number; // -100 to 100
  removeBackground: boolean;
  /** Text stamped on last, after every other edit */
  watermark?: Watermark;
}

type Vertical = 'top' | 'center' | 'bottom';

export type WatermarkAnchor =
  'center' | Exclude<`${Vertical}-${'left' | 'center' | 'right'}`, 'center-center'>;

export interface Watermark {
  /** May span several lines */
  text: string;
  font: 'sans' | 'serif' | 'mono';
  /** A named spot, or the centre of the text as a fraction (0-1) of the image */
  position: WatermarkAnchor | { x: number; y: number };
  /** Fill the whole image with copies; position is ignored */
  repeat: boolean;
  /** Text height in percent of the image's shorter side */
  size: number;
  /** #rrggbb */
  color: string;
  /** Degrees, clockwise */
  rotation: number;
  /** Percent */
  opacity: number;
}

export const DEFAULT_EDIT_STATE: EditState = {
  crop: undefined,
  rotation: 0,
  flipHorizontal: false,
  flipVertical: false,
  brightness: 0,
  contrast: 0,
  saturation: 0,
  removeBackground: false,
  watermark: undefined,
};

export interface ParsedMetadata {
  camera?: {
    make?: string;
    model?: string;
    lens?: string;
    iso?: number;
    aperture?: string;
    shutterSpeed?: string;
  };
  location?: {
    latitude?: number;
    longitude?: number;
    altitude?: number;
  };
  dateTime?: string;
  software?: {
    software?: string;
    copyright?: string;
    artist?: string;
  };
}

export interface ImageFileState {
  /** Stable id used as a cache key for decoded bitmaps and background removal */
  id: string;
  file: File;
  previewUrl: string;
  size: number;
  dimensions: ImageDimensions;
  /** 'unknown' when the file may hold metadata that can't be listed */
  metadata?: ParsedMetadata | 'unknown';
  /** Only the first frame survives compression */
  animated: boolean;
}

export interface CompressedImageState {
  blob: Blob;
  url: string;
  size: number;
  dimensions: ImageDimensions;
  /** Format the browser actually produced (may differ from the requested one) */
  format: SupportedFormat;
  /** Set in target-size mode: the quality that was chosen */
  quality?: number;
  /** Set in target-size mode: false when even the lowest quality is too large */
  targetMet?: boolean;
  /** Re-encoding would not have saved anything, so this is the original file */
  reusedSource?: boolean;
}

/** Extra details the encoder reports back in target-size mode */
export interface TargetSizeResult {
  quality: number;
  targetMet: boolean;
}

export interface ProcessingStatus {
  isCompressing: boolean;
  isRemovingBackground: boolean;
  error?: string;
}

export interface AppState {
  // Original image - NEVER modified after upload
  originalImage: ImageFileState | null;

  // Non-destructive edit state
  editState: EditState;

  // Compressed output
  compressed: CompressedImageState | null;

  // Compression settings
  settings: CompressionSettings;
  status: ProcessingStatus;

  // Actions
  setOriginalImage: (file: File) => Promise<void>;
  updateSettings: (settings: Partial<CompressionSettings>) => void;
  resetSettings: () => void;
  setCompressedImage: (
    blob: Blob,
    dimensions: ImageDimensions,
    target?: TargetSizeResult,
    reusedSource?: boolean,
  ) => void;
  setError: (error: string | undefined) => void;
  setProcessing: (isProcessing: boolean) => void;
  setRemovingBackground: (isRemoving: boolean) => void;

  // Edit actions
  updateEditState: (edits: Partial<EditState>) => void;
  resetEdits: () => void;
}

// Batch processing types
export interface BatchItem {
  id: string;
  file: File;
  /** Small generated thumbnail (object URL), set once decoded */
  thumbnailUrl?: string;
  /** Only the first frame survives compression */
  animated?: boolean;
  outputFilename: string; // Editable output filename (without extension)
  status: 'queued' | 'processing' | 'complete' | 'error';
  width?: number;
  height?: number;
  compressedBlob?: Blob;
  compressedSize?: number;
  /** Set in target-size mode: the quality that was chosen */
  quality?: number;
  /** Set in target-size mode: false when even the lowest quality is too large */
  targetMet?: boolean;
  /** Re-encoding would not have saved anything, so the original file is kept */
  reusedSource?: boolean;
  error?: string;
}

export interface BatchState {
  items: BatchItem[];
  isProcessing: boolean;
  isPaused: boolean;
}
