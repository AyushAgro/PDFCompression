import React, { useState, useRef } from 'react';
import { 
  X, 
  Upload, 
  Merge, 
  Download, 
  Trash2, 
  ArrowUp, 
  ArrowDown,
  FileCheck,
  AlertCircle,
  CheckCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { validateFileSize, validateFileType, formatFileSize } from '@/lib/fileValidation';
import * as pdfjsLib from 'pdfjs-dist';
import { toast } from 'sonner';

interface PDFFile {
  id: string;
  file: File;
  name: string;
  size: string;
  pageCount?: number;
  preview?: string;
  isValid: boolean;
  error?: string;
}

interface PDFMergerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function PDFMerger({ isOpen, onClose }: PDFMergerProps) {
  const [pdfFiles, setPdfFiles] = useState<PDFFile[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [mergeProgress, setMergeProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Configure PDF.js worker
  React.useEffect(() => {
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/build/pdf.worker.mjs',
      import.meta.url
    ).toString();
  }, []);

  const validateAndAddFile = async (file: File) => {
    const id = Date.now().toString() + Math.random().toString(36).substr(2, 9);
    
    // Validate file type
    const typeValidation = validateFileType(file, ['application/pdf']);
    if (!typeValidation.isValid) {
      return {
        id,
        file,
        name: file.name,
        size: formatFileSize(file.size),
        isValid: false,
        error: typeValidation.error
      };
    }

    // Validate file size
    const sizeValidation = validateFileSize(file);
    if (!sizeValidation.isValid) {
      return {
        id,
        file,
        name: file.name,
        size: formatFileSize(file.size),
        isValid: false,
        error: sizeValidation.error
      };
    }

    // Get page count
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      
      return {
        id,
        file,
        name: file.name,
        size: formatFileSize(file.size),
        pageCount: pdf.numPages,
        isValid: true
      };
    } catch (error) {
      return {
        id,
        file,
        name: file.name,
        size: formatFileSize(file.size),
        isValid: false,
        error: 'Failed to read PDF file. The file may be corrupted.'
      };
    }
  };

  const handleFileSelect = async (files: FileList) => {
    const newFiles: PDFFile[] = [];
    
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const pdfFile = await validateAndAddFile(file);
      newFiles.push(pdfFile);
    }

    setPdfFiles(prev => [...prev, ...newFiles]);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelect(files);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFileSelect(e.target.files);
    }
  };

  const removeFile = (id: string) => {
    setPdfFiles(prev => prev.filter(file => file.id !== id));
  };

  const moveFile = (id: string, direction: 'up' | 'down') => {
    setPdfFiles(prev => {
      const index = prev.findIndex(file => file.id === id);
      if (index === -1) return prev;
      
      const newIndex = direction === 'up' ? index - 1 : index + 1;
      if (newIndex < 0 || newIndex >= prev.length) return prev;
      
      const newFiles = [...prev];
      [newFiles[index], newFiles[newIndex]] = [newFiles[newIndex], newFiles[index]];
      return newFiles;
    });
  };

  const mergePDFs = async () => {
    const validFiles = pdfFiles.filter(f => f.isValid);
    if (validFiles.length < 2) {
      
      toast.error('Please add at least 2 valid PDF files to merge.');
      return;
    }

    setIsProcessing(true);
    setMergeProgress(0);

    try {
      // Import pdf-lib for PDF manipulation
      const { PDFDocument } = await import('pdf-lib');
      
      // Create a new PDF document for the merged result
      const mergedPdf = await PDFDocument.create();
      setMergeProgress(10);
      
      // Process each file
      for (let i = 0; i < validFiles.length; i++) {
        const pdfFile = validFiles[i];
        
        try {
          // Load the current PDF file
          const arrayBuffer = await pdfFile.file.arrayBuffer();
          const pdf = await PDFDocument.load(arrayBuffer);
          
          // Get all pages from this PDF
          const pageCount = pdf.getPageCount();
          const pageIndices = Array.from(Array(pageCount).keys());
          
          // Copy all pages to the merged document
          const copiedPages = await mergedPdf.copyPages(pdf, pageIndices);
          
          // Add each copied page to the merged document
          copiedPages.forEach((page) => {
            mergedPdf.addPage(page);
          });
          
          // Update progress
          const progress = 10 + ((i + 1) / validFiles.length) * 80;
          setMergeProgress(Math.round(progress));
          
        } catch (error) {
          console.error(`Error processing file ${pdfFile.name}:`, error);
          throw new Error(`Failed to process "${pdfFile.name}". The file may be corrupted or password-protected.`);
        }
      }
      
      setMergeProgress(95);
      
      // Set metadata for the merged PDF
      mergedPdf.setTitle('Merged PDF Document');
      mergedPdf.setCreator('PDF Merger');
      mergedPdf.setProducer('PDF Merger Tool');
      mergedPdf.setCreationDate(new Date());
      mergedPdf.setModificationDate(new Date());
      
      // Generate the final merged PDF
      const pdfBytes = await mergedPdf.save();
      const mergedBlob = new Blob([pdfBytes], { type: 'application/pdf' });
      
      setMergeProgress(100);
      
      // Create download link
      const mergedFileName = `merged_${Date.now()}.pdf`;
      const url = URL.createObjectURL(mergedBlob);
      
      // Download the merged file
      const a = document.createElement('a');
      a.href = url;
      a.download = mergedFileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      // Show success message
      const totalMergedPages = validFiles.reduce((sum, f) => sum + (f.pageCount || 0), 0);
      
      toast.success(
        `Successfully merged ${validFiles.length} PDF file${validFiles.length > 1 ? 's' : ''}`,
        {
          description: `Total pages: ${totalMergedPages}`,
        }
      );

      // alert(`Successfully merged ${validFiles.length} PDF files into one document with ${totalMergedPages} pages.`);

      // Clear files after successful merge
      setPdfFiles([]);
      
    } catch (error) {
      console.error('Error merging PDFs:', error);
      
      let errorMessage = 'Failed to merge PDFs. Please try again.';
      if (error instanceof Error) {
        errorMessage = error.message;
      }
      
      toast.error('Merge failed', {
        description: errorMessage,
      });
    } finally {
      setIsProcessing(false);
      setMergeProgress(0);
    }
  };

  const validFilesCount = pdfFiles.filter(f => f.isValid).length;
  const totalPages = pdfFiles
    .filter(f => f.isValid)
    .reduce((sum, f) => sum + (f.pageCount || 0), 0);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-background border border-border rounded-lg max-w-4xl w-full max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div className="flex items-center space-x-3">
            <div className="bg-green-100 dark:bg-green-900 p-2 rounded-lg">
              <Merge className="w-5 h-5 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">Merge PDF Files</h3>
              <p className="text-sm text-muted-foreground">
                Combine multiple PDFs into one document
              </p>
            </div>
          </div>
          
          <button
            onClick={onClose}
            className="p-2 hover:bg-accent rounded transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* File Upload Area */}
        <div className="p-6 border-b border-border">
          <div
            className={cn(
              "border-2 border-dashed rounded-lg p-8 text-center transition-colors",
              dragOver 
                ? "border-primary bg-primary/5" 
                : "border-border hover:border-primary/50"
            )}
            onDrop={handleDrop}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
          >
            <Upload className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h4 className="text-lg font-medium text-foreground mb-2">
              Drop PDF files here or click to browse
            </h4>
            <p className="text-muted-foreground mb-4">
              Select multiple PDF files to merge them into one document
            </p>
            
            <button
              onClick={() => fileInputRef.current?.click()}
              className="bg-primary text-primary-foreground px-6 py-2 rounded hover:bg-primary/90 transition-colors"
            >
              Choose PDF Files
            </button>
            
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,application/pdf"
              onChange={handleFileInputChange}
              className="hidden"
            />
          </div>
        </div>

        {/* File List */}
        <div className="flex-1 overflow-y-auto p-6">
          {pdfFiles.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <FileCheck className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p>No PDF files added yet</p>
              <p className="text-sm">Add PDF files to start merging</p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-medium text-foreground">
                  Files to Merge ({validFilesCount} valid, {totalPages} total pages)
                </h4>
                {pdfFiles.length > 0 && (
                  <button
                    onClick={() => setPdfFiles([])}
                    className="text-sm text-muted-foreground hover:text-foreground"
                  >
                    Clear All
                  </button>
                )}
              </div>

              {pdfFiles.map((pdfFile, index) => (
                <div
                  key={pdfFile.id}
                  className={cn(
                    "flex items-center justify-between p-4 border rounded-lg",
                    pdfFile.isValid 
                      ? "border-border bg-card" 
                      : "border-destructive bg-destructive/5"
                  )}
                >
                  <div className="flex items-center space-x-3 flex-1">
                    <div className="flex-shrink-0">
                      {pdfFile.isValid ? (
                        <CheckCircle className="w-5 h-5 text-green-500" />
                      ) : (
                        <AlertCircle className="w-5 h-5 text-destructive" />
                      )}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-foreground truncate">
                        {pdfFile.name}
                      </p>
                      <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                        <span>{pdfFile.size}</span>
                        {pdfFile.pageCount && (
                          <span>{pdfFile.pageCount} pages</span>
                        )}
                        {pdfFile.error && (
                          <span className="text-destructive">{pdfFile.error}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-muted-foreground">
                      #{index + 1}
                    </span>
                    
                    <button
                      onClick={() => moveFile(pdfFile.id, 'up')}
                      disabled={index === 0}
                      className="p-1 hover:bg-accent rounded disabled:opacity-50"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    
                    <button
                      onClick={() => moveFile(pdfFile.id, 'down')}
                      disabled={index === pdfFiles.length - 1}
                      className="p-1 hover:bg-accent rounded disabled:opacity-50"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    
                    <button
                      onClick={() => removeFile(pdfFile.id)}
                      className="p-1 hover:bg-accent rounded text-destructive"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-border p-6">
          {isProcessing && (
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-foreground">Merging PDFs...</span>
                <span className="text-sm text-muted-foreground">{mergeProgress}%</span>
              </div>
              <div className="w-full bg-secondary rounded-full h-2">
                <div 
                  className="bg-primary h-2 rounded-full transition-all duration-300"
                  style={{ width: `${mergeProgress}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between">
            <div className="text-sm text-muted-foreground">
              {validFilesCount < 2 && (
                <p>Add at least 2 valid PDF files to merge</p>
              )}
              {validFilesCount >= 2 && (
                <p>Ready to merge {validFilesCount} files ({totalPages} pages)</p>
              )}
            </div>
            
            <div className="flex items-center space-x-3">
              <button
                onClick={onClose}
                className="px-4 py-2 text-foreground hover:bg-accent rounded transition-colors"
              >
                Cancel
              </button>
              
              <button
                onClick={mergePDFs}
                disabled={validFilesCount < 2 || isProcessing}
                className="flex items-center space-x-2 px-6 py-2 bg-primary text-primary-foreground rounded hover:bg-primary/90 transition-colors disabled:opacity-50"
              >
                {isProcessing ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-primary-foreground border-t-transparent" />
                    <span>Merging...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    <span>Merge & Download</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}