export interface FileInfo {
  id: string;
  file: File;
  name: string;
  size: number;
  type: string;
  lastModified: number;
}

export interface DPIAnalysis {
  fileId: string;
  pages: PageDPI[];
  images: ImageDPI[];
  averageDPI: number;
  recommendedDPI: number;
}

export interface PageDPI {
  pageNumber: number;
  width: number;
  height: number;
  dpi: number;
  hasImages: boolean;
}

export interface ImageDPI {
  pageNumber: number;
  imageIndex: number;
  width: number;
  height: number;
  dpi: number;
  format: string;
}

export interface ProcessingOptions {
  targetDPI: number;
  maxSizeMB: number;
  outputFormat: 'pdf' | 'png' | 'jpg';
  quality: number;
  enableEdits: boolean;
  edits: EditOperation[];
}

export interface EditOperation {
  type: 'rotate' | 'crop' | 'watermark' | 'pageNumbers' | 'addText' | 'addImage' | 'whiteout';
  pageNumbers?: number[];
  params: Record<string, any>;
}

export interface ProcessingJob {
  id: string;
  fileInfo: FileInfo;
  analysis: DPIAnalysis | null;
  options: ProcessingOptions;
  status: JobStatus;
  progress: number;
  error: string | null;
  result: ProcessingResult | null;
  createdAt: number;
  updatedAt: number;
}

export type JobStatus = 
  | 'queued'
  | 'analyzing'
  | 'processing'
  | 'rendering'
  | 'encoding'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface ProcessingResult {
  originalSize: number;
  processedSize: number;
  compressionRatio: number;
  dpiAchieved: number;
  blob: Blob;
  preview: string; // base64 data URL
}

export interface WorkerMessage {
  type: string;
  jobId: string;
  payload: any;
}

export interface ProgressUpdate {
  jobId: string;
  progress: number;
  status: JobStatus;
  message?: string;
}

export interface BatchExportOptions {
  format: 'zip' | 'individual';
  includeOriginals: boolean;
  namingPattern: string;
}

export const SUPPORTED_FILE_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/jpg', 
  'image/png',
  'image/tiff',
  'image/webp'
] as const;

export const MAX_FILE_SIZE = 80 * 1024 * 1024; // 80MB
export const MAX_DIMENSION = 10000; // 10k pixels
export const MAX_PAGES = 150;

export const DEFAULT_PROCESSING_OPTIONS: ProcessingOptions = {
  targetDPI: 300,
  maxSizeMB: 10,
  outputFormat: 'pdf',
  quality: 0.85,
  enableEdits: false,
  edits: []
};
