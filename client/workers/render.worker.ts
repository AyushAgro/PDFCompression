import * as pdfjsLib from 'pdfjs-dist';
import { calculateOptimalRenderSize } from '../lib/pdfDpiMath';

// Configure PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.mjs',
  import.meta.url
).toString();

self.onmessage = async (event) => {
  const { type, jobId, file, pageNumber, targetDPI } = event.data;
  
  if (type !== 'RENDER_PAGE') {
    return;
  }
  
  try {
    postProgress(jobId, 10, 'rendering', `Rendering page ${pageNumber}...`);
    
    if (file.type === 'application/pdf') {
      await renderPDFPage(jobId, file, pageNumber, targetDPI);
    } else {
      await renderImageFile(jobId, file, targetDPI);
    }
    
  } catch (error) {
    self.postMessage({
      type: 'ERROR',
      jobId,
      error: error instanceof Error ? error.message : 'Unknown error during rendering'
    });
  }
};

async function renderPDFPage(jobId: string, file: File, pageNumber: number, targetDPI: number) {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const page = await pdf.getPage(pageNumber);
  
  postProgress(jobId, 30, 'rendering', 'Calculating optimal dimensions...');
  
  const viewport = page.getViewport({ scale: 1.0 });
  const optimalSize = calculateOptimalRenderSize(
    viewport.width,
    viewport.height,
    targetDPI
  );
  
  // Calculate scale to achieve target DPI
  const scale = targetDPI / 72; // PDF base is 72 DPI
  const scaledViewport = page.getViewport({ scale });
  
  postProgress(jobId, 50, 'rendering', 'Creating canvas...');
  
  // Create canvas (in worker context, we use OffscreenCanvas)
  const canvas = new OffscreenCanvas(scaledViewport.width, scaledViewport.height);
  const context = canvas.getContext('2d');
  
  if (!context) {
    throw new Error('Failed to get canvas context');
  }
  
  postProgress(jobId, 70, 'rendering', 'Rendering to canvas...');
  
  const renderTask = page.render({
    canvasContext: context as any, // Type assertion for OffscreenCanvasRenderingContext2D
    viewport: scaledViewport,
    canvas: canvas as any // Add canvas property
  });
  
  await renderTask.promise;
  
  postProgress(jobId, 90, 'rendering', 'Converting to blob...');
  
  // Convert canvas to blob
  const blob = await canvas.convertToBlob({
    type: 'image/png',
    quality: 1.0 // We'll compress later if needed
  });
  
  postProgress(jobId, 100, 'rendering', 'Rendering complete');
  
  self.postMessage({
    type: 'PAGE_RENDER_COMPLETE',
    jobId,
    pageNumber,
    blob,
    width: scaledViewport.width,
    height: scaledViewport.height,
    actualDPI: targetDPI
  });
}

async function renderImageFile(jobId: string, file: File, targetDPI: number) {
  const imageBlob = file;
  const bitmap = await createImageBitmap(imageBlob);
  
  postProgress(jobId, 30, 'rendering', 'Calculating target dimensions...');
  
  // For images, we estimate the current DPI and scale accordingly
  const currentDPI = 72; // Default assumption
  const scale = targetDPI / currentDPI;
  
  const targetWidth = Math.round(bitmap.width * scale);
  const targetHeight = Math.round(bitmap.height * scale);
  
  postProgress(jobId, 50, 'rendering', 'Creating scaled canvas...');
  
  const canvas = new OffscreenCanvas(targetWidth, targetHeight);
  const context = canvas.getContext('2d');
  
  if (!context) {
    throw new Error('Failed to get canvas context');
  }
  
  postProgress(jobId, 70, 'rendering', 'Scaling image...');
  
  // Use high-quality scaling
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  
  // Draw scaled image
  context.drawImage(bitmap, 0, 0, targetWidth, targetHeight);
  
  postProgress(jobId, 90, 'rendering', 'Converting to blob...');
  
  const blob = await canvas.convertToBlob({
    type: 'image/png',
    quality: 1.0
  });
  
  postProgress(jobId, 100, 'rendering', 'Rendering complete');
  
  self.postMessage({
    type: 'PAGE_RENDER_COMPLETE',
    jobId,
    pageNumber: 1,
    blob,
    width: targetWidth,
    height: targetHeight,
    actualDPI: targetDPI
  });
  
  bitmap.close();
}

function postProgress(jobId: string, progress: number, status: string, message?: string) {
  self.postMessage({
    type: 'PROGRESS',
    jobId,
    progress,
    status,
    message
  });
}
