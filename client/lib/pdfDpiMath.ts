export interface DPICalculation {
  dpi: number;
  widthInches: number;
  heightInches: number;
  widthPixels: number;
  heightPixels: number;
}

export interface ScaleCalculation {
  scaleX: number;
  scaleY: number;
  newWidth: number;
  newHeight: number;
}

/**
 * Calculate DPI from pixel dimensions and physical dimensions
 */
export function calculateDPI(
  widthPixels: number, 
  heightPixels: number, 
  widthInches: number, 
  heightInches: number
): DPICalculation {
  const dpiX = widthPixels / widthInches;
  const dpiY = heightPixels / heightInches;
  
  // Use the lower DPI as the effective DPI (most conservative)
  const dpi = Math.min(dpiX, dpiY);
  
  return {
    dpi,
    widthInches,
    heightInches,
    widthPixels,
    heightPixels
  };
}

/**
 * Convert PDF points to inches (PDF uses 72 points per inch)
 */
export function pointsToInches(points: number): number {
  return points / 72;
}

/**
 * Convert inches to PDF points
 */
export function inchesToPoints(inches: number): number {
  return inches * 72;
}

/**
 * Calculate required scaling to achieve target DPI
 */
export function calculateTargetScale(
  currentDPI: number,
  targetDPI: number,
  currentWidth: number,
  currentHeight: number
): ScaleCalculation {
  const scale = targetDPI / currentDPI;
  
  return {
    scaleX: scale,
    scaleY: scale,
    newWidth: Math.round(currentWidth * scale),
    newHeight: Math.round(currentHeight * scale)
  };
}

/**
 * Calculate DPI from PDF page dimensions and viewport
 */
export function calculatePDFPageDPI(
  pageWidth: number,  // PDF page width in points
  pageHeight: number, // PDF page height in points
  renderWidth: number,  // Rendered width in pixels
  renderHeight: number  // Rendered height in pixels
): DPICalculation {
  const widthInches = pointsToInches(pageWidth);
  const heightInches = pointsToInches(pageHeight);
  
  return calculateDPI(renderWidth, renderHeight, widthInches, heightInches);
}

/**
 * Calculate optimal render dimensions for target DPI
 */
export function calculateOptimalRenderSize(
  pageWidth: number,   // PDF page width in points
  pageHeight: number,  // PDF page height in points
  targetDPI: number
): { width: number; height: number } {
  const widthInches = pointsToInches(pageWidth);
  const heightInches = pointsToInches(pageHeight);
  
  return {
    width: Math.round(widthInches * targetDPI),
    height: Math.round(heightInches * targetDPI)
  };
}

/**
 * Estimate image DPI from embedded image metadata
 */
export function estimateImageDPI(
  imageWidthPixels: number,
  imageHeightPixels: number,
  imageWidthInches?: number,
  imageHeightInches?: number
): number {
  if (imageWidthInches && imageHeightInches) {
    const dpiX = imageWidthPixels / imageWidthInches;
    const dpiY = imageHeightPixels / imageHeightInches;
    return Math.min(dpiX, dpiY);
  }
  
  // If no physical dimensions available, estimate based on common standards
  // This is a fallback heuristic
  if (imageWidthPixels >= 2400 || imageHeightPixels >= 2400) {
    return 300; // Likely high-res image
  } else if (imageWidthPixels >= 1200 || imageHeightPixels >= 1200) {
    return 150; // Medium resolution
  } else {
    return 72; // Likely screen resolution
  }
}

/**
 * Calculate compression quality needed to achieve target file size
 */
export function calculateTargetQuality(
  currentSize: number,
  targetSize: number,
  currentQuality: number = 1.0
): number {
  if (currentSize <= targetSize) {
    return currentQuality;
  }
  
  // Simple linear estimation - in practice, compression is not linear
  // This provides a starting point for iterative compression
  const compressionRatio = targetSize / currentSize;
  const targetQuality = currentQuality * Math.sqrt(compressionRatio);
  
  // Ensure quality stays within reasonable bounds
  return Math.max(0.1, Math.min(1.0, targetQuality));
}

/**
 * Binary search for optimal quality to achieve target size
 */
export function* findOptimalQuality(
  renderFunction: (quality: number) => Promise<Blob>,
  targetSize: number,
  tolerance: number = 0.05 // 5% tolerance
): Generator<{ quality: number; size: number; done: boolean }> {
  let minQuality = 0.1;
  let maxQuality = 1.0;
  let iterations = 0;
  const maxIterations = 10;
  
  while (iterations < maxIterations) {
    const quality = (minQuality + maxQuality) / 2;
    
    // This would be called asynchronously by the consumer
    yield { quality, size: 0, done: false };
    
    // Consumer provides the actual size result
    const actualSize = yield { quality, size: 0, done: false };
    
    const sizeRatio = actualSize / targetSize;
    
    if (Math.abs(sizeRatio - 1) <= tolerance) {
      yield { quality, size: actualSize, done: true };
      return;
    }
    
    if (actualSize > targetSize) {
      maxQuality = quality;
    } else {
      minQuality = quality;
    }
    
    iterations++;
  }
  
  // Return best attempt
  const finalQuality = (minQuality + maxQuality) / 2;
  yield { quality: finalQuality, size: 0, done: true };
}

/**
 * Calculate memory requirements for processing
 */
export function estimateMemoryUsage(
  width: number,
  height: number,
  bytesPerPixel: number = 4 // RGBA
): number {
  return width * height * bytesPerPixel;
}

/**
 * Check if dimensions are safe for processing
 */
export function isProcessingSafe(
  width: number,
  height: number,
  maxDimension: number = 10000
): boolean {
  return width <= maxDimension && height <= maxDimension;
}

/**
 * Recommend optimal processing settings based on file characteristics
 */
export function recommendProcessingSettings(
  currentDPI: number,
  fileSize: number,
  pageCount: number
): {
  targetDPI: number;
  quality: number;
  processingMode: 'fast' | 'balanced' | 'quality';
} {
  let targetDPI = 300; // Default for print quality
  let quality = 0.85;
  let processingMode: 'fast' | 'balanced' | 'quality' = 'balanced';
  
  // Adjust based on current DPI
  if (currentDPI < 150) {
    targetDPI = 150; // Don't over-enhance low-res content
    processingMode = 'fast';
  } else if (currentDPI > 300) {
    targetDPI = Math.min(currentDPI, 600); // Preserve high quality but cap at 600 DPI
    processingMode = 'quality';
  }
  
  // Adjust based on file size
  if (fileSize > 50 * 1024 * 1024) { // >50MB
    quality = 0.75; // More aggressive compression for large files
    processingMode = 'fast';
  }
  
  // Adjust based on page count
  if (pageCount > 50) {
    quality = 0.8; // Slightly more compression for multi-page documents
    if (pageCount > 100) {
      processingMode = 'fast';
    }
  }
  
  return {
    targetDPI,
    quality,
    processingMode
  };
}
