import React, { useState, useEffect, useRef } from 'react';
import { Eye, Download, ZoomIn, ZoomOut, RotateCw, X } from 'lucide-react';
import { ProcessingResult } from '@shared/types';
import { formatFileSize } from '@/lib/fileGuards';
import { cn } from '@/lib/utils';
import * as pdfjsLib from 'pdfjs-dist';

interface PreviewProps {
  originalFile: File;
  result: ProcessingResult;
  isOpen: boolean;
  onClose: () => void;
  onDownload: () => void;
}

export function Preview({ originalFile, result, isOpen, onClose, onDownload }: PreviewProps) {
  const [zoom, setZoom] = useState(1);
  const [showComparison, setShowComparison] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [dragPosition, setDragPosition] = useState({ x: 0, y: 0 });
  const [originalPreview, setOriginalPreview] = useState<string | null>(null);
  const [isLoadingOriginal, setIsLoadingOriginal] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Configure PDF.js worker
  useEffect(() => {
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/build/pdf.worker.mjs',
      import.meta.url
    ).toString();
  }, []);

  // Generate preview for original PDF file
  useEffect(() => {
    if (!isOpen || !originalFile || originalFile.type !== 'application/pdf') {
      return;
    }

    const generatePDFPreview = async () => {
      setIsLoadingOriginal(true);
      try {
        const arrayBuffer = await originalFile.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        const page = await pdf.getPage(1); // Get first page
        
        const viewport = page.getViewport({ scale: 1.5 });
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        
        if (!context) throw new Error('Could not get canvas context');
        
        canvas.height = viewport.height;
        canvas.width = viewport.width;
        
        await page.render({
          canvasContext: context,
          viewport: viewport,
          canvas: canvas
        }).promise;
        
        const dataUrl = canvas.toDataURL('image/png');
        setOriginalPreview(dataUrl);
      } catch (error) {
        console.error('Failed to generate PDF preview:', error);
        setOriginalPreview(null);
      } finally {
        setIsLoadingOriginal(false);
      }
    };

    generatePDFPreview();
  }, [originalFile, isOpen]);

  if (!isOpen) return null;

  const isPDF = originalFile.type === 'application/pdf';
  const originalSrc = isPDF ? originalPreview : URL.createObjectURL(originalFile);

  const zoomIn = () => setZoom(prev => Math.min(prev * 1.5, 5));
  const zoomOut = () => setZoom(prev => Math.max(prev / 1.5, 0.25));
  const resetZoom = () => setZoom(1);

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    const rect = e.currentTarget.getBoundingClientRect();
    setDragPosition({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    
    const rect = e.currentTarget.getBoundingClientRect();
    setDragPosition({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-6xl w-full max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center space-x-4">
            <Eye className="w-5 h-5" />
            <div>
              <h3 className="font-semibold">Preview: {originalFile.name}</h3>
              <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                <span>Original: {formatFileSize(result.originalSize)}</span>
                <span>Processed: {formatFileSize(result.processedSize)}</span>
                <span className="text-green-600">
                  {result.compressionRatio.toFixed(1)}x compression
                </span>
                <span>DPI: {Math.round(result.dpiAchieved)}</span>
              </div>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            {/* View Toggle */}
            <div className="flex items-center border rounded">
              <button
                onClick={() => setShowComparison(true)}
                className={cn(
                  "px-3 py-1 text-sm",
                  showComparison ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                )}
              >
                Compare
              </button>
              <button
                onClick={() => setShowComparison(false)}
                className={cn(
                  "px-3 py-1 text-sm",
                  !showComparison ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                )}
              >
                Result Only
              </button>
            </div>
            
            {/* Zoom Controls */}
            <div className="flex items-center border rounded">
              <button
                onClick={zoomOut}
                className="p-2 hover:bg-muted"
                disabled={zoom <= 0.25}
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="px-3 py-2 text-sm border-x">
                {Math.round(zoom * 100)}%
              </span>
              <button
                onClick={zoomIn}
                className="p-2 hover:bg-muted"
                disabled={zoom >= 5}
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                onClick={resetZoom}
                className="p-2 hover:bg-muted border-l"
              >
                <RotateCw className="w-4 h-4" />
              </button>
            </div>
            
            {/* Actions */}
            <button
              onClick={onDownload}
              className="px-4 py-2 bg-primary text-primary-foreground rounded hover:bg-primary/90 transition-colors"
            >
              <Download className="w-4 h-4 inline mr-2" />
              Download
            </button>
            
            <button
              onClick={onClose}
              className="p-2 hover:bg-muted rounded transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        
        {/* Preview Content */}
        <div className="flex-1 overflow-hidden">
          {showComparison ? (
            <div className="h-full flex">
              {/* Original */}
              <div className="flex-1 border-r">
                <div className="h-8 bg-muted flex items-center justify-center text-sm font-medium">
                  Original
                </div>
                <div 
                  className="h-full overflow-auto bg-gray-100 flex items-center justify-center cursor-move"
                  onMouseDown={handleMouseDown}
                  onMouseMove={handleMouseMove}
                  onMouseUp={handleMouseUp}
                  onMouseLeave={handleMouseUp}
                >
                  {isLoadingOriginal ? (
                    <div className="flex flex-col items-center justify-center space-y-3 text-gray-500 min-h-[300px]">
                      <div className="animate-spin rounded-full h-10 w-10 border-4 border-blue-200 border-t-blue-600"></div>
                      <div className="text-center">
                        <div className="font-medium">Rendering PDF Preview...</div>
                        <div className="text-sm">Please wait while we prepare your document</div>
                      </div>
                      <div className="w-48 bg-gray-200 rounded-full h-1.5">
                        <div className="bg-blue-600 h-1.5 rounded-full animate-pulse w-1/2"></div>
                      </div>
                    </div>
                  ) : originalSrc ? (
                    <img
                      src={originalSrc}
                      alt="Original"
                      style={{ 
                        transform: `scale(${zoom})`,
                        maxWidth: 'none',
                        cursor: isDragging ? 'grabbing' : 'grab'
                      }}
                      className="transition-transform"
                      draggable={false}
                    />
                  ) : (
                    <div className="text-gray-500">
                      {isPDF ? 'Failed to render PDF' : 'Failed to load image'}
                    </div>
                  )}
                </div>
              </div>
              
              {/* Processed */}
              <div className="flex-1">
                <div className="h-8 bg-muted flex items-center justify-center text-sm font-medium">
                  Processed
                </div>
                <div 
                  className="h-full overflow-auto bg-gray-100 flex items-center justify-center cursor-move"
                  onMouseDown={handleMouseDown}
                  onMouseMove={handleMouseMove}
                  onMouseUp={handleMouseUp}
                  onMouseLeave={handleMouseUp}
                >
                  {result.preview ? (
                    <img
                      src={result.preview}
                      alt="Processed"
                      style={{ 
                        transform: `scale(${zoom})`,
                        maxWidth: 'none',
                        cursor: isDragging ? 'grabbing' : 'grab'
                      }}
                      className="transition-transform"
                      draggable={false}
                      onError={(e) => {
                        console.error('Failed to load processed preview:', e);
                      }}
                    />
                  ) : (
                    <div className="text-gray-500 flex flex-col items-center space-y-2">
                      <div className="text-lg">⚠️ Preview not available</div>
                      <div className="text-sm">Processed preview could not be generated</div>
                      <div className="text-xs text-gray-400">
                        Result preview: {result.preview ? 'exists' : 'missing'}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full">
              <div className="h-8 bg-muted flex items-center justify-center text-sm font-medium">
                Processed Result
              </div>
              <div 
                className="h-full overflow-auto bg-gray-100 flex items-center justify-center cursor-move"
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
              >
                {result.preview ? (
                  <img
                    src={result.preview}
                    alt="Processed Result"
                    style={{ 
                      transform: `scale(${zoom})`,
                      maxWidth: 'none',
                      cursor: isDragging ? 'grabbing' : 'grab'
                    }}
                    className="transition-transform"
                    draggable={false}
                    onError={(e) => {
                      console.error('Failed to load processed result preview:', e);
                    }}
                  />
                ) : (
                  <div className="text-gray-500 flex flex-col items-center space-y-2">
                    <div className="text-lg">⚠️ Preview not available</div>
                    <div className="text-sm">Processed preview could not be generated</div>
                    <div className="text-xs text-gray-400">
                      Result preview: {result.preview ? 'exists' : 'missing'}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
        
        {/* Status Bar */}
        <div className="border-t p-2 text-xs text-muted-foreground flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <span>Use mouse wheel or zoom controls to zoom</span>
            <span>Click and drag to pan when zoomed</span>
          </div>
          <div className="flex items-center space-x-4">
            <span>Original DPI: ~{Math.round(result.originalSize / 1024)} (estimated)</span>
            <span>Target DPI: {Math.round(result.dpiAchieved)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
