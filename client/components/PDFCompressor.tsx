import React, { useState, useEffect } from 'react';
import { 
  Archive, 
  Download, 
  X, 
  FileText,
  Info,
  Zap,
  Target,
  Settings
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatFileSize } from '@/lib/fileGuards';

interface PDFCompressorProps {
  file: File;
  isOpen: boolean;
  onClose: () => void;
  onCompress: (file: File, options: CompressionOptions) => void;
}

export interface CompressionOptions {
  quality: number;
  targetSize?: number; // in MB
  compressionLevel: 'low' | 'medium' | 'high' | 'custom';
  maintainDPI: boolean;
  targetDPI?: number;
}

const COMPRESSION_PRESETS = {
  low: {
    quality: 0.9,
    description: 'Minimal compression, best quality',
    targetReduction: '10-20%'
  },
  medium: {
    quality: 0.75,
    description: 'Balanced compression and quality',
    targetReduction: '30-50%'
  },
  high: {
    quality: 0.6,
    description: 'Maximum compression, smaller file',
    targetReduction: '50-70%'
  },
  custom: {
    quality: 0.8,
    description: 'Custom settings',
    targetReduction: 'Variable'
  }
};

export function PDFCompressor({ file, isOpen, onClose, onCompress }: PDFCompressorProps) {
  const [options, setOptions] = useState<CompressionOptions>({
    quality: 0.75,
    compressionLevel: 'medium',
    maintainDPI: true,
    targetDPI: 300
  });
  const [targetSizeMode, setTargetSizeMode] = useState<'preset' | 'size' | 'platform'>('preset');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);

  // Simulate PDF analysis when component opens
  useEffect(() => {
    if (isOpen && file.type === 'application/pdf') {
      setIsAnalyzing(true);
      setAnalysisProgress(0);
      
      // Simulate analysis progress
      const interval = setInterval(() => {
        setAnalysisProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval);
            setIsAnalyzing(false);
            return 100;
          }
          return prev + 10;
        });
      }, 200);

      return () => clearInterval(interval);
    }
  }, [isOpen, file]);

  if (!isOpen) return null;

  const currentSizeMB = file.size / 1024 / 1024;
  const estimatedSizeMB = currentSizeMB * options.quality;

  const handleCompressionLevelChange = (level: CompressionOptions['compressionLevel']) => {
    setOptions(prev => ({
      ...prev,
      compressionLevel: level,
      quality: COMPRESSION_PRESETS[level].quality
    }));
  };

  const handlePlatformPreset = (platform: 'kdp' | 'etsy' | 'email') => {
    let newOptions: Partial<CompressionOptions> = {};
    
    switch (platform) {
      case 'kdp':
        // Amazon KDP: Max 10MB, 300+ DPI
        newOptions = {
          targetSize: 10,
          maintainDPI: true,
          targetDPI: 300,
          quality: currentSizeMB > 10 ? 0.6 : 0.8
        };
        break;
      case 'etsy':
        // Etsy: Max 20MB for digital products
        newOptions = {
          targetSize: 20,
          maintainDPI: true,
          targetDPI: 300,
          quality: currentSizeMB > 20 ? 0.7 : 0.85
        };
        break;
      case 'email':
        // Email: Keep under 5MB
        newOptions = {
          targetSize: 5,
          maintainDPI: false,
          quality: 0.5
        };
        break;
    }
    
    setOptions(prev => ({ ...prev, ...newOptions }));
    setTargetSizeMode('platform');
  };

  const handleCompress = async () => {
    setIsProcessing(true);
    try {
      await onCompress(file, options);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-background border border-border rounded-lg max-w-4xl w-full max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div className="flex items-center space-x-4">
            <div className="bg-green-100 dark:bg-green-900 p-2 rounded-lg">
              <Archive className="w-6 h-6 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <h3 className="text-xl font-semibold text-foreground">Archive PDF</h3>
              <p className="text-sm text-muted-foreground">
                Reduce file size while maintaining quality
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

        <div className="flex-1 overflow-auto p-6">
          {/* File Info */}
          <div className="bg-muted/50 rounded-lg p-4 mb-6">
            <div className="flex items-center space-x-3">
              <FileText className="w-8 h-8 text-blue-600" />
              <div className="flex-1">
                <h4 className="font-medium text-foreground">{file.name}</h4>
                <p className="text-sm text-muted-foreground">
                  Current size: {formatFileSize(file.size)} ({currentSizeMB.toFixed(2)} MB)
                </p>
                {isAnalyzing && (
                  <div className="mt-2">
                    <div className="flex items-center space-x-2 text-sm text-blue-600">
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-blue-200 border-t-blue-600"></div>
                      <span>Analyzing PDF structure...</span>
                    </div>
                    <div className="mt-1 w-full bg-blue-100 rounded-full h-1.5">
                      <div 
                        className="bg-blue-600 h-1.5 rounded-full transition-all duration-200"
                        style={{ width: `${analysisProgress}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Estimated new size</p>
                <p className="font-semibold text-green-600">
                  {formatFileSize(estimatedSizeMB * 1024 * 1024)} ({estimatedSizeMB.toFixed(2)} MB)
                </p>
              </div>
            </div>
          </div>

          {/* Compression Mode Selection */}
          <div className="mb-6">
            <h4 className="font-semibold mb-3 text-foreground">Choose Compression Method</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <button
                onClick={() => setTargetSizeMode('preset')}
                className={cn(
                  "p-4 border rounded-lg text-left transition-colors",
                  targetSizeMode === 'preset' 
                    ? "border-blue-500 bg-blue-50 dark:bg-blue-950" 
                    : "border-border hover:border-muted-foreground"
                )}
              >
                <Zap className="w-5 h-5 text-blue-600 mb-2" />
                <h5 className="font-medium text-foreground">Quality Presets</h5>
                <p className="text-sm text-muted-foreground">Choose compression level</p>
              </button>
              
              <button
                onClick={() => setTargetSizeMode('size')}
                className={cn(
                  "p-4 border rounded-lg text-left transition-colors",
                  targetSizeMode === 'size' 
                    ? "border-blue-500 bg-blue-50 dark:bg-blue-950" 
                    : "border-border hover:border-muted-foreground"
                )}
              >
                <Target className="w-5 h-5 text-green-600 mb-2" />
                <h5 className="font-medium text-foreground">Target Size</h5>
                <p className="text-sm text-muted-foreground">Set specific file size</p>
              </button>
              
              <button
                onClick={() => setTargetSizeMode('platform')}
                className={cn(
                  "p-4 border rounded-lg text-left transition-colors",
                  targetSizeMode === 'platform' 
                    ? "border-blue-500 bg-blue-50 dark:bg-blue-950" 
                    : "border-border hover:border-muted-foreground"
                )}
              >
                <Settings className="w-5 h-5 text-purple-600 mb-2" />
                <h5 className="font-medium text-foreground">Platform Presets</h5>
                <p className="text-sm text-muted-foreground">KDP, Etsy, Email ready</p>
              </button>
            </div>
          </div>

          {/* Quality Presets */}
          {targetSizeMode === 'preset' && (
            <div className="mb-6">
              <h4 className="font-semibold mb-3 text-foreground">Compression Level</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {Object.entries(COMPRESSION_PRESETS).filter(([key]) => key !== 'custom').map(([key, preset]) => (
                  <button
                    key={key}
                    onClick={() => handleCompressionLevelChange(key as CompressionOptions['compressionLevel'])}
                    className={cn(
                      "p-4 border rounded-lg text-left transition-colors",
                      options.compressionLevel === key 
                        ? "border-blue-500 bg-blue-50 dark:bg-blue-950" 
                        : "border-border hover:border-muted-foreground"
                    )}
                  >
                    <h5 className="font-medium capitalize text-foreground">{key} Compression</h5>
                    <p className="text-sm text-muted-foreground mb-1">{preset.description}</p>
                    <p className="text-xs text-green-600">~{preset.targetReduction} size reduction</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Target Size Mode */}
          {targetSizeMode === 'size' && (
            <div className="mb-6">
              <h4 className="font-semibold mb-3 text-foreground">Target File Size</h4>
              <div className="bg-muted/50 rounded-lg p-4">
                <label className="block text-sm font-medium mb-2 text-foreground">
                  Maximum file size (MB)
                </label>
                <input
                  type="number"
                  min="0.1"
                  max="100"
                  step="0.1"
                  value={options.targetSize || ''}
                  onChange={(e) => setOptions(prev => ({
                    ...prev,
                    targetSize: parseFloat(e.target.value) || undefined
                  }))}
                  className="w-32 px-3 py-2 border border-border rounded focus:outline-none focus:ring-2 focus:ring-blue-500 bg-background text-foreground"
                  placeholder="10.0"
                />
                <p className="text-sm text-muted-foreground mt-1">
                  Current size: {currentSizeMB.toFixed(2)} MB
                </p>
              </div>
            </div>
          )}

          {/* Platform Presets */}
          {targetSizeMode === 'platform' && (
            <div className="mb-6">
              <h4 className="font-semibold mb-3 text-foreground">Platform Requirements</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <button
                  onClick={() => handlePlatformPreset('kdp')}
                  className="p-4 border border-orange-200 dark:border-orange-800 rounded-lg text-left hover:border-orange-300 dark:hover:border-orange-700 transition-colors"
                >
                  <h5 className="font-medium text-orange-700 dark:text-orange-400">Amazon KDP</h5>
                  <p className="text-sm text-muted-foreground mb-1">Max 10MB, 300+ DPI</p>
                  <p className="text-xs text-orange-600 dark:text-orange-500">Perfect for print books</p>
                </button>
                
                <button
                  onClick={() => handlePlatformPreset('etsy')}
                  className="p-4 border border-pink-200 dark:border-pink-800 rounded-lg text-left hover:border-pink-300 dark:hover:border-pink-700 transition-colors"
                >
                  <h5 className="font-medium text-pink-700 dark:text-pink-400">Etsy Digital</h5>
                  <p className="text-sm text-muted-foreground mb-1">Max 20MB, 300 DPI</p>
                  <p className="text-xs text-pink-600 dark:text-pink-500">Printable products</p>
                </button>
                
                <button
                  onClick={() => handlePlatformPreset('email')}
                  className="p-4 border border-blue-200 dark:border-blue-800 rounded-lg text-left hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
                >
                  <h5 className="font-medium text-blue-700 dark:text-blue-400">Email Friendly</h5>
                  <p className="text-sm text-muted-foreground mb-1">Max 5MB, any DPI</p>
                  <p className="text-xs text-blue-600 dark:text-blue-500">Easy to share</p>
                </button>
              </div>
            </div>
          )}

          {/* Advanced Options */}
          <div className="mb-6">
            <h4 className="font-semibold mb-3 text-foreground">Advanced Options</h4>
            <div className="bg-muted/50 rounded-lg p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <label className="font-medium text-sm text-foreground">Maintain Print Quality DPI</label>
                  <p className="text-xs text-muted-foreground">Keep DPI for print quality (recommended for KDP/Etsy)</p>
                </div>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={options.maintainDPI}
                    onChange={(e) => setOptions(prev => ({
                      ...prev,
                      maintainDPI: e.target.checked
                    }))}
                    className="mr-2"
                  />
                  <span className="text-sm text-foreground">Maintain DPI</span>
                </label>
              </div>

              {options.maintainDPI && (
                <div>
                  <label className="block text-sm font-medium mb-1 text-foreground">
                    Target DPI
                  </label>
                  <select
                    value={options.targetDPI}
                    onChange={(e) => setOptions(prev => ({
                      ...prev,
                      targetDPI: parseInt(e.target.value)
                    }))}
                    className="px-3 py-2 border border-border rounded focus:outline-none focus:ring-2 focus:ring-blue-500 bg-background text-foreground"
                  >
                    <option value={150}>150 DPI (Good quality)</option>
                    <option value={300}>300 DPI (Print quality)</option>
                    <option value={600}>600 DPI (High quality)</option>
                  </select>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium mb-1 text-foreground">
                  Quality: {Math.round(options.quality * 100)}%
                </label>
                <input
                  type="range"
                  min="0.1"
                  max="1"
                  step="0.05"
                  value={options.quality}
                  onChange={(e) => setOptions(prev => ({
                    ...prev,
                    quality: parseFloat(e.target.value)
                  }))}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-muted-foreground mt-1">
                  <span>Smaller file</span>
                  <span>Better quality</span>
                </div>
              </div>
            </div>
          </div>

          {/* Compression Preview */}
          <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-6">
            <div className="flex items-start space-x-3">
              <Info className="w-5 h-5 text-blue-600 mt-0.5" />
              <div className="flex-1">
                <h5 className="font-medium text-blue-900 dark:text-blue-100">Compression Preview</h5>
                <div className="text-sm text-blue-800 dark:text-blue-200 mt-1 space-y-1">
                  <p>Original: {formatFileSize(file.size)}</p>
                  <p>Estimated: {formatFileSize(estimatedSizeMB * 1024 * 1024)}</p>
                  <p>Reduction: ~{Math.round((1 - options.quality) * 100)}%</p>
                  {options.maintainDPI && (
                    <p>DPI: Maintained at {options.targetDPI} DPI</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-border p-6">
          <div className="flex items-center justify-between">
            <div className="text-sm text-muted-foreground">
              <p>Compression will process your file while maintaining visual quality.</p>
            </div>
            
            <div className="flex items-center space-x-3">
              <button
                onClick={onClose}
                className="px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors text-foreground"
              >
                Cancel
              </button>
              <button
                onClick={handleCompress}
                disabled={isProcessing}
                className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 flex items-center space-x-2"
              >
                {isProcessing ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Compressing...</span>
                  </>
                ) : (
                  <>
                    <Archive className="w-4 h-4" />
                    <span>Compress PDF</span>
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
