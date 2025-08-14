import React, { useState, useRef, useEffect } from 'react';
import {
  RotateCw,
  Crop,
  Download,
  X,
  ZoomIn,
  ZoomOut,
  Square,
  RotateCcw,
  Save,
  Undo,
  Maximize2,
  Monitor,
  Eye,
  Type,
  ImageIcon,
  Hash,
  Droplets
} from 'lucide-react';
import { cn } from '@/lib/utils';
import * as pdfjsLib from 'pdfjs-dist';

interface PDFEditorProps {
  file: File;
  isOpen: boolean;
  onClose: () => void;
  onSave: (editedFile: Blob) => void;
}

interface CropArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface TextOverlay {
  id: string;
  x: number;
  y: number;
  text: string;
  fontSize: number;
  color: string;
  fontFamily: string;
  pageNumber: number;
}

interface ImageOverlay {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  imageData: string;
  pageNumber: number;
}

interface WatermarkOptions {
  text: string;
  opacity: number;
  fontSize: number;
  color: string;
  position: 'center' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
}

interface PageNumberOptions {
  enabled: boolean;
  position: 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';
  fontSize: number;
  color: string;
  format: 'number' | 'pageXofY';
}

export function PDFEditor({ file, isOpen, onClose, onSave }: PDFEditorProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [rotationMode, setRotationMode] = useState<'current' | 'all'>('current'); // New rotation mode
  const [pageRotations, setPageRotations] = useState<Record<number, number>>({}); // Per-page rotations
  const [isLoadingPreview, setIsLoadingPreview] = useState(true); // Start as loading
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [cropMode, setCropMode] = useState(false);
  const [cropArea, setCropArea] = useState<CropArea | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [viewMode, setViewMode] = useState<'fitWidth' | 'fitHeight' | 'actualSize'>('fitWidth');

  // New editing features state
  const [textOverlays, setTextOverlays] = useState<TextOverlay[]>([]);
  const [imageOverlays, setImageOverlays] = useState<ImageOverlay[]>([]);
  const [watermark, setWatermark] = useState<WatermarkOptions>({
    text: '',
    opacity: 0.3,
    fontSize: 48,
    color: '#999999',
    position: 'center'
  });
  const [pageNumbers, setPageNumbers] = useState<PageNumberOptions>({
    enabled: false,
    position: 'bottom-center',
    fontSize: 12,
    color: '#000000',
    format: 'number'
  });
  const [editMode, setEditMode] = useState<'none' | 'text' | 'image' | 'watermark' | 'pageNumber'>('none');
  const [showWatermarkDialog, setShowWatermarkDialog] = useState(false);
  const [showPageNumberDialog, setShowPageNumberDialog] = useState(false);
  const [showTextDialog, setShowTextDialog] = useState(false);
  const [textDialogPosition, setTextDialogPosition] = useState({ x: 0, y: 0 });
  const [editingText, setEditingText] = useState<TextOverlay | null>(null);
  const [draggingOverlay, setDraggingOverlay] = useState<{ type: 'text' | 'image'; id: string; offset: { x: number; y: number } } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const pdfDocRef = useRef<any>(null);

  // Configure PDF.js worker
  useEffect(() => {
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/build/pdf.worker.mjs',
      import.meta.url
    ).toString();
  }, []);

  // Reset loading state when modal opens
  useEffect(() => {
    if (isOpen && file) {
      setIsLoadingPreview(true);
    }
  }, [isOpen, file]);

  // Load PDF and generate preview
  useEffect(() => {
    if (!isOpen || !file) return;

    const loadPDF = async () => {
      try {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        pdfDocRef.current = pdf;
        setTotalPages(pdf.numPages);
        await renderPage(pdf, currentPage, true); // Show loading for initial PDF load
      } catch (error) {
        console.error('Failed to load PDF:', error);
        setIsLoadingPreview(false); // Only set false on error
      }
    };

    loadPDF();
  }, [file, isOpen]);

  useEffect(() => {
    if (pdfDocRef.current) {
      renderPage(pdfDocRef.current, currentPage, false); // No loading for smooth transitions
    }
  }, [currentPage, zoom, rotation, pageRotations, viewMode]);

  // Clean up dialogs when changing pages
  useEffect(() => {
    setShowTextDialog(false);
    setShowWatermarkDialog(false);
    setShowPageNumberDialog(false);
    setEditMode('none');
  }, [currentPage]);

  // Force initial render after PDF loads (only once, no loading indicator)
  useEffect(() => {
    if (pdfDocRef.current) {
      // Small delay to ensure canvas is ready
      setTimeout(() => {
        renderPage(pdfDocRef.current, currentPage, false); // No loading for backup render
      }, 100);
    }
  }, [pdfDocRef.current]);

  // Keyboard shortcuts for better navigation
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent shortcuts when typing in inputs
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      switch (e.key) {
        case 'ArrowLeft':
          e.preventDefault();
          if (currentPage > 1) {
            // Close text dialog when navigating
            setShowTextDialog(false);
            setCurrentPage(prev => prev - 1);
          }
          break;
        case 'ArrowRight':
          e.preventDefault();
          if (currentPage < totalPages) {
            // Close text dialog when navigating
            setShowTextDialog(false);
            setCurrentPage(prev => prev + 1);
          }
          break;
        case '=':
        case '+':
          e.preventDefault();
          setZoom(prev => Math.min(prev * 1.2, 3));
          break;
        case '-':
          e.preventDefault();
          setZoom(prev => Math.max(prev / 1.2, 0.5));
          break;
        case '1':
          e.preventDefault();
          setViewMode('fitWidth');
          break;
        case '2':
          e.preventDefault();
          setViewMode('fitHeight');
          break;
        case '3':
          e.preventDefault();
          setViewMode('actualSize');
          break;
        case 'r':
          e.preventDefault();
          handleRotateClockwise();
          break;
        case 'Escape':
          e.preventDefault();
          if (cropMode) {
            setCropMode(false);
            setCropArea(null);
          } else {
            onClose();
          }
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, currentPage, totalPages, cropMode, onClose]);

  const renderPage = async (pdf: any, pageNum: number, showLoading = false) => {
    if (showLoading) {
      setIsLoadingPreview(true);
    }

    try {
      const page = await pdf.getPage(pageNum);
      const canvas = canvasRef.current;
      if (!canvas) {
        if (showLoading) setIsLoadingPreview(false);
        return;
      }

      const context = canvas.getContext('2d');
      if (!context) {
        if (showLoading) setIsLoadingPreview(false);
        return;
      }

      // Clear canvas first
      context.clearRect(0, 0, canvas.width, canvas.height);

      // Get rotation for this specific page
      const pageRotation = rotationMode === 'all' ? rotation : (pageRotations[pageNum] || 0);

      const viewport = page.getViewport({
        scale: zoom * 1.5,
        rotation: pageRotation
      });

      canvas.height = viewport.height;
      canvas.width = viewport.width;

      // Render the page
      await page.render({
        canvasContext: context,
        viewport: viewport
      }).promise;

      // Add overlays after PDF rendering
      renderOverlays(context, viewport, pageNum);

      // Convert canvas to blob URL for preview
      canvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          if (previewUrl) URL.revokeObjectURL(previewUrl);
          setPreviewUrl(url);
        }
        if (showLoading) setIsLoadingPreview(false);
      });
    } catch (error) {
      console.error('Failed to render page:', error);
      if (showLoading) setIsLoadingPreview(false);
    }
  };

  // Async version for saving - waits for all images to load
  const renderOverlaysAsync = async (context: CanvasRenderingContext2D, viewport: any, pageNum: number) => {
    // Filter overlays for the current page only
    const currentPageImageOverlays = imageOverlays.filter(overlay => overlay.pageNumber === pageNum);
    const currentPageTextOverlays = textOverlays.filter(overlay => overlay.pageNumber === pageNum);

    // Load all images first
    const imagePromises = currentPageImageOverlays.map(imageOverlay => {
      return new Promise<void>((resolve) => {
        const img = new Image();
        img.onload = () => {
          context.save();
          context.drawImage(img, imageOverlay.x, imageOverlay.y, imageOverlay.width, imageOverlay.height);
          context.restore();
          resolve();
        };
        img.onerror = () => resolve(); // Skip failed images
        img.src = imageOverlay.imageData;
      });
    });

    // Wait for all images to load and render
    await Promise.all(imagePromises);

    // Render text overlays
    currentPageTextOverlays.forEach(textOverlay => {
      context.save();
      context.font = `${textOverlay.fontSize}px ${textOverlay.fontFamily}`;
      context.fillStyle = textOverlay.color;
      context.fillText(textOverlay.text, textOverlay.x, textOverlay.y);
      context.restore();
    });

    // Render watermark if enabled
    if (watermark.text) {
      context.save();
      context.globalAlpha = watermark.opacity;
      context.font = `${watermark.fontSize}px Arial`;
      context.fillStyle = watermark.color;

      let x, y;
      switch (watermark.position) {
        case 'top-left':
          x = 50;
          y = 50;
          break;
        case 'top-right':
          x = viewport.width - 200;
          y = 50;
          break;
        case 'bottom-left':
          x = 50;
          y = viewport.height - 50;
          break;
        case 'bottom-right':
          x = viewport.width - 200;
          y = viewport.height - 50;
          break;
        case 'center':
        default:
          x = viewport.width / 2 - 100;
          y = viewport.height / 2;
          break;
      }
      context.fillText(watermark.text, x, y);
      context.restore();
    }

    // Render page numbers if enabled
    if (pageNumbers.enabled) {
      context.save();
      context.font = `${pageNumbers.fontSize}px Arial`;
      context.fillStyle = pageNumbers.color;

      const pageText = pageNumbers.format === 'pageXofY' 
        ? `Page ${pageNum} of ${totalPages}`
        : pageNum.toString();

      let x, y;
      switch (pageNumbers.position) {
        case 'top-left':
          x = 20;
          y = 30;
          break;
        case 'top-center':
          x = viewport.width / 2 - 30;
          y = 30;
          break;
        case 'top-right':
          x = viewport.width - 60;
          y = 30;
          break;
        case 'bottom-left':
          x = 20;
          y = viewport.height - 20;
          break;
        case 'bottom-center':
          x = viewport.width / 2 - 30;
          y = viewport.height - 20;
          break;
        case 'bottom-right':
        default:
          x = viewport.width - 60;
          y = viewport.height - 20;
          break;
      }
      context.fillText(pageText, x, y);
      context.restore();
    }
  };

  const renderOverlays = (context: CanvasRenderingContext2D, viewport: any, pageNum: number) => {
    // Filter overlays for the current page only
    const currentPageImageOverlays = imageOverlays.filter(overlay => overlay.pageNumber === pageNum);
    const currentPageTextOverlays = textOverlays.filter(overlay => overlay.pageNumber === pageNum);

    // Render image overlays first (behind text) - skip the one being dragged
    currentPageImageOverlays.forEach(imageOverlay => {
      // Skip rendering on canvas if this image is currently being dragged
      if (draggingOverlay?.type === 'image' && draggingOverlay.id === imageOverlay.id) {
        return;
      }
      const img = new Image();
      img.onload = () => {
        context.save();
        context.drawImage(img, imageOverlay.x, imageOverlay.y, imageOverlay.width, imageOverlay.height);
        context.restore();
      };
      img.src = imageOverlay.imageData;
    });

    // Render text overlays (skip the one being dragged to avoid duplication)
    currentPageTextOverlays.forEach(textOverlay => {
      // Skip rendering on canvas if this text is currently being dragged
      if (draggingOverlay?.type === 'text' && draggingOverlay.id === textOverlay.id) {
        return;
      }
      context.save();
      context.font = `${textOverlay.fontSize}px ${textOverlay.fontFamily}`;
      context.fillStyle = textOverlay.color;
      context.fillText(textOverlay.text, textOverlay.x, textOverlay.y);
      context.restore();
    });

    // Render watermark if enabled
    if (watermark.text) {
      context.save();
      context.globalAlpha = watermark.opacity;
      context.font = `${watermark.fontSize}px Arial`;
      context.fillStyle = watermark.color;
      context.textAlign = 'center';
      context.textBaseline = 'middle';

      let x = viewport.width / 2;
      let y = viewport.height / 2;

      switch (watermark.position) {
        case 'top-left':
          x = 50;
          y = 50;
          context.textAlign = 'left';
          context.textBaseline = 'top';
          break;
        case 'top-right':
          x = viewport.width - 50;
          y = 50;
          context.textAlign = 'right';
          context.textBaseline = 'top';
          break;
        case 'bottom-left':
          x = 50;
          y = viewport.height - 50;
          context.textAlign = 'left';
          context.textBaseline = 'bottom';
          break;
        case 'bottom-right':
          x = viewport.width - 50;
          y = viewport.height - 50;
          context.textAlign = 'right';
          context.textBaseline = 'bottom';
          break;
        case 'center':
        default:
          // Already set above
          break;
      }

      context.fillText(watermark.text, x, y);
      context.restore();
    }

    // Render page numbers if enabled
    if (pageNumbers.enabled) {
      context.save();
      context.font = `${pageNumbers.fontSize}px Arial`;
      context.fillStyle = pageNumbers.color;

      let pageText = '';
      if (pageNumbers.format === 'pageXofY') {
        pageText = `Page ${pageNum} of ${totalPages}`;
      } else {
        pageText = pageNum.toString();
      }

      let x = viewport.width / 2;
      let y = 30;

      switch (pageNumbers.position) {
        case 'top-left':
          x = 30;
          y = 30;
          context.textAlign = 'left';
          context.textBaseline = 'top';
          break;
        case 'top-center':
          x = viewport.width / 2;
          y = 30;
          context.textAlign = 'center';
          context.textBaseline = 'top';
          break;
        case 'top-right':
          x = viewport.width - 30;
          y = 30;
          context.textAlign = 'right';
          context.textBaseline = 'top';
          break;
        case 'bottom-left':
          x = 30;
          y = viewport.height - 30;
          context.textAlign = 'left';
          context.textBaseline = 'bottom';
          break;
        case 'bottom-center':
          x = viewport.width / 2;
          y = viewport.height - 30;
          context.textAlign = 'center';
          context.textBaseline = 'bottom';
          break;
        case 'bottom-right':
          x = viewport.width - 30;
          y = viewport.height - 30;
          context.textAlign = 'right';
          context.textBaseline = 'bottom';
          break;
      }

      context.fillText(pageText, x, y);
      context.restore();
    }
  };

  const handleRotateClockwise = () => {
    if (rotationMode === 'all') {
      setRotation(prev => (prev + 90) % 360);
    } else {
      setPageRotations(prev => ({
        ...prev,
        [currentPage]: ((prev[currentPage] || 0) + 90) % 360
      }));
    }
  };

  const handleRotateCounterClockwise = () => {
    if (rotationMode === 'all') {
      setRotation(prev => (prev - 90 + 360) % 360);
    } else {
      setPageRotations(prev => ({
        ...prev,
        [currentPage]: ((prev[currentPage] || 0) - 90 + 360) % 360
      }));
    }
  };

  const handleZoomIn = () => {
    setZoom(prev => Math.min(prev * 1.2, 3));
  };

  const handleZoomOut = () => {
    setZoom(prev => Math.max(prev / 1.2, 0.5));
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(prev => prev + 1);
      // Page changes will be handled by the useEffect above
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(prev => prev - 1);
      // Page changes will be handled by the useEffect above
    }
  };

  const handleCanvasClick = (e: React.MouseEvent) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;

    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (editMode === 'text') {
      setTextDialogPosition({ x, y });
      setShowTextDialog(true);
      setEditMode('none');
    }
  };

  const handleCropStart = (e: React.MouseEvent) => {
    if (!cropMode) return;

    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;

    setIsDragging(true);
    setDragStart({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    });
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (cropMode) {
      handleCropStart(e);
    } else if (editMode === 'text') {
      handleCanvasClick(e);
    }
  };

  const handleContainerMouseMove = (e: React.MouseEvent) => {
    if (draggingOverlay) {
      handleOverlayMouseMove(e);
    } else {
      handleCropMove(e);
    }
  };

  const handleContainerMouseUp = () => {
    if (draggingOverlay) {
      handleOverlayMouseUp();
    } else {
      handleCropEnd();
    }
  };

  const handleWatermarkSetup = () => {
    setShowWatermarkDialog(true);
  };

  const handlePageNumbersSetup = () => {
    setShowPageNumberDialog(true);
  };

  const applyWatermark = (text: string) => {
    setWatermark(prev => ({ ...prev, text }));
    setShowWatermarkDialog(false);
    // Force immediate re-render
    forceRerender();
  };

  const applyPageNumbers = (enabled: boolean, position: PageNumberOptions['position'], format: PageNumberOptions['format']) => {
    setPageNumbers(prev => ({ ...prev, enabled, position, format }));
    setShowPageNumberDialog(false);
    // Force immediate re-render
    forceRerender();
  };

  const handleImageAdd = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
          const imageData = event.target?.result as string;
          const newImage: ImageOverlay = {
            id: Date.now().toString(),
            x: 100,
            y: 100,
            width: 200,
            height: 150,
            imageData,
            pageNumber: currentPage
          };
          setImageOverlays(prev => [...prev, newImage]);
          // Force immediate re-render
          forceRerender();
        };
        reader.readAsDataURL(file);
      }
    };
    input.click();
  };

  const removeTextOverlay = (id: string) => {
    setTextOverlays(prev => prev.filter(t => t.id !== id));
    // Re-render page without the removed text
    forceRerender();
  };

  const clearWatermark = () => {
    setWatermark(prev => ({ ...prev, text: '' }));
    // Re-render page without watermark
    forceRerender();
  };

  const clearPageNumbers = () => {
    setPageNumbers(prev => ({ ...prev, enabled: false }));
    // Re-render page without page numbers
    forceRerender();
  };

  const removeImageOverlay = (id: string) => {
    setImageOverlays(prev => prev.filter(img => img.id !== id));
    // Re-render page without the removed image
    forceRerender();
  };

  const addTextOverlayWithOptions = (text: string, fontSize: number, color: string, fontFamily: string) => {
    if (text && text.trim()) {
      const newText: TextOverlay = {
        id: Date.now().toString(),
        x: textDialogPosition.x,
        y: textDialogPosition.y,
        text: text.trim(),
        fontSize: fontSize || 16,
        color: color || '#000000',
        fontFamily: fontFamily || 'Arial',
        pageNumber: currentPage
      };
      setTextOverlays(prev => [...prev, newText]);
      // Force immediate re-render
      forceRerender();
    }
    setShowTextDialog(false);
  };

  const forceRerender = () => {
    if (pdfDocRef.current) {
      // Use requestAnimationFrame for better performance
      requestAnimationFrame(() => {
        renderPage(pdfDocRef.current, currentPage);
      });
    }
  };

  const handleOverlayMouseDown = (e: React.MouseEvent, type: 'text' | 'image', id: string) => {
    e.stopPropagation();
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;

    const overlay = type === 'text'
      ? textOverlays.find(t => t.id === id)
      : imageOverlays.find(img => img.id === id);

    if (!overlay) return;

    const offsetX = e.clientX - rect.left - overlay.x;
    const offsetY = e.clientY - rect.top - overlay.y;

    setDraggingOverlay({
      type,
      id,
      offset: { x: offsetX, y: offsetY }
    });
  };

  const handleOverlayMouseMove = (e: React.MouseEvent) => {
    if (!draggingOverlay) return;

    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;

    const newX = e.clientX - rect.left - draggingOverlay.offset.x;
    const newY = e.clientY - rect.top - draggingOverlay.offset.y;

    if (draggingOverlay.type === 'text') {
      setTextOverlays(prev => prev.map(text =>
        text.id === draggingOverlay.id
          ? { ...text, x: Math.max(0, newX), y: Math.max(0, newY) }
          : text
      ));
    } else {
      setImageOverlays(prev => prev.map(img =>
        img.id === draggingOverlay.id
          ? { ...img, x: Math.max(0, newX), y: Math.max(0, newY) }
          : img
      ));
    }

    // Force immediate re-render during drag
    forceRerender();
  };

  const handleOverlayMouseUp = () => {
    setDraggingOverlay(null);
  };

  const handleCropMove = (e: React.MouseEvent) => {
    if (!isDragging || !cropMode) return;

    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;

    const currentX = e.clientX - rect.left;
    const currentY = e.clientY - rect.top;

    setCropArea({
      x: Math.min(dragStart.x, currentX),
      y: Math.min(dragStart.y, currentY),
      width: Math.abs(currentX - dragStart.x),
      height: Math.abs(currentY - dragStart.y)
    });
  };

  const handleCropEnd = () => {
    setIsDragging(false);
  };

  const applyCrop = () => {
    if (!cropArea || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    if (!context) return;

    // Create new canvas with cropped dimensions
    const croppedCanvas = document.createElement('canvas');
    const croppedContext = croppedCanvas.getContext('2d');
    if (!croppedContext) return;

    croppedCanvas.width = cropArea.width;
    croppedCanvas.height = cropArea.height;

    // Draw cropped portion
    croppedContext.drawImage(
      canvas,
      cropArea.x, cropArea.y, cropArea.width, cropArea.height,
      0, 0, cropArea.width, cropArea.height
    );

    // Update main canvas
    canvas.width = cropArea.width;
    canvas.height = cropArea.height;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(croppedCanvas, 0, 0);

    // Reset crop mode and area
    setCropMode(false);
    setCropArea(null);
  };

  const handleSave = async () => {
    if (!pdfDocRef.current) return;

    setIsSaving(true);
    try {
      // Import PDF-lib for creating new PDFs
      const { PDFDocument } = await import('pdf-lib');
      const pdfDoc = await PDFDocument.create();

      // Process each page
      for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
        // Create a temporary canvas for this page
        const tempCanvas = document.createElement('canvas');
        const tempContext = tempCanvas.getContext('2d');
        if (!tempContext) continue;

        // Get the page and render it with proper rotation
        const page = await pdfDocRef.current.getPage(pageNum);
        // Apply the same rotation logic as renderPage
        const pageRotation = rotationMode === 'all' ? rotation : (pageRotations[pageNum] || 0);
        const viewport = page.getViewport({ scale: 1.5, rotation: pageRotation });

        tempCanvas.width = viewport.width;
        tempCanvas.height = viewport.height;

        // Render the PDF page
        await page.render({
          canvasContext: tempContext,
          viewport: viewport
        }).promise;

        // Add overlays for this page (wait for images to load)
        await renderOverlaysAsync(tempContext, viewport, pageNum);

        // Convert canvas to image and add to PDF
        const imageDataUrl = tempCanvas.toDataURL('image/png');
        const imageBytes = await fetch(imageDataUrl).then(res => res.arrayBuffer());
        const image = await pdfDoc.embedPng(imageBytes);

        const pdfPage = pdfDoc.addPage([viewport.width, viewport.height]);
        pdfPage.drawImage(image, {
          x: 0,
          y: 0,
          width: viewport.width,
          height: viewport.height,
        });
      }

      // Generate the PDF
      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      onSave(blob);

    } catch (error) {
      console.error('Error saving PDF:', error);
      // Fallback to current page only
      if (canvasRef.current) {
        canvasRef.current.toBlob((blob) => {
          if (blob) {
            onSave(blob);
          }
        }, 'image/png');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const resetEdits = () => {
    setRotation(0);
    setPageRotations({});
    setZoom(1);
    setCropMode(false);
    setCropArea(null);
    setCurrentPage(1);
    setTextOverlays([]);
    setImageOverlays([]);
    setWatermark({
      text: '',
      opacity: 0.3,
      fontSize: 48,
      color: '#999999',
      position: 'center'
    });
    setPageNumbers({
      enabled: false,
      position: 'bottom-center',
      fontSize: 12,
      color: '#000000',
      format: 'number'
    });
    setEditMode('none');
    setShowWatermarkDialog(false);
    setShowPageNumberDialog(false);
    setShowTextDialog(false);
    setEditingText(null);
    setDraggingOverlay(null);
    setIsSaving(false);
    if (pdfDocRef.current) {
      renderPage(pdfDocRef.current, 1);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-background border border-border rounded-lg max-w-6xl w-full max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          <div className="flex items-center space-x-4">
            <div className="bg-blue-100 dark:bg-blue-900 p-2 rounded-lg">
              <Crop className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">Edit PDF: {file.name}</h3>
              <p className="text-sm text-muted-foreground">
                Page {currentPage} of {totalPages} | Zoom: {Math.round(zoom * 100)}% | Rotation: {rotationMode === 'all' ? rotation : (pageRotations[currentPage] || 0)}° ({rotationMode}) | View: {
                  viewMode === 'fitWidth' ? 'Fit Width' :
                    viewMode === 'fitHeight' ? 'Fit Height' : 'Actual Size (Scrollable)'
                }
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 hover:bg-muted rounded transition-colors"
          >
            <X className="w-5 h-5 text-foreground" />
          </button>
        </div>

        {/* Toolbar */}
        <div className="flex items-center justify-between p-4 border-b border-border bg-muted/50">
          {/* Page Navigation */}
          <div className="flex items-center flex-nowrap space-x-2">
            <button
              onClick={handlePrevPage}
              disabled={currentPage <= 1}
              className="min-w-[80px] px-3 py-1 bg-background border border-border rounded hover:bg-muted disabled:opacity-50 text-foreground"
            >
              Previous
            </button>
            <span className="min-w-[60px] text-center px-2 py-1 bg-background border border-border rounded text-foreground">
              {currentPage} / {totalPages}
            </span>
            <button
              onClick={handleNextPage}
              disabled={currentPage >= totalPages}
              className="min-w-[80px] px-3 py-1 bg-background border border-border rounded hover:bg-muted disabled:opacity-50 text-foreground"
            >
              Next
            </button>
          </div>


          {/* Edit Tools */}
          <div className="flex items-center space-x-2">
            {/* Zoom Controls */}
            <div className="flex items-center border border-border rounded bg-background">
              <button
                onClick={handleZoomOut}
                className="p-2 hover:bg-muted text-foreground"
                disabled={zoom <= 0.5}
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="px-3 py-2 text-sm border-x border-border text-foreground">
                {Math.round(zoom * 100)}%
              </span>
              <button
                onClick={handleZoomIn}
                className="p-2 hover:bg-muted text-foreground"
                disabled={zoom >= 3}
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </div>

            {/* View Mode Controls */}
            <div className="flex items-center border border-border rounded bg-background">
              <button
                onClick={() => setViewMode('fitWidth')}
                className={cn(
                  "p-2 transition-colors",
                  viewMode === 'fitWidth' ? "bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-400" : "hover:bg-muted text-foreground"
                )}
                title="Fit Width"
              >
                <Monitor className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('fitHeight')}
                className={cn(
                  "p-2 transition-colors border-x border-border",
                  viewMode === 'fitHeight' ? "bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-400" : "hover:bg-muted text-foreground"
                )}
                title="Fit Height"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('actualSize')}
                className={cn(
                  "p-2 transition-colors",
                  viewMode === 'actualSize' ? "bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-400" : "hover:bg-muted text-foreground"
                )}
                title="Actual Size (Scrollable)"
              >
                <Eye className="w-4 h-4" />
              </button>
            </div>

            {/* Rotation Controls */}
            <button
              onClick={handleRotateCounterClockwise}
              className="p-2 bg-background border border-border rounded hover:bg-muted text-foreground"
              title="Rotate Counter-Clockwise"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={handleRotateClockwise}
              className="p-2 bg-background border border-border rounded hover:bg-muted text-foreground"
              title="Rotate Clockwise"
            >
              <RotateCw className="w-4 h-4" />
            </button>

            {/* Rotation Mode Selector */}
            <select
              value={rotationMode}
              onChange={(e) => setRotationMode(e.target.value as 'current' | 'all')}
              className="px-2 py-1 text-xs border border-border rounded bg-background hover:bg-muted focus:outline-none focus:ring-2 focus:ring-blue-500 text-foreground"
              title="Rotation Mode"
            >
              <option value="current">Current Page</option>
              <option value="all">All Pages</option>
            </select>

            {/* Crop Tool */}
            <button
              onClick={() => setCropMode(!cropMode)}
              className={cn(
                "p-2 border border-border rounded transition-colors",
                cropMode
                  ? "bg-blue-500 text-white"
                  : "bg-background hover:bg-muted text-foreground"
              )}
              title="Crop Tool"
            >
              <Square className="w-4 h-4" />
            </button>

            {cropArea && (
              <button
                onClick={applyCrop}
                className="px-3 py-2 bg-green-500 text-white rounded hover:bg-green-600"
              >
                Apply Crop
              </button>
            )}

            {/* Text Tool */}
            <button
              onClick={() => setEditMode(editMode === 'text' ? 'none' : 'text')}
              className={cn(
                "p-2 border border-border rounded transition-colors",
                editMode === 'text'
                  ? "bg-blue-500 text-white"
                  : "bg-background hover:bg-muted text-foreground"
              )}
              title="Add Text"
            >
              <Type className="w-4 h-4" />
            </button>

            {/* Image Tool */}
            <button
              onClick={handleImageAdd}
              className={cn(
                "p-2 border border-border rounded transition-colors",
                imageOverlays.length > 0
                  ? "bg-blue-500 text-white"
                  : "bg-background hover:bg-muted text-foreground"
              )}
              title="Add Image"
            >
              <ImageIcon className="w-4 h-4" />
            </button>

            {/* Watermark Tool */}
            <button
              onClick={handleWatermarkSetup}
              className={cn(
                "p-2 border border-border rounded transition-colors",
                watermark.text
                  ? "bg-blue-500 text-white"
                  : "bg-background hover:bg-muted text-foreground"
              )}
              title="Add Watermark"
            >
              <Droplets className="w-4 h-4" />
            </button>

            {/* Page Numbers Tool */}
            <button
              onClick={handlePageNumbersSetup}
              className={cn(
                "p-2 border border-border rounded transition-colors",
                pageNumbers.enabled
                  ? "bg-blue-500 text-white"
                  : "bg-background hover:bg-muted text-foreground"
              )}
              title="Add Page Numbers"
            >
              <Hash className="w-4 h-4" />
            </button>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center space-x-2">
            <button
              onClick={resetEdits}
              className="px-4 py-2 bg-muted-foreground text-muted rounded hover:bg-muted-foreground/80 transition-colors"
            >
              <Undo className="w-4 h-4 inline mr-2" />
              Reset
            </button>
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSaving ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent inline mr-2" />
                  Saving PDF...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 inline mr-2" />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </div>

        {/* Editor Canvas */}
        <div className="flex-1 overflow-y-auto">
          <div
            ref={containerRef}
            className={cn(
              "h-full bg-muted/30 relative scroll-smooth",
              viewMode === 'actualSize'
                ? "overflow-auto p-4"
                : "overflow-auto flex items-center justify-center"
            )}
            style={{
              scrollbarWidth: 'thin',
              scrollbarColor: '#cbd5e1 #f1f5f9'
            }}
            onMouseDown={handleMouseDown}
            onMouseMove={handleContainerMouseMove}
            onMouseUp={handleContainerMouseUp}
            onMouseLeave={handleContainerMouseUp}
          >
            {isLoadingPreview ? (
              <div className="flex flex-col items-center justify-center space-y-4 text-muted-foreground min-h-[400px]">
                <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-200 border-t-blue-600"></div>
                <div className="text-center">
                  <div className="text-lg font-medium">Loading PDF...</div>
                  <div className="text-sm">Preparing page {currentPage} of {totalPages}</div>
                </div>
                <div className="w-64 bg-muted rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${(currentPage / totalPages) * 100}%` }}
                  />
                </div>
              </div>
            ) : (
              <div className={cn(
                "relative",
                viewMode === 'actualSize' ? "inline-block" : ""
              )}>
                <canvas
                  ref={canvasRef}
                  className={cn(
                    "border shadow-lg",
                    viewMode === 'fitWidth' && "max-w-full h-auto",
                    viewMode === 'fitHeight' && "w-auto max-h-full",
                    viewMode === 'actualSize' && "block"
                  )}
                  style={{
                    cursor: cropMode ? 'crosshair' : 'default',
                    ...(viewMode === 'actualSize' && {
                      width: 'auto',
                      height: 'auto',
                      maxWidth: 'none',
                      maxHeight: 'none'
                    })
                  }}
                />

                {/* Crop Overlay */}
                {cropMode && cropArea && (
                  <div
                    className="absolute border-2 border-blue-500 bg-blue-500/20"
                    style={{
                      left: cropArea.x,
                      top: cropArea.y,
                      width: cropArea.width,
                      height: cropArea.height,
                      pointerEvents: 'none'
                    }}
                  />
                )}

                {/* Text Overlays - Only show for current page */}
                {textOverlays.filter(overlay => overlay.pageNumber === currentPage).map((textOverlay) => (
                  <div
                    key={textOverlay.id}
                    className="absolute border border-blue-400 bg-blue-100/50 rounded p-1 group cursor-move select-none"
                    style={{
                      left: textOverlay.x,
                      top: textOverlay.y,
                      fontSize: textOverlay.fontSize,
                      color: textOverlay.color,
                      fontFamily: textOverlay.fontFamily,
                      zIndex: draggingOverlay?.id === textOverlay.id ? 1000 : 10
                    }}
                    onMouseDown={(e) => handleOverlayMouseDown(e, 'text', textOverlay.id)}
                  >
                    <span>{textOverlay.text}</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        removeTextOverlay(textOverlay.id);
                      }}
                      className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      ×
                    </button>
                  </div>
                ))}

                {/* Image Overlays - Only show for current page */}
                {imageOverlays.filter(overlay => overlay.pageNumber === currentPage).map((imageOverlay) => (
                  <div
                    key={imageOverlay.id}
                    className="absolute border border-green-400 bg-green-100/50 rounded group cursor-move select-none"
                    style={{
                      left: imageOverlay.x,
                      top: imageOverlay.y,
                      width: imageOverlay.width,
                      height: imageOverlay.height,
                      zIndex: draggingOverlay?.id === imageOverlay.id ? 1000 : 10
                    }}
                    onMouseDown={(e) => handleOverlayMouseDown(e, 'image', imageOverlay.id)}
                  >
                    <img
                      src={imageOverlay.imageData}
                      alt="Overlay"
                      className="w-full h-full object-cover rounded opacity-75 pointer-events-none"
                    />
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        removeImageOverlay(imageOverlay.id);
                      }}
                      className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Status Bar */}
        <div className="border-t border-border p-2 text-xs text-muted-foreground flex items-center justify-between bg-muted/50">
          <div className="flex items-center space-x-4">
            {cropMode && <span className="text-blue-600 font-medium">Crop Mode: Click and drag to select area (ESC to exit)</span>}
            {editMode === 'text' && <span className="text-blue-600 font-medium">Text Mode: Click on the page to add text</span>}
            {!cropMode && editMode === 'none' && (
              <div className="flex items-center space-x-4">
                <span>Use the tools above to edit your PDF. Changes apply to the current page.</span>
                <span className="text-muted-foreground">|</span>
                <span>Shortcuts: ←→ pages, +/- zoom, 1/2/3 view modes, R rotate, ESC close</span>
              </div>
            )}
          </div>
          <div className="flex items-center space-x-4">
            {textOverlays.filter(overlay => overlay.pageNumber === currentPage).length > 0 && (
              <span className="text-blue-600">
                {textOverlays.filter(overlay => overlay.pageNumber === currentPage).length} text overlay{textOverlays.filter(overlay => overlay.pageNumber === currentPage).length > 1 ? 's' : ''} (page {currentPage})
              </span>
            )}
            {imageOverlays.filter(overlay => overlay.pageNumber === currentPage).length > 0 && (
              <span className="text-green-600">
                {imageOverlays.filter(overlay => overlay.pageNumber === currentPage).length} image overlay{imageOverlays.filter(overlay => overlay.pageNumber === currentPage).length > 1 ? 's' : ''} (page {currentPage})
              </span>
            )}
            {watermark.text && (
              <span className="text-orange-600">
                Watermark: "{watermark.text}"
                <button
                  onClick={clearWatermark}
                  className="ml-1 text-red-500 hover:text-red-700"
                  title="Remove watermark"
                >
                  ×
                </button>
              </span>
            )}
            {pageNumbers.enabled && (
              <span className="text-purple-600">
                Page numbers enabled
                <button
                  onClick={clearPageNumbers}
                  className="ml-1 text-red-500 hover:text-red-700"
                  title="Remove page numbers"
                >
                  ×
                </button>
              </span>
            )}
            <span>File: {file.name}</span>
            <span>Size: {(file.size / 1024 / 1024).toFixed(2)} MB</span>
          </div>
        </div>

        {/* Watermark Dialog */}
        {showWatermarkDialog && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60]">
            <div className="bg-background border border-border rounded-lg p-6 max-w-md w-full mx-4">
              <h3 className="text-lg font-semibold mb-4 text-foreground">Add Watermark</h3>
              <form onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.target as HTMLFormElement);
                const text = formData.get('watermarkText') as string;
                if (text.trim()) {
                  applyWatermark(text.trim());
                }
              }}>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1 text-foreground">Watermark Text</label>
                    <input
                      name="watermarkText"
                      type="text"
                      defaultValue={watermark.text}
                      placeholder="Enter watermark text..."
                      className="w-full border border-border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-background text-foreground"
                      autoFocus
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1 text-foreground">Position</label>
                    <select
                      name="position"
                      defaultValue={watermark.position}
                      className="w-full border border-border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-background text-foreground"
                      onChange={(e) => {
                        setWatermark(prev => ({ ...prev, position: e.target.value as any }));
                      }}
                    >
                      <option value="center">Center</option>
                      <option value="top-left">Top Left</option>
                      <option value="top-right">Top Right</option>
                      <option value="bottom-left">Bottom Left</option>
                      <option value="bottom-right">Bottom Right</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1 text-foreground">Opacity ({watermark.opacity})</label>
                    <input
                      type="range"
                      min="0.1"
                      max="1"
                      step="0.1"
                      defaultValue={watermark.opacity}
                      className="w-full"
                      onChange={(e) => {
                        setWatermark(prev => ({ ...prev, opacity: parseFloat(e.target.value) }));
                      }}
                    />
                  </div>
                </div>
                <div className="flex justify-end space-x-3 mt-6">
                  <button
                    type="button"
                    onClick={() => setShowWatermarkDialog(false)}
                    className="px-4 py-2 text-muted-foreground hover:text-foreground"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
                  >
                    Apply Watermark
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Page Numbers Dialog */}
        {showPageNumberDialog && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60]">
            <div className="bg-background border border-border rounded-lg p-6 max-w-md w-full mx-4">
              <h3 className="text-lg font-semibold mb-4 text-foreground">Page Numbers</h3>
              <form onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.target as HTMLFormElement);
                const enabled = formData.get('enabled') === 'on';
                const position = formData.get('position') as PageNumberOptions['position'];
                const format = formData.get('format') as PageNumberOptions['format'];
                applyPageNumbers(enabled, position, format);
              }}>
                <div className="space-y-4">
                  <div>
                    <label className="flex items-center space-x-2">
                      <input
                        name="enabled"
                        type="checkbox"
                        defaultChecked={pageNumbers.enabled}
                        className="w-4 h-4 text-blue-600"
                      />
                      <span className="text-sm font-medium text-foreground">Enable page numbers</span>
                    </label>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1 text-foreground">Position</label>
                    <select
                      name="position"
                      defaultValue={pageNumbers.position}
                      className="w-full border border-border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-background text-foreground"
                    >
                      <option value="top-left">Top Left</option>
                      <option value="top-center">Top Center</option>
                      <option value="top-right">Top Right</option>
                      <option value="bottom-left">Bottom Left</option>
                      <option value="bottom-center">Bottom Center</option>
                      <option value="bottom-right">Bottom Right</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1 text-foreground">Format</label>
                    <select
                      name="format"
                      defaultValue={pageNumbers.format}
                      className="w-full border border-border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-background text-foreground"
                    >
                      <option value="number">Page Number Only</option>
                      <option value="pageXofY">Page X of Y</option>
                    </select>
                  </div>
                </div>
                <div className="flex justify-end space-x-3 mt-6">
                  <button
                    type="button"
                    onClick={() => setShowPageNumberDialog(false)}
                    className="px-4 py-2 text-muted-foreground hover:text-foreground"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
                  >
                    Apply Settings
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Text Input Dialog */}
        {showTextDialog && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60]">
            <div className="bg-background border border-border rounded-lg p-6 max-w-md w-full mx-4">
              <h3 className="text-lg font-semibold mb-4 text-foreground">Add Text</h3>
              <form onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.target as HTMLFormElement);
                const text = formData.get('textContent') as string;
                const fontSize = parseInt(formData.get('fontSize') as string);
                const color = formData.get('textColor') as string;
                const fontFamily = formData.get('fontFamily') as string;
                addTextOverlayWithOptions(text, fontSize, color, fontFamily);
              }}>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1 text-foreground">Text Content</label>
                    <textarea
                      name="textContent"
                      placeholder="Enter your text here..."
                      className="w-full border border-border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none bg-background text-foreground"
                      rows={3}
                      autoFocus
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1 text-foreground">Font Size</label>
                      <select
                        name="fontSize"
                        defaultValue="16"
                        className="w-full border border-border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-background text-foreground"
                      >
                        <option value="12">12px</option>
                        <option value="14">14px</option>
                        <option value="16">16px</option>
                        <option value="18">18px</option>
                        <option value="20">20px</option>
                        <option value="24">24px</option>
                        <option value="28">28px</option>
                        <option value="32">32px</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1 text-foreground">Color</label>
                      <input
                        name="textColor"
                        type="color"
                        defaultValue="#000000"
                        className="w-full h-10 border border-border rounded px-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-background"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1 text-foreground">Font Family</label>
                    <select
                      name="fontFamily"
                      defaultValue="Arial"
                      className="w-full border border-border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-background text-foreground"
                    >
                      <option value="Arial">Arial</option>
                      <option value="Helvetica">Helvetica</option>
                      <option value="Times New Roman">Times New Roman</option>
                      <option value="Georgia">Georgia</option>
                      <option value="Verdana">Verdana</option>
                      <option value="Courier New">Courier New</option>
                    </select>
                  </div>
                </div>
                <div className="flex justify-end space-x-3 mt-6">
                  <button
                    type="button"
                    onClick={() => setShowTextDialog(false)}
                    className="px-4 py-2 text-muted-foreground hover:text-foreground"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
                  >
                    Add Text
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
