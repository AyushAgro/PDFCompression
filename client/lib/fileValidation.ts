// File validation utilities for PDF processing

export const FILE_SIZE_LIMITS = {
  MAX_SIZE_MB: 80,
  MAX_SIZE_BYTES: 80 * 1024 * 1024, // 80MB in bytes
  RECOMMENDED_SIZE_MB: 50,
  RECOMMENDED_SIZE_BYTES: 50 * 1024 * 1024, // 50MB in bytes
};

export interface FileValidationResult {
  isValid: boolean;
  error?: string;
  warning?: string;
  size: {
    bytes: number;
    mb: number;
    formatted: string;
  };
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

export function validateFileSize(file: File): FileValidationResult {
  const sizeInMB = file.size / (1024 * 1024);
  
  const result: FileValidationResult = {
    isValid: true,
    size: {
      bytes: file.size,
      mb: sizeInMB,
      formatted: formatFileSize(file.size),
    },
  };

  // Check if file exceeds maximum limit
  if (file.size > FILE_SIZE_LIMITS.MAX_SIZE_BYTES) {
    result.isValid = false;
    result.error = `File size (${result.size.formatted}) exceeds the maximum limit of ${FILE_SIZE_LIMITS.MAX_SIZE_MB}MB. Please compress or reduce the file size before uploading.`;
    return result;
  }

  // Check if file exceeds recommended size
  if (file.size > FILE_SIZE_LIMITS.RECOMMENDED_SIZE_BYTES) {
    result.warning = `File size (${result.size.formatted}) is large. Consider compressing for better performance. Recommended size is under ${FILE_SIZE_LIMITS.RECOMMENDED_SIZE_MB}MB.`;
  }

  return result;
}

export function validateFileType(file: File, allowedTypes: string[]): { isValid: boolean; error?: string } {
  if (!allowedTypes.includes(file.type)) {
    return {
      isValid: false,
      error: `File type "${file.type}" is not supported. Allowed types: ${allowedTypes.join(', ')}`
    };
  }
  return { isValid: true };
}

export function validateMultipleFiles(files: File[]): {
  validFiles: File[];
  invalidFiles: { file: File; error: string }[];
  totalSize: number;
  warnings: string[];
} {
  const validFiles: File[] = [];
  const invalidFiles: { file: File; error: string }[] = [];
  const warnings: string[] = [];
  let totalSize = 0;

  for (const file of files) {
    const sizeValidation = validateFileSize(file);
    const typeValidation = validateFileType(file, ['application/pdf', 'image/png', 'image/jpeg', 'image/jpg', 'image/tiff', 'image/webp']);

    if (!sizeValidation.isValid) {
      invalidFiles.push({ file, error: sizeValidation.error! });
    } else if (!typeValidation.isValid) {
      invalidFiles.push({ file, error: typeValidation.error! });
    } else {
      validFiles.push(file);
      totalSize += file.size;

      if (sizeValidation.warning) {
        warnings.push(`${file.name}: ${sizeValidation.warning}`);
      }
    }
  }

  // Check total size for batch operations
  if (totalSize > FILE_SIZE_LIMITS.MAX_SIZE_BYTES) {
    warnings.push(`Total file size (${formatFileSize(totalSize)}) is very large. Processing may be slow.`);
  }

  return { validFiles, invalidFiles, totalSize, warnings };
}

// Enhanced file validation with detailed feedback for users
export function getFileValidationMessage(validation: FileValidationResult): {
  type: 'error' | 'warning' | 'success';
  title: string;
  message: string;
  suggestion?: string;
} {
  if (!validation.isValid && validation.error) {
    return {
      type: 'error',
      title: 'File Too Large',
      message: validation.error,
      suggestion: 'Try compressing the PDF using our compression tool first, or use a different file.'
    };
  }

  if (validation.warning) {
    return {
      type: 'warning',
      title: 'Large File Warning',
      message: validation.warning,
      suggestion: 'Processing may take longer. Consider using our compression tool for better performance.'
    };
  }

  return {
    type: 'success',
    title: 'File Ready',
    message: `File size: ${validation.size.formatted} - Ready for processing.`
  };
}
