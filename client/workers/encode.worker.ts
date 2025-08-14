import { calculateTargetQuality } from '../lib/pdfDpiMath';

// Modern image encoding using browser APIs and manual compression
self.onmessage = async (event) => {
  const { type, jobId, blob, format, quality, targetSizeBytes } = event.data;
  
  if (type !== 'ENCODE_IMAGE') {
    return;
  }
  
  try {
    postProgress(jobId, 10, 'encoding', `Encoding to ${format}...`);
    
    let result: Blob;
    
    if (targetSizeBytes) {
      result = await compressToTargetSize(jobId, blob, format, targetSizeBytes);
    } else {
      result = await compressWithQuality(jobId, blob, format, quality);
    }
    
    postProgress(jobId, 100, 'encoding', 'Encoding complete');
    
    self.postMessage({
      type: 'IMAGE_ENCODE_COMPLETE',
      jobId,
      blob: result,
      actualSize: result.size,
      compressionRatio: blob.size / result.size
    });
    
  } catch (error) {
    self.postMessage({
      type: 'ERROR',
      jobId,
      error: error instanceof Error ? error.message : 'Unknown error during encoding'
    });
  }
};

async function compressWithQuality(jobId: string, inputBlob: Blob, format: string, quality: number): Promise<Blob> {
  const bitmap = await createImageBitmap(inputBlob);
  
  postProgress(jobId, 30, 'encoding', 'Creating canvas...');
  
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const context = canvas.getContext('2d');
  
  if (!context) {
    throw new Error('Failed to get canvas context');
  }
  
  postProgress(jobId, 50, 'encoding', 'Drawing image...');
  
  context.drawImage(bitmap, 0, 0);
  
  postProgress(jobId, 70, 'encoding', `Compressing as ${format}...`);
  
  const mimeType = getMimeType(format);
  const blob = await canvas.convertToBlob({
    type: mimeType,
    quality: quality
  });
  
  bitmap.close();
  return blob;
}

async function compressToTargetSize(
  jobId: string, 
  inputBlob: Blob, 
  format: string, 
  targetSizeBytes: number
): Promise<Blob> {
  const bitmap = await createImageBitmap(inputBlob);
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const context = canvas.getContext('2d');
  
  if (!context) {
    throw new Error('Failed to get canvas context');
  }
  
  context.drawImage(bitmap, 0, 0);
  
  let minQuality = 0.1;
  let maxQuality = 1.0;
  let bestBlob: Blob | null = null;
  let iterations = 0;
  const maxIterations = 8;
  const tolerance = 0.05; // 5% tolerance
  
  postProgress(jobId, 30, 'encoding', 'Finding optimal compression...');
  
  while (iterations < maxIterations) {
    const quality = (minQuality + maxQuality) / 2;
    
    const testBlob = await canvas.convertToBlob({
      type: getMimeType(format),
      quality: quality
    });
    
    const sizeRatio = testBlob.size / targetSizeBytes;
    
    postProgress(
      jobId, 
      30 + ((iterations / maxIterations) * 60), 
      'encoding', 
      `Iteration ${iterations + 1}/${maxIterations} - Size: ${formatFileSize(testBlob.size)}`
    );
    
    if (Math.abs(sizeRatio - 1) <= tolerance) {
      bestBlob = testBlob;
      break;
    }
    
    if (testBlob.size > targetSizeBytes) {
      maxQuality = quality;
    } else {
      minQuality = quality;
      bestBlob = testBlob; // Keep the largest acceptable size
    }
    
    iterations++;
  }
  
  bitmap.close();
  
  // If we couldn't find a good fit, return the best attempt
  if (!bestBlob) {
    const finalQuality = (minQuality + maxQuality) / 2;
    bestBlob = await canvas.convertToBlob({
      type: getMimeType(format),
      quality: finalQuality
    });
  }
  
  return bestBlob;
}

function getMimeType(format: string): string {
  switch (format.toLowerCase()) {
    case 'jpeg':
    case 'jpg':
      return 'image/jpeg';
    case 'png':
      return 'image/png';
    case 'webp':
      return 'image/webp';
    default:
      return 'image/png';
  }
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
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
