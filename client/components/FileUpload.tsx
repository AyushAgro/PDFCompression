import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, File, AlertCircle, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { validateFileList, formatFileSize } from '@/lib/fileGuards';
import { SUPPORTED_FILE_TYPES, MAX_FILE_SIZE } from '@shared/types';

interface FileUploadProps {
  onFilesAdded: (files: File[]) => void;
  isProcessing?: boolean;
  maxFiles?: number;
}

interface FileStatus {
  file: File;
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

export function FileUpload({ onFilesAdded, isProcessing = false, maxFiles = 20 }: FileUploadProps) {
  const [fileStatuses, setFileStatuses] = useState<FileStatus[]>([]);
  const [isValidating, setIsValidating] = useState(false);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    setIsValidating(true);
    
    try {
      const validations = await validateFileList(acceptedFiles);
      const statuses: FileStatus[] = [];
      const validFiles: File[] = [];
      
      for (const file of acceptedFiles) {
        const validation = validations.get(file.name);
        if (validation) {
          const status: FileStatus = {
            file,
            isValid: validation.isValid,
            errors: validation.errors,
            warnings: validation.warnings
          };
          statuses.push(status);
          
          if (validation.isValid) {
            validFiles.push(file);
          }
        }
      }
      
      setFileStatuses(statuses);
      
      if (validFiles.length > 0) {
        onFilesAdded(validFiles);
      }
      
    } catch (error) {
      console.error('File validation error:', error);
    } finally {
      setIsValidating(false);
    }
  }, [onFilesAdded]);

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
      'image/tiff': ['.tiff', '.tif'],
      'image/webp': ['.webp']
    },
    maxSize: MAX_FILE_SIZE,
    maxFiles,
    disabled: isProcessing || isValidating
  });

  const clearFiles = () => {
    setFileStatuses([]);
  };

  return (
    <div className="w-full space-y-4">
      <div
        {...getRootProps()}
        className={cn(
          "border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors",
          "hover:border-primary/50 hover:bg-muted/50",
          isDragActive && "border-primary bg-primary/5",
          isDragReject && "border-destructive bg-destructive/5",
          (isProcessing || isValidating) && "opacity-50 cursor-not-allowed"
        )}
      >
        <input {...getInputProps()} />
        
        <div className="flex flex-col items-center space-y-4">
          <div className={cn(
            "p-4 rounded-full transition-colors",
            isDragActive ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
          )}>
            <Upload className="w-8 h-8" />
          </div>
          
          <div className="space-y-2">
            <h3 className="text-lg font-semibold">
              {isDragActive ? "Drop files here" : "Drop files or click to browse"}
            </h3>
            
            <p className="text-sm text-muted-foreground">
              Support for PDF, JPG, PNG, TIFF, WebP files up to {formatFileSize(MAX_FILE_SIZE)}
            </p>
            
            <p className="text-xs text-muted-foreground">
              Maximum {maxFiles} files per batch
            </p>
          </div>
          
          {isValidating && (
            <div className="flex items-center space-x-2 text-sm text-muted-foreground">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
              <span>Validating files...</span>
            </div>
          )}
        </div>
      </div>
      
      {fileStatuses.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium">Upload Results</h4>
            <button
              onClick={clearFiles}
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              Clear
            </button>
          </div>
          
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {fileStatuses.map((status, index) => (
              <div
                key={index}
                className={cn(
                  "flex items-start space-x-3 p-3 rounded-lg border",
                  status.isValid ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"
                )}
              >
                <div className="flex-shrink-0 mt-0.5">
                  {status.isValid ? (
                    <CheckCircle2 className="w-4 h-4 text-green-600" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-red-600" />
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2">
                    <File className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                    <span className="text-sm font-medium truncate">
                      {status.file.name}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {formatFileSize(status.file.size)}
                    </span>
                  </div>
                  
                  {status.errors.length > 0 && (
                    <div className="mt-1 space-y-1">
                      {status.errors.map((error, errorIndex) => (
                        <p key={errorIndex} className="text-xs text-red-600">
                          {error}
                        </p>
                      ))}
                    </div>
                  )}
                  
                  {status.warnings.length > 0 && (
                    <div className="mt-1 space-y-1">
                      {status.warnings.map((warning, warningIndex) => (
                        <p key={warningIndex} className="text-xs text-yellow-600">
                          ⚠ {warning}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
