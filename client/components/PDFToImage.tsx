import React, { useState, useRef, useEffect } from 'react';
import { 
  X, 
  Upload, 
  Download, 
  Image as ImageIcon,
  FileCheck,
  Settings,
  Eye,
  Grid3X3,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { validateFileSize, validateFileType, formatFileSize } from '@/lib/fileValidation';
import * as pdfjsLib from 'pdfjs-dist';

interface ConversionSettings {
  format: 'png' | 'jpg' | 'webp';
  dpi: number;
  quality: number; // For JPG only (0-1)
  backgroundColor: string; // For JPG (no transparency)
  pageRange: 'all' | 'single' | 'range';
  singlePage?: number;
  startPage?: number;
  endPage?: number;
}

interface PagePreview {
  pageNumber: number;
  canvas: HTMLCanvasElement;
  blob?: Blob;
  url?: string;
  selected: boolean;
}

interface PDFToImageProps {
  isOpen: boolean;
  onClose: () => void;
}

const DPI_PRESETS = [
  { label: '72 DPI (Web)', value: 72, description: 'Small files, web use' },
  { label: '150 DPI (Standard)', value: 150, description: 'Good quality, moderate size' },
  { label: '300 DPI (Print)', value: 300, description: 'High quality, print ready' },
  { label: '600 DPI (Premium)', value: 600, description: 'Maximum quality, large files' },
];

const FORMAT_OPTIONS = [
  { value: 'png', label: 'PNG', description: 'Lossless, supports transparency' },
  { value: 'jpg', label: 'JPG', description: 'Smaller files, no transparency' },
  { value: 'webp', label: 'WebP', description: 'Modern format, excellent compression' },
];

export function PDFToImage({ isOpen, onClose }: PDFToImageProps) {
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [conversionProgress, setConversionProgress] = useState(0);
  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [totalPages, setTotalPages] = useState(0);
  const [previews, setPreviews] = useState<PagePreview[]>([]);
  const [showSettings, setShowSettings] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('grid');
  const [dragOver, setDragOver] = useState(false);
  
  const [settings, setSettings] = useState<ConversionSettings>({
    format: 'png',
    dpi: 150,
    quality: 0.9,
    backgroundColor: '#ffffff',
    pageRange: 'all'
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Configure PDF.js worker
  useEffect(() => {
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/build/pdf.worker.mjs',
      import.meta.url
    ).toString();
  }, []);

  const validateAndLoadPDF = async (selectedFile: File) => {
    // Validate file type
    const typeValidation = validateFileType(selectedFile, ['application/pdf']);
    if (!typeValidation.isValid) {
      alert(typeValidation.error);
      return;
    }

    // Validate file size
    const sizeValidation = validateFileSize(selectedFile);
    if (!sizeValidation.isValid) {
      alert(sizeValidation.error);
      return;
    }

    setFile(selectedFile);
    setIsProcessing(true);

    try {
      const arrayBuffer = await selectedFile.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      setPdfDoc(pdf);
      setTotalPages(pdf.numPages);

      // Generate previews for first few pages
      const previewPages: PagePreview[] = [];
      const maxPreviews = Math.min(pdf.numPages, 5); // Show max 5 previews

      for (let i = 1; i <= maxPreviews; i++) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 0.5 }); // Small preview
        
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        if (!context) continue;

        canvas.height = viewport.height;
        canvas.width = viewport.width;

        await page.render({
          canvasContext: context,
          viewport: viewport,
          canvas: canvas
        }).promise;

        previewPages.push({
          pageNumber: i,
          canvas,
          selected: true // All pages selected by default
        });
      }

      setPreviews(previewPages);
    } catch (error) {
      console.error('Error loading PDF:', error);
      alert('Failed to load PDF. The file may be corrupted.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileSelect = (selectedFile: File) => {
    validateAndLoadPDF(selectedFile);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0 && files[0].type === 'application/pdf') {
      handleFileSelect(files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelect(e.target.files[0]);
    }
  };

  const togglePageSelection = (pageNumber: number) => {
    setPreviews(prev => prev.map(p => 
      p.pageNumber === pageNumber 
        ? { ...p, selected: !p.selected }
        : p
    ));
  };

  const convertToImages = async () => {
    if (!pdfDoc || !file) return;

    setIsProcessing(true);
    setConversionProgress(0);

    try {
      const pagesToConvert = getPageNumbers();
      const images: { pageNumber: number; blob: Blob; filename: string }[] = [];

      for (let i = 0; i < pagesToConvert.length; i++) {
        const pageNum = pagesToConvert[i];
        setConversionProgress((i / pagesToConvert.length) * 100);

        const page = await pdfDoc.getPage(pageNum);
        const scale = settings.dpi / 72; // Convert DPI to scale
        const viewport = page.getViewport({ scale });

        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        if (!context) continue;

        canvas.height = viewport.height;
        canvas.width = viewport.width;

        // Set background color for JPG
        if (settings.format === 'jpg') {
          context.fillStyle = settings.backgroundColor;
          context.fillRect(0, 0, canvas.width, canvas.height);
        }

        await page.render({
          canvasContext: context,
          viewport: viewport
        }).promise;

        // Convert to blob
        const blob = await new Promise<Blob | null>((resolve) => {
          if (settings.format === 'jpg') {
            canvas.toBlob(resolve, 'image/jpeg', settings.quality);
          } else if (settings.format === 'webp') {
            canvas.toBlob(resolve, 'image/webp', settings.quality);
          } else {
            canvas.toBlob(resolve, 'image/png');
          }
        });

        if (blob) {
          const filename = `${file.name.replace('.pdf', '')}_page_${pageNum}.${settings.format}`;
          images.push({ pageNumber: pageNum, blob, filename });
        }
      }

      // Download images
      if (images.length === 1) {
        // Single image download
        const { blob, filename } = images[0];
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } else {
        // Multiple images - create ZIP (simplified: download one by one)
        for (const { blob, filename } of images) {
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          
          // Small delay between downloads
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      }

      setConversionProgress(100);
      setTimeout(() => {
        setConversionProgress(0);
        setIsProcessing(false);
      }, 1000);

    } catch (error) {
      console.error('Error converting PDF to images:', error);
      alert('Failed to convert PDF to images. Please try again.');
      setIsProcessing(false);
      setConversionProgress(0);
    }
  };

  const getPageNumbers = (): number[] => {
    switch (settings.pageRange) {
      case 'all':
        return Array.from({ length: totalPages }, (_, i) => i + 1);
      case 'single':
        return settings.singlePage ? [settings.singlePage] : [1];
      case 'range':
        const start = settings.startPage || 1;
        const end = Math.min(settings.endPage || totalPages, totalPages);
        return Array.from({ length: end - start + 1 }, (_, i) => start + i);
      default:
        return [1];
    }
  };

  const selectedPagesCount = previews.filter(p => p.selected).length;
  const estimatedSize = getPageNumbers().length * (settings.dpi / 72) * (settings.dpi / 72) * 0.1; // Rough estimate in MB

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-background border border-border rounded-lg max-w-6xl w-full max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div className="flex items-center space-x-3">
            <div className="bg-blue-100 dark:bg-blue-900 p-2 rounded-lg">
              <ImageIcon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">PDF to Image Converter</h3>
              <p className="text-sm text-muted-foreground">
                Convert PDF pages to high-quality images
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setShowSettings(!showSettings)}
              className={cn(
                "p-2 rounded transition-colors",
                showSettings ? "bg-accent" : "hover:bg-accent"
              )}
              title="Conversion Settings"
            >
              <Settings className="w-5 h-5" />
            </button>
            
            <button
              onClick={onClose}
              className="p-2 hover:bg-accent rounded transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Settings Panel */}
          {showSettings && (
            <div className="w-80 border-r border-border p-6 overflow-y-auto">
              <h4 className="font-medium text-foreground mb-4">Conversion Settings</h4>
              
              {/* Format Selection */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-foreground mb-2">
                  Output Format
                </label>
                <div className="space-y-2">
                  {FORMAT_OPTIONS.map(format => (
                    <label key={format.value} className="flex items-center space-x-3 p-3 border border-border rounded-lg cursor-pointer hover:bg-accent">
                      <input
                        type="radio"
                        name="format"
                        value={format.value}
                        checked={settings.format === format.value}
                        onChange={(e) => setSettings(prev => ({ ...prev, format: e.target.value as any }))}
                        className="w-4 h-4 text-primary"
                      />
                      <div>
                        <div className="font-medium text-foreground">{format.label}</div>
                        <div className="text-sm text-muted-foreground">{format.description}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* DPI Selection */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-foreground mb-2">
                  Image Quality (DPI)
                </label>
                <div className="space-y-2">
                  {DPI_PRESETS.map(preset => (
                    <label key={preset.value} className="flex items-center space-x-3 p-3 border border-border rounded-lg cursor-pointer hover:bg-accent">
                      <input
                        type="radio"
                        name="dpi"
                        value={preset.value}
                        checked={settings.dpi === preset.value}
                        onChange={(e) => setSettings(prev => ({ ...prev, dpi: parseInt(e.target.value) }))}
                        className="w-4 h-4 text-primary"
                      />
                      <div>
                        <div className="font-medium text-foreground">{preset.label}</div>
                        <div className="text-sm text-muted-foreground">{preset.description}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* JPG Quality */}
              {settings.format === 'jpg' && (
                <div className="mb-6">
                  <label className="block text-sm font-medium text-foreground mb-2">
                    JPG Quality: {Math.round(settings.quality * 100)}%
                  </label>
                  <input
                    type="range"
                    min="0.1"
                    max="1"
                    step="0.1"
                    value={settings.quality}
                    onChange={(e) => setSettings(prev => ({ ...prev, quality: parseFloat(e.target.value) }))}
                    className="w-full"
                  />
                </div>
              )}

              {/* Page Range */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-foreground mb-2">
                  Page Range
                </label>
                <div className="space-y-3">
                  <label className="flex items-center space-x-2">
                    <input
                      type="radio"
                      name="pageRange"
                      value="all"
                      checked={settings.pageRange === 'all'}
                      onChange={(e) => setSettings(prev => ({ ...prev, pageRange: e.target.value as any }))}
                      className="w-4 h-4 text-primary"
                    />
                    <span>All pages ({totalPages})</span>
                  </label>
                  
                  <label className="flex items-center space-x-2">
                    <input
                      type="radio"
                      name="pageRange"
                      value="single"
                      checked={settings.pageRange === 'single'}
                      onChange={(e) => setSettings(prev => ({ ...prev, pageRange: e.target.value as any }))}
                      className="w-4 h-4 text-primary"
                    />
                    <span>Single page:</span>
                    <input
                      type="number"
                      min="1"
                      max={totalPages}
                      value={settings.singlePage || 1}
                      onChange={(e) => setSettings(prev => ({ ...prev, singlePage: parseInt(e.target.value) }))}
                      className="w-16 px-2 py-1 border border-border rounded text-sm"
                      disabled={settings.pageRange !== 'single'}
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* Main Content */}
          <div className="flex-1 flex flex-col">
            {!file ? (
              /* File Upload Area */
              <div className="flex-1 p-6">
                <div
                  className={cn(
                    "h-full border-2 border-dashed rounded-lg p-8 text-center transition-colors",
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
                  <Upload className="w-16 h-16 text-muted-foreground mx-auto mb-6" />
                  <h4 className="text-xl font-medium text-foreground mb-2">
                    Upload PDF File
                  </h4>
                  <p className="text-muted-foreground mb-6">
                    Drop a PDF file here or click to browse<br/>
                    Maximum file size: 80MB
                  </p>
                  
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="bg-primary text-primary-foreground px-6 py-3 rounded-lg hover:bg-primary/90 transition-colors"
                  >
                    Choose PDF File
                  </button>
                  
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={handleFileInputChange}
                    className="hidden"
                  />
                </div>
              </div>
            ) : (
              /* PDF Preview and Conversion */
              <div className="flex-1 flex flex-col">
                {/* File Info */}
                <div className="p-6 border-b border-border">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <FileCheck className="w-6 h-6 text-green-500" />
                      <div>
                        <h4 className="font-medium text-foreground">{file.name}</h4>
                        <p className="text-sm text-muted-foreground">
                          {formatFileSize(file.size)} • {totalPages} pages • {settings.dpi} DPI • {settings.format.toUpperCase()}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
                        className="p-2 hover:bg-accent rounded transition-colors"
                        title="Toggle View"
                      >
                        {viewMode === 'grid' ? <Eye className="w-5 h-5" /> : <Grid3X3 className="w-5 h-5" />}
                      </button>
                      
                      <button
                        onClick={() => {
                          setFile(null);
                          setPdfDoc(null);
                          setPreviews([]);
                        }}
                        className="text-sm text-muted-foreground hover:text-foreground"
                      >
                        Choose Different File
                      </button>
                    </div>
                  </div>
                </div>

                {/* Page Previews */}
                <div className="flex-1 p-6 overflow-y-auto">
                  {isProcessing && !pdfDoc ? (
                    <div className="flex items-center justify-center h-full">
                      <div className="text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent mx-auto mb-4"></div>
                        <p className="text-muted-foreground">Loading PDF...</p>
                      </div>
                    </div>
                  ) : (
                    <div className={cn(
                      "grid gap-4",
                      viewMode === 'grid' ? "grid-cols-2 md:grid-cols-3 lg:grid-cols-4" : "grid-cols-1"
                    )}>
                      {previews.map((preview) => (
                        <div
                          key={preview.pageNumber}
                          className={cn(
                            "border border-border rounded-lg p-3 cursor-pointer transition-all",
                            preview.selected ? "ring-2 ring-primary bg-primary/5" : "hover:border-primary/50"
                          )}
                          onClick={() => togglePageSelection(preview.pageNumber)}
                        >
                          <div className="aspect-[3/4] mb-2 relative">
                            <canvas
                              ref={(canvas) => {
                                if (canvas && preview.canvas) {
                                  const ctx = canvas.getContext('2d');
                                  if (ctx) {
                                    canvas.width = preview.canvas.width;
                                    canvas.height = preview.canvas.height;
                                    ctx.drawImage(preview.canvas, 0, 0);
                                  }
                                }
                              }}
                              className="w-full h-full object-contain border border-border rounded"
                            />
                            
                            <div className="absolute top-2 right-2">
                              {preview.selected ? (
                                <CheckCircle className="w-5 h-5 text-primary bg-background rounded-full" />
                              ) : (
                                <div className="w-5 h-5 border-2 border-border bg-background rounded-full" />
                              )}
                            </div>
                          </div>
                          
                          <p className="text-sm text-center text-foreground">
                            Page {preview.pageNumber}
                          </p>
                        </div>
                      ))}
                      
                      {/* Show total pages if more than previews */}
                      {totalPages > previews.length && (
                        <div className="border border-dashed border-border rounded-lg p-3 flex items-center justify-center text-center">
                          <div>
                            <p className="text-muted-foreground text-sm mb-1">
                              +{totalPages - previews.length} more pages
                            </p>
                            <p className="text-xs text-muted-foreground">
                              All pages will be converted
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Conversion Footer */}
                <div className="border-t border-border p-6">
                  {isProcessing && pdfDoc && (
                    <div className="mb-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-foreground">Converting to images...</span>
                        <span className="text-sm text-muted-foreground">{Math.round(conversionProgress)}%</span>
                      </div>
                      <div className="w-full bg-secondary rounded-full h-2">
                        <div 
                          className="bg-primary h-2 rounded-full transition-all duration-300"
                          style={{ width: `${conversionProgress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between">
                    <div className="text-sm text-muted-foreground">
                      <p>
                        Converting {getPageNumbers().length} pages to {settings.format.toUpperCase()} at {settings.dpi} DPI
                      </p>
                      <p>Estimated total size: ~{estimatedSize.toFixed(1)} MB</p>
                    </div>
                    
                    <div className="flex items-center space-x-3">
                      <button
                        onClick={() => setShowSettings(!showSettings)}
                        className="px-4 py-2 text-foreground hover:bg-accent rounded transition-colors"
                      >
                        Settings
                      </button>
                      
                      <button
                        onClick={convertToImages}
                        disabled={isProcessing || !pdfDoc}
                        className="flex items-center space-x-2 px-6 py-2 bg-primary text-primary-foreground rounded hover:bg-primary/90 transition-colors disabled:opacity-50"
                      >
                        {isProcessing ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-2 border-primary-foreground border-t-transparent" />
                            <span>Converting...</span>
                          </>
                        ) : (
                          <>
                            <Download className="w-4 h-4" />
                            <span>Convert & Download</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
