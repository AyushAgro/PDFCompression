import { fileTypeFromBuffer } from 'file-type';
import { SUPPORTED_FILE_TYPES, MAX_FILE_SIZE, FileInfo } from '@shared/types';

export interface FileValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

export interface FileValidationOptions {
  maxSize?: number;
  allowedTypes?: readonly string[];
  checkDimensions?: boolean;
}

export async function validateFile(
  file: File, 
  options: FileValidationOptions = {}
): Promise<FileValidationResult> {
  const errors: string[] = [];
  const warnings: string[] = [];
  
  const maxSize = options.maxSize || MAX_FILE_SIZE;
  const allowedTypes = options.allowedTypes || SUPPORTED_FILE_TYPES;
  
  // Check file size
  if (file.size > maxSize) {
    errors.push(`File size (${formatFileSize(file.size)}) exceeds maximum allowed size (${formatFileSize(maxSize)})`);
  }
  
  // Check file type by MIME type
  if (!allowedTypes.includes(file.type)) {
    errors.push(`File type "${file.type}" is not supported. Allowed types: ${allowedTypes.join(', ')}`);
  }
  
  // Additional validation using file-type library
  try {
    const buffer = await file.arrayBuffer();
    const detectedType = await fileTypeFromBuffer(buffer);
    
    if (detectedType) {
      const detectedMime = detectedType.mime;
      
      // Warn if detected type differs from declared type
      if (file.type !== detectedMime) {
        warnings.push(`File extension suggests "${file.type}" but content appears to be "${detectedMime}"`);
      }
      
      // Double-check against allowed types
      if (!allowedTypes.includes(detectedMime)) {
        errors.push(`Detected file type "${detectedMime}" is not supported`);
      }
    } else if (file.type === 'application/pdf') {
      // For PDFs, check magic bytes manually since file-type might not detect all PDF variants
      const pdfHeader = new Uint8Array(buffer.slice(0, 4));
      const isPDF = pdfHeader[0] === 0x25 && pdfHeader[1] === 0x50 && pdfHeader[2] === 0x44 && pdfHeader[3] === 0x46; // %PDF
      
      if (!isPDF) {
        errors.push('File does not appear to be a valid PDF');
      }
    }
    
    // Check for corrupted files
    if (buffer.byteLength === 0) {
      errors.push('File appears to be empty or corrupted');
    }
    
  } catch (error) {
    errors.push('Failed to read file contents for validation');
  }
  
  // Warn about large files that might cause performance issues
  if (file.size > 50 * 1024 * 1024) { // 50MB
    warnings.push('Large file detected. Processing may take longer and consume significant memory.');
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    warnings
  };
}

export async function validateFileList(files: FileList | File[]): Promise<Map<string, FileValidationResult>> {
  const results = new Map<string, FileValidationResult>();
  const fileArray = Array.from(files);
  
  // Validate total batch size
  const totalSize = fileArray.reduce((sum, file) => sum + file.size, 0);
  const maxBatchSize = MAX_FILE_SIZE * 10; // Allow up to 10 files worth of total size
  
  for (const file of fileArray) {
    const result = await validateFile(file);
    
    // Add batch-specific warnings
    if (totalSize > maxBatchSize) {
      result.warnings.push('Batch size is very large. Consider processing fewer files at once.');
    }
    
    if (fileArray.length > 20) {
      result.warnings.push('Large number of files in batch. Processing may take significant time.');
    }
    
    results.set(file.name, result);
  }
  
  return results;
}

export function createFileInfo(file: File): FileInfo {
  return {
    id: generateFileId(file),
    file,
    name: file.name,
    size: file.size,
    type: file.type,
    lastModified: file.lastModified
  };
}

export function generateFileId(file: File): string {
  return `${file.name}-${file.size}-${file.lastModified}-${Date.now()}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export function getFileExtension(filename: string): string {
  return filename.split('.').pop()?.toLowerCase() || '';
}

export function isImageFile(file: File): boolean {
  return file.type.startsWith('image/');
}

export function isPDFFile(file: File): boolean {
  return file.type === 'application/pdf';
}

export async function checkImageDimensions(file: File): Promise<{ width: number; height: number } | null> {
  if (!isImageFile(file)) return null;
  
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => resolve(null);
    img.src = URL.createObjectURL(file);
  });
}

export class FileGuard {
  private static instance: FileGuard;
  
  static getInstance(): FileGuard {
    if (!FileGuard.instance) {
      FileGuard.instance = new FileGuard();
    }
    return FileGuard.instance;
  }
  
  async guardFile(file: File): Promise<void> {
    const validation = await validateFile(file);
    
    if (!validation.isValid) {
      throw new Error(`File validation failed: ${validation.errors.join(', ')}`);
    }
    
    if (validation.warnings.length > 0) {
      console.warn(`File warnings for ${file.name}:`, validation.warnings);
    }
  }
  
  async guardBatch(files: FileList | File[]): Promise<void> {
    const validations = await validateFileList(files);
    const allErrors: string[] = [];
    
    for (const [filename, validation] of validations) {
      if (!validation.isValid) {
        allErrors.push(`${filename}: ${validation.errors.join(', ')}`);
      }
    }
    
    if (allErrors.length > 0) {
      throw new Error(`Batch validation failed:\n${allErrors.join('\n')}`);
    }
  }
}
