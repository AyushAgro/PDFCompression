import { z } from 'zod';
import { ProcessingOptions, EditOperation } from './types';

// DPI Worker Messages
export const AnalyzeDPIMessage = z.object({
  type: z.literal('ANALYZE_DPI'),
  jobId: z.string(),
  file: z.instanceof(File),
});

export const DPIAnalysisResult = z.object({
  type: z.literal('DPI_ANALYSIS_COMPLETE'),
  jobId: z.string(),
  analysis: z.object({
    fileId: z.string(),
    pages: z.array(z.object({
      pageNumber: z.number(),
      width: z.number(),
      height: z.number(),
      dpi: z.number(),
      hasImages: z.boolean(),
    })),
    images: z.array(z.object({
      pageNumber: z.number(),
      imageIndex: z.number(),
      width: z.number(),
      height: z.number(),
      dpi: z.number(),
      format: z.string(),
    })),
    averageDPI: z.number(),
    recommendedDPI: z.number(),
  }),
});

// Render Worker Messages
export const RenderPageMessage = z.object({
  type: z.literal('RENDER_PAGE'),
  jobId: z.string(),
  file: z.instanceof(File),
  pageNumber: z.number(),
  targetDPI: z.number(),
});

export const PageRenderResult = z.object({
  type: z.literal('PAGE_RENDER_COMPLETE'),
  jobId: z.string(),
  pageNumber: z.number(),
  canvas: z.instanceof(HTMLCanvasElement),
});

// Encode Worker Messages
export const EncodeImageMessage = z.object({
  type: z.literal('ENCODE_IMAGE'),
  jobId: z.string(),
  imageData: z.instanceof(ImageData),
  format: z.enum(['jpeg', 'png', 'webp']),
  quality: z.number().min(0).max(1),
  targetSizeBytes: z.number().optional(),
});

export const ImageEncodeResult = z.object({
  type: z.literal('IMAGE_ENCODE_COMPLETE'),
  jobId: z.string(),
  blob: z.instanceof(Blob),
  actualSize: z.number(),
});

// PDF Build Worker Messages
export const BuildPDFMessage = z.object({
  type: z.literal('BUILD_PDF'),
  jobId: z.string(),
  pages: z.array(z.instanceof(Blob)),
  options: z.object({
    targetDPI: z.number(),
    enableEdits: z.boolean(),
    edits: z.array(z.object({
      type: z.enum(['rotate', 'crop', 'watermark', 'pageNumbers', 'addText', 'addImage', 'whiteout']),
      pageNumbers: z.array(z.number()).optional(),
      params: z.record(z.any()),
    })),
  }),
});

export const PDFBuildResult = z.object({
  type: z.literal('PDF_BUILD_COMPLETE'),
  jobId: z.string(),
  pdfBlob: z.instanceof(Blob),
});

// Progress Messages
export const ProgressMessage = z.object({
  type: z.literal('PROGRESS'),
  jobId: z.string(),
  progress: z.number().min(0).max(100),
  status: z.enum(['queued', 'analyzing', 'processing', 'rendering', 'encoding', 'completed', 'failed', 'cancelled']),
  message: z.string().optional(),
});

// Error Messages
export const ErrorMessage = z.object({
  type: z.literal('ERROR'),
  jobId: z.string(),
  error: z.string(),
});

export type AnalyzeDPIMessage = z.infer<typeof AnalyzeDPIMessage>;
export type DPIAnalysisResult = z.infer<typeof DPIAnalysisResult>;
export type RenderPageMessage = z.infer<typeof RenderPageMessage>;
export type PageRenderResult = z.infer<typeof PageRenderResult>;
export type EncodeImageMessage = z.infer<typeof EncodeImageMessage>;
export type ImageEncodeResult = z.infer<typeof ImageEncodeResult>;
export type BuildPDFMessage = z.infer<typeof BuildPDFMessage>;
export type PDFBuildResult = z.infer<typeof PDFBuildResult>;
export type ProgressMessage = z.infer<typeof ProgressMessage>;
export type ErrorMessage = z.infer<typeof ErrorMessage>;

export type WorkerMessageType = 
  | AnalyzeDPIMessage
  | DPIAnalysisResult
  | RenderPageMessage
  | PageRenderResult
  | EncodeImageMessage
  | ImageEncodeResult
  | BuildPDFMessage
  | PDFBuildResult
  | ProgressMessage
  | ErrorMessage;
