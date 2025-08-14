import React, { useState } from 'react';
import { 
  FileCheck, 
  Edit3, 
  Archive, 
  BarChart3, 
  Upload,
  Zap,
  ArrowRight,
  CheckCircle,
  Star,
  Target,
  Image,
  Merge
} from 'lucide-react';
import { Navigation } from '@/components/Navigation.tsx';
import { Footer } from '@/components/Footer';
import { PDFEditor } from '@/components/PDFEditor';
import { PDFCompressor, CompressionOptions } from '@/components/PDFCompressor';
import { PDFMerger } from '@/components/PDFMerger';
import { PDFToImage } from '@/components/PDFToImage.tsx';
import { validateFileSize, getFileValidationMessage } from '@/lib/fileValidation';
import { useNavigate } from 'react-router-dom';

export default function TestIndex() {
  const navigate = useNavigate();
  const [selectedTool, setSelectedTool] = useState<'edit' | 'compress' | 'analyze' | 'merge' | 'convert' | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [showCompressor, setShowCompressor] = useState(false);
  const [showMerger, setShowMerger] = useState(false);
  const [showConverter, setShowConverter] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>, tool: 'edit' | 'compress' | 'analyze') => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file size
    const validation = validateFileSize(file);
    if (!validation.isValid) {
      const message = getFileValidationMessage(validation);
      setFileError(message.message);
      return;
    }

    setFileError(null);
    setSelectedFile(file);
    setSelectedTool(tool);

    if (tool === 'edit') {
      setShowEditor(true);
    } else if (tool === 'compress') {
      setShowCompressor(true);
    } else if (tool === 'analyze') {
      // Navigate to DPI analyzer with file
      navigate('/dpi-analyzer');
    }
  };

  const handleToolSelect = (tool: string) => {
    setSelectedTool(tool as any);
    
    switch (tool) {
      case 'edit':
        // Trigger file input for PDF editing
        triggerFileInput('edit');
        break;
      case 'compress':
        // Trigger file input for PDF compression
        triggerFileInput('compress');
        break;
      case 'merge':
        setShowMerger(true);
        break;
      case 'convert':
        setShowConverter(true);
        break;
      case 'analyze':
        navigate('/dpi-analyzer');
        break;
    }
  };

  // Helper function to trigger file input programmatically
  const triggerFileInput = (toolType: 'edit' | 'compress') => {
    const input = document.createElement('input');
    input.type = 'file';
    
    if (toolType === 'edit') {
      input.accept = '.pdf';
    } else if (toolType === 'compress') {
      input.accept = '.pdf,.jpg,.jpeg,.png,.tiff,.webp';
    }
    
    input.onchange = (e) => {
      const target = e.target as HTMLInputElement;
      const file = target.files?.[0];
      if (!file) return;

      // Validate file size
      const validation = validateFileSize(file);
      if (!validation.isValid) {
        const message = getFileValidationMessage(validation);
        setFileError(message.message);
        return;
      }

      setFileError(null);
      setSelectedFile(file);
      setSelectedTool(toolType);

      if (toolType === 'edit') {
        setShowEditor(true);
      } else if (toolType === 'compress') {
        setShowCompressor(true);
      }
    };
    
    input.click();
  };

  const handleEditorSave = (editedFile: Blob) => {
    // Create download link for edited file
    const url = URL.createObjectURL(editedFile);
    const a = document.createElement('a');
    a.href = url;
    
    // Determine file extension based on blob type
    const originalName = selectedFile?.name || 'file';
    const nameWithoutExt = originalName.replace(/\.[^/.]+$/, '');
    const extension = editedFile.type === 'application/pdf' ? 'pdf' : 'png';
    a.download = `edited_${nameWithoutExt}.${extension}`;
    
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    setShowEditor(false);
    setSelectedFile(null);
  };

  const handleCompress = async (file: File, options: CompressionOptions) => {
    try {
      console.log('Starting PDF compression with options:', options);
      
      // Import required libraries
      const { PDFDocument } = await import('pdf-lib');
      const pdfjsLib = await import('pdfjs-dist');
      
      // Configure PDF.js worker if not already done
      if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
          'pdfjs-dist/build/pdf.worker.mjs',
          import.meta.url
        ).toString();
      }

      // Load the original PDF
      const arrayBuffer = await file.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
      const pdfDoc = await loadingTask.promise;
      
      // Create new PDF document for compressed version
      const compressedPdfDoc = await PDFDocument.create();
      
      // Process each page
      const totalPages = pdfDoc.numPages;
      
      for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
        const page = await pdfDoc.getPage(pageNum);
        
        // Calculate scale based on compression settings
        const viewport = page.getViewport({ scale: 1.0 });
        let scale = 1.0;
        
        if (options.maintainDPI && options.targetDPI) {
          // For DPI maintenance, use a reasonable scale that maintains quality while compressing
          // Don't scale up beyond what's needed for the target DPI
          const baseDPI = 72; // PDF default DPI
          const maxScale = Math.min(2.0, options.targetDPI / baseDPI); // Cap at 2x to avoid huge files
          scale = maxScale * options.quality; // Apply quality factor
        } else {
          // Use quality setting directly for scale (quality range 0.1-1.0)
          scale = options.quality;
        }
        
        const scaledViewport = page.getViewport({ scale });
        
        // Create canvas to render page
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Failed to get canvas context');
        
        canvas.width = scaledViewport.width;
        canvas.height = scaledViewport.height;
        
        // Render page to canvas
        await page.render({
          canvasContext: context,
          viewport: scaledViewport,
          canvas: canvas
        }).promise;
        
        // Convert canvas to compressed image
        const imageDataUrl = canvas.toDataURL('image/jpeg', options.quality);
        const imageResponse = await fetch(imageDataUrl);
        const imageBytes = await imageResponse.arrayBuffer();
        
        // Embed compressed image in new PDF
        const image = await compressedPdfDoc.embedJpg(imageBytes);
        const pdfPage = compressedPdfDoc.addPage([scaledViewport.width, scaledViewport.height]);
        pdfPage.drawImage(image, {
          x: 0,
          y: 0,
          width: scaledViewport.width,
          height: scaledViewport.height,
        });
      }
      
      // Set metadata
      compressedPdfDoc.setTitle(file.name.replace('.pdf', '_compressed.pdf'));
      compressedPdfDoc.setCreator('PDF Compressor');
      compressedPdfDoc.setCreationDate(new Date());
      
      // Generate compressed PDF
      const pdfBytes = await compressedPdfDoc.save();
      const compressedBlob = new Blob([pdfBytes], { type: 'application/pdf' });
      
      // Check if we need to compress further to meet target size
      if (options.targetSize) {
        const targetBytes = options.targetSize * 1024 * 1024;
        if (compressedBlob.size > targetBytes) {
          // If still too large, try with lower quality
          const newQuality = Math.max(0.1, options.quality * (targetBytes / compressedBlob.size));
          console.log(`File still too large, retrying with quality: ${newQuality}`);
          return handleCompress(file, { ...options, quality: newQuality });
        }
      }
      
      // Download the compressed file
      const url = URL.createObjectURL(compressedBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `compressed_${file.name}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      console.log(`Compression complete: ${file.size} → ${compressedBlob.size} bytes`);
      
    } catch (error) {
      console.error('Error compressing PDF:', error);
      alert('Failed to compress PDF. Please try again.');
    } finally {
      setShowCompressor(false);
      setSelectedFile(null);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <Navigation onSelectTool={handleToolSelect} />
      
      {/* File Error Toast */}
      {fileError && (
        <div className="fixed top-20 right-4 bg-destructive text-destructive-foreground p-4 rounded-lg shadow-lg z-50 max-w-sm">
          <div className="flex items-center space-x-2">
            <CheckCircle className="w-5 h-5" />
            <div>
              <p className="font-medium">File Size Error</p>
              <p className="text-sm">{fileError}</p>
            </div>
            <button 
              onClick={() => setFileError(null)}
              className="ml-auto text-destructive-foreground hover:opacity-75"
            >
              ×
            </button>
          </div>
        </div>
      )}


      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero Section */}
        <div className="text-center py-12">
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 dark:from-blue-500 dark:to-purple-500 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6">
            <FileCheck className="w-12 h-12 text-white" />
          </div>
          
          <h1 className="text-4xl font-bold text-foreground mb-4">
            Complete PDF Toolkit
          </h1>
          
          <p className="text-xl text-muted-foreground mb-8 max-w-3xl mx-auto">
            Professional PDF tools for Amazon KDP, Etsy, and print services. Edit, compress, analyze DPI, merge, and convert PDFs. 
            <strong className="text-primary">100% browser-based, privacy-first, completely free.</strong>
          </p>

          <div className="flex items-center justify-center space-x-8 mb-12">
            <div className="flex items-center space-x-2 text-muted-foreground">
              <CheckCircle className="w-5 h-5 text-green-500" />
              <span>No file uploads</span>
            </div>
            <div className="flex items-center space-x-2 text-muted-foreground">
              <Zap className="w-5 h-5 text-yellow-500" />
              <span>Instant processing</span>
            </div>
            <div className="flex items-center space-x-2 text-muted-foreground">
              <Target className="w-5 h-5 text-blue-500" />
              <span>Professional results</span>
            </div>
          </div>
        </div>

        {/* Main Tool Selection */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-16">
          {/* Edit PDF */}
          <div className="bg-card border border-border rounded-xl shadow-lg hover:shadow-xl transition-shadow overflow-hidden h-full flex flex-col">
            <div className="bg-gradient-to-r from-purple-500 to-purple-600 dark:from-purple-600 dark:to-purple-700 p-6 text-white">
              <Edit3 className="w-12 h-12 mb-4" />
              <h3 className="text-2xl font-bold mb-2">Edit PDF</h3>
              <p className="text-purple-100">Advanced editing with drag & drop</p>
            </div>
            
            <div className="p-6 flex-1 flex flex-col">
              <div className="space-y-4 mb-6 flex-1">
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  <span className="text-sm">Rotate individual/all pages</span>
                </div>
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  <span className="text-sm">Drag & drop text overlays</span>
                </div>
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  <span className="text-sm">Add images & watermarks</span>
                </div>
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  <span className="text-sm">Custom page numbering</span>
                </div>
              </div>
              
              <label className="block">
                <input
                  type="file"
                  accept=".pdf"
                  onChange={(e) => handleFileSelect(e, 'edit')}
                  className="hidden"
                />
                <div className="bg-purple-600 text-white px-6 py-3 rounded-lg cursor-pointer hover:bg-purple-700 transition-colors text-center font-medium">
                  <Upload className="w-5 h-5 inline mr-2" />
                  Select PDF to Edit
                </div>
              </label>
            </div>
          </div>

          {/* Compress PDF */}
          <div className="bg-card border border-border rounded-xl shadow-lg hover:shadow-xl transition-shadow overflow-hidden h-full flex flex-col">
            <div className="bg-gradient-to-r from-green-500 to-green-600 p-6 text-white">
              <Archive className="w-12 h-12 mb-4" />
              <h3 className="text-2xl font-bold mb-2">Compress PDF</h3>
              <p className="text-green-100">Reduce file size for KDP, Etsy & email</p>
            </div>
            
            <div className="p-6 flex-1 flex flex-col">
              <div className="space-y-4 mb-6 flex-1">
                <div className="flex items-center space-x-3">
                  <Target className="w-5 h-5 text-blue-500" />
                  <span className="text-sm">KDP ready (under 10MB)</span>
                </div>
                <div className="flex items-center space-x-3">
                  <Star className="w-5 h-5 text-pink-500" />
                  <span className="text-sm">Etsy optimized (under 20MB)</span>
                </div>
                <div className="flex items-center space-x-3">
                  <Zap className="w-5 h-5 text-yellow-500" />
                  <span className="text-sm">Email friendly (under 5MB)</span>
                </div>
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  <span className="text-sm">Maintain print DPI quality</span>
                </div>
              </div>
              
              <label className="block">
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.tiff,.webp"
                  onChange={(e) => handleFileSelect(e, 'compress')}
                  className="hidden"
                />
                <div className="bg-green-600 text-white px-6 py-3 rounded-lg cursor-pointer hover:bg-green-700 transition-colors text-center font-medium">
                  <Upload className="w-5 h-5 inline mr-2" />
                  Select File to Compress
                </div>
              </label>
            </div>
          </div>

          {/* DPI Analysis */}
          <div className="bg-card border border-border rounded-xl shadow-lg hover:shadow-xl transition-shadow overflow-hidden h-full flex flex-col">
            <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-6 text-white">
              <BarChart3 className="w-12 h-12 mb-4" />
              <h3 className="text-2xl font-bold mb-2">DPI Analysis</h3>
              <p className="text-blue-100">Check & fix DPI for print quality</p>
            </div>
            
            <div className="p-6 flex-1 flex flex-col">
              <div className="space-y-4 mb-6 flex-1">
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  <span className="text-sm">Accurate DPI detection</span>
                </div>
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  <span className="text-sm">Enhance to 300+ DPI</span>
                </div>
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  <span className="text-sm">Batch processing</span>
                </div>
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  <span className="text-sm">Before/after preview</span>
                </div>
              </div>
              
                           <button
               onClick={() => navigate('/dpi-analyzer')}
               className="w-full bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors font-medium"
             >
               <ArrowRight className="w-5 h-5 inline mr-2" />
               Open DPI Analyzer
             </button>
            </div>
          </div>

          {/* Merge PDF */}
          <div className="bg-card border border-border rounded-xl shadow-lg hover:shadow-xl transition-shadow overflow-hidden h-full flex flex-col">
            <div className="bg-gradient-to-r from-orange-500 to-orange-600 dark:from-orange-600 dark:to-orange-700 p-6 text-white">
              <Merge className="w-12 h-12 mb-4" />
              <h3 className="text-2xl font-bold mb-2">Merge PDF</h3>
              <p className="text-orange-100">Combine multiple PDFs into one</p>
            </div>
            
            <div className="p-6 flex-1 flex flex-col">
              <div className="space-y-4 mb-6 flex-1">
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  <span className="text-sm">Combine multiple files</span>
                </div>
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  <span className="text-sm">Reorder pages easily</span>
                </div>
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  <span className="text-sm">Drag & drop interface</span>
                </div>
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  <span className="text-sm">Maintain quality</span>
                </div>
              </div>
              
              <button
                onClick={() => handleToolSelect('merge')}
                className="w-full bg-orange-600 text-white px-6 py-3 rounded-lg cursor-pointer hover:bg-orange-700 transition-colors text-center font-medium"
              >
                <Merge className="w-5 h-5 inline mr-2" />
                Merge PDFs
              </button>
            </div>
          </div>

          {/* PDF to Image */}
          <div className="bg-card border border-border rounded-xl shadow-lg hover:shadow-xl transition-shadow overflow-hidden h-full flex flex-col">
            <div className="bg-gradient-to-r from-indigo-500 to-indigo-600 dark:from-indigo-600 dark:to-indigo-700 p-6 text-white">
              <Image className="w-12 h-12 mb-4" />
              <h3 className="text-2xl font-bold mb-2">PDF to Image</h3>
              <p className="text-indigo-100">Convert PDF pages to high-quality images</p>
            </div>
            
            <div className="p-6 flex-1 flex flex-col">
              <div className="space-y-4 mb-6 flex-1">
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  <span className="text-sm">PNG, JPEG, WEBP formats</span>
                </div>
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  <span className="text-sm">Custom DPI & quality</span>
                </div>
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  <span className="text-sm">Batch convert all pages</span>
                </div>
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  <span className="text-sm">Perfect for thumbnails</span>
                </div>
              </div>
              
              <button
                onClick={() => handleToolSelect('convert')}
                className="w-full bg-indigo-600 text-white px-6 py-3 rounded-lg cursor-pointer hover:bg-indigo-700 transition-colors text-center font-medium"
              >
                <Image className="w-5 h-5 inline mr-2" />
                Convert to Images
              </button>
            </div>
          </div>
        </div>

        {/* Use Cases Section */}
        <div className="bg-card border border-border rounded-xl shadow-sm p-8">
          <h2 className="text-2xl font-bold text-center mb-8 text-foreground">Perfect For</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="text-center">
              <div className="bg-orange-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">📚</span>
              </div>
              <h3 className="font-bold mb-2 text-foreground">Amazon KDP</h3>
              <p className="text-sm text-muted-foreground">
                Prepare book covers and interiors that meet KDP's 300+ DPI and 10MB requirements
              </p>
            </div>
            
            <div className="text-center">
              <div className="bg-pink-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">🎨</span>
              </div>
              <h3 className="font-bold mb-2 text-foreground">Etsy Sellers</h3>
              <p className="text-sm text-muted-foreground">
                Create print-ready digital products and product thumbnails for your listings
              </p>
            </div>
            
            <div className="text-center">
              <div className="bg-green-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">🖨️</span>
              </div>
              <h3 className="font-bold mb-2 text-foreground">Print Services</h3>
              <p className="text-sm text-muted-foreground">
                Ensure your files meet professional printing standards for crisp, high-quality results
              </p>
            </div>
            
            <div className="text-center">
              <div className="bg-blue-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">🌐</span>
              </div>
              <h3 className="font-bold mb-2 text-foreground">Web & Social</h3>
              <p className="text-sm text-muted-foreground">
                Convert PDFs to images for websites, social media posts, and online portfolios
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <Footer />

      {/* PDF Editor Modal */}
      {selectedFile && showEditor && (
        <PDFEditor
          file={selectedFile}
          isOpen={showEditor}
          onClose={() => {
            setShowEditor(false);
            setSelectedFile(null);
          }}
          onSave={handleEditorSave}
        />
      )}

      {/* PDF Compressor Modal */}
      {selectedFile && showCompressor && (
        <PDFCompressor
          file={selectedFile}
          isOpen={showCompressor}
          onClose={() => {
            setShowCompressor(false);
            setSelectedFile(null);
          }}
          onCompress={handleCompress}
        />
      )}

      {/* PDF Merger Modal */}
      <PDFMerger
        isOpen={showMerger}
        onClose={() => setShowMerger(false)}
      />

      {/* PDF to Image Converter Modal */}
      <PDFToImage
        isOpen={showConverter}
        onClose={() => setShowConverter(false)}
      />
    </div>
  );
}
