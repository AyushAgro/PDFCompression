import React, { useState } from 'react';
import { Settings, Sliders, Image, FileText } from 'lucide-react';
import { ProcessingOptions as ProcessingOptionsType, EditOperation } from '@shared/types';
import { cn } from '@/lib/utils';

interface ProcessingOptionsProps {
  options: ProcessingOptionsType;
  onChange: (options: ProcessingOptionsType) => void;
  className?: string;
}

export function ProcessingOptions({ options, onChange, className }: ProcessingOptionsProps) {
  const [activeTab, setActiveTab] = useState<'basic' | 'advanced' | 'edits'>('basic');

  const updateOptions = (updates: Partial<ProcessingOptionsType>) => {
    onChange({ ...options, ...updates });
  };

  const addEdit = (edit: EditOperation) => {
    updateOptions({
      edits: [...options.edits, edit],
      enableEdits: true
    });
  };

  const removeEdit = (index: number) => {
    const newEdits = options.edits.filter((_, i) => i !== index);
    updateOptions({
      edits: newEdits,
      enableEdits: newEdits.length > 0
    });
  };

  return (
    <div className={cn("bg-card border rounded-lg p-4", className)}>
      <div className="flex items-center space-x-2 mb-4">
        <Settings className="w-5 h-5" />
        <h3 className="text-lg font-semibold">Processing Options</h3>
      </div>

      {/* Tab Navigation */}
      <div className="flex space-x-1 mb-4">
        <button
          onClick={() => setActiveTab('basic')}
          className={cn(
            "px-3 py-2 text-sm rounded-md transition-colors",
            activeTab === 'basic' 
              ? "bg-primary text-primary-foreground" 
              : "hover:bg-muted"
          )}
        >
          <Sliders className="w-4 h-4 inline mr-2" />
          Basic
        </button>
        <button
          onClick={() => setActiveTab('advanced')}
          className={cn(
            "px-3 py-2 text-sm rounded-md transition-colors",
            activeTab === 'advanced' 
              ? "bg-primary text-primary-foreground" 
              : "hover:bg-muted"
          )}
        >
          <Image className="w-4 h-4 inline mr-2" />
          Advanced
        </button>
        <button
          onClick={() => setActiveTab('edits')}
          className={cn(
            "px-3 py-2 text-sm rounded-md transition-colors",
            activeTab === 'edits' 
              ? "bg-primary text-primary-foreground" 
              : "hover:bg-muted"
          )}
        >
          <FileText className="w-4 h-4 inline mr-2" />
          Edits
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'basic' && (
        <div className="space-y-4">
          {/* Target DPI */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Target DPI
            </label>
            <div className="flex items-center space-x-4">
              <input
                type="range"
                min="72"
                max="600"
                step="1"
                value={options.targetDPI}
                onChange={(e) => updateOptions({ targetDPI: parseInt(e.target.value) })}
                className="flex-1"
              />
              <div className="flex items-center space-x-2">
                <input
                  type="number"
                  min="72"
                  max="600"
                  value={options.targetDPI}
                  onChange={(e) => updateOptions({ targetDPI: parseInt(e.target.value) || 300 })}
                  className="w-20 px-2 py-1 border rounded text-sm"
                />
                <span className="text-sm text-muted-foreground">DPI</span>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Higher DPI = better quality, larger file size
            </p>
          </div>

          {/* Output Format */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Output Format
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['pdf', 'png', 'jpg'] as const).map((format) => (
                <button
                  key={format}
                  onClick={() => updateOptions({ outputFormat: format })}
                  className={cn(
                    "px-3 py-2 text-sm rounded border transition-colors",
                    options.outputFormat === format 
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border hover:bg-muted"
                  )}
                >
                  {format.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          {/* Max File Size */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Maximum File Size (MB)
            </label>
            <div className="flex items-center space-x-4">
              <input
                type="range"
                min="1"
                max="50"
                step="1"
                value={options.maxSizeMB}
                onChange={(e) => updateOptions({ maxSizeMB: parseInt(e.target.value) })}
                className="flex-1"
              />
              <div className="flex items-center space-x-2">
                <input
                  type="number"
                  min="1"
                  max="50"
                  value={options.maxSizeMB}
                  onChange={(e) => updateOptions({ maxSizeMB: parseInt(e.target.value) || 10 })}
                  className="w-20 px-2 py-1 border rounded text-sm"
                />
                <span className="text-sm text-muted-foreground">MB</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'advanced' && (
        <div className="space-y-4">
          {/* Quality */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Compression Quality
            </label>
            <div className="flex items-center space-x-4">
              <input
                type="range"
                min="0.1"
                max="1"
                step="0.05"
                value={options.quality}
                onChange={(e) => updateOptions({ quality: parseFloat(e.target.value) })}
                className="flex-1"
              />
              <span className="text-sm text-muted-foreground w-12">
                {Math.round(options.quality * 100)}%
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Higher quality = better image fidelity, larger file size
            </p>
          </div>

          {/* Preset Options */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Quality Presets
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => updateOptions({ 
                  targetDPI: 150, 
                  quality: 0.7, 
                  maxSizeMB: 5 
                })}
                className="px-3 py-2 text-sm rounded border hover:bg-muted transition-colors"
              >
                Web Optimized
              </button>
              <button
                onClick={() => updateOptions({ 
                  targetDPI: 300, 
                  quality: 0.85, 
                  maxSizeMB: 10 
                })}
                className="px-3 py-2 text-sm rounded border hover:bg-muted transition-colors"
              >
                Print Quality
              </button>
              <button
                onClick={() => updateOptions({ 
                  targetDPI: 600, 
                  quality: 0.95, 
                  maxSizeMB: 25 
                })}
                className="px-3 py-2 text-sm rounded border hover:bg-muted transition-colors"
              >
                High Quality
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'edits' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={options.enableEdits}
                onChange={(e) => updateOptions({ enableEdits: e.target.checked })}
                className="rounded"
              />
              <span className="text-sm font-medium">Enable Edit Operations</span>
            </label>
          </div>

          {options.enableEdits && (
            <div className="space-y-3">
              {/* Quick Edit Buttons */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => addEdit({
                    type: 'pageNumbers',
                    params: { position: 'bottom-right', fontSize: 12 }
                  })}
                  className="px-3 py-2 text-sm rounded border hover:bg-muted transition-colors"
                >
                  Add Page Numbers
                </button>
                <button
                  onClick={() => addEdit({
                    type: 'watermark',
                    params: { text: 'CONFIDENTIAL', opacity: 0.3 }
                  })}
                  className="px-3 py-2 text-sm rounded border hover:bg-muted transition-colors"
                >
                  Add Watermark
                </button>
                <button
                  onClick={() => addEdit({
                    type: 'rotate',
                    params: { degrees: 90 }
                  })}
                  className="px-3 py-2 text-sm rounded border hover:bg-muted transition-colors"
                >
                  Rotate 90°
                </button>
                <button
                  onClick={() => addEdit({
                    type: 'addText',
                    params: { text: 'Sample Text', x: 100, y: 100, fontSize: 14 }
                  })}
                  className="px-3 py-2 text-sm rounded border hover:bg-muted transition-colors"
                >
                  Add Text
                </button>
              </div>

              {/* Current Edits */}
              {options.edits.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium mb-2">Current Edits</h4>
                  <div className="space-y-2">
                    {options.edits.map((edit, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-2 border rounded text-sm"
                      >
                        <span className="capitalize">
                          {edit.type.replace(/([A-Z])/g, ' $1').trim()}
                          {edit.type === 'pageNumbers' && ` (${edit.params.position})`}
                          {edit.type === 'watermark' && ` (${edit.params.text})`}
                          {edit.type === 'rotate' && ` (${edit.params.degrees}°)`}
                        </span>
                        <button
                          onClick={() => removeEdit(index)}
                          className="text-red-600 hover:text-red-800"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
