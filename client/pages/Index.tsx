import React, { useState, useEffect, useCallback } from 'react';
import { Download, Settings, BarChart3, FileCheck, Zap, ArrowLeft } from 'lucide-react';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { FileUpload } from '@/components/FileUpload';
import { ProcessingQueue } from '@/components/ProcessingQueue';
import { ProcessingOptions } from '@/components/ProcessingOptions';
import { Preview } from '@/components/Preview';
import { BatchQueue } from '@/lib/batchQueue';
import { exportManager, ExportProgress } from '@/lib/export';
import { ProcessingJob, ProcessingOptions as ProcessingOptionsType, DEFAULT_PROCESSING_OPTIONS } from '@shared/types';
import { validateFileSize, getFileValidationMessage } from '@/lib/fileValidation';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';

export default function Index() {
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<ProcessingJob[]>([]);
  const [queue] = useState(() => new BatchQueue());
  const [processingOptions, setProcessingOptions] = useState<ProcessingOptionsType>(DEFAULT_PROCESSING_OPTIONS);
  const [selectedJob, setSelectedJob] = useState<ProcessingJob | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<ExportProgress | null>(null);
  const [globalLoading, setGlobalLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');

  // Set up queue event listeners
  useEffect(() => {
    const updateJobs = () => {
      setJobs(queue.getAllJobs());
    };

    queue.on('jobAdded', updateJobs);
    queue.on('jobUpdated', updateJobs);
    queue.on('jobCompleted', updateJobs);
    queue.on('jobFailed', updateJobs);

    return () => {
      queue.off('jobAdded', updateJobs);
      queue.off('jobUpdated', updateJobs);
      queue.off('jobCompleted', updateJobs);
      queue.off('jobFailed', updateJobs);
    };
  }, [queue]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      queue.destroy();
    };
  }, [queue]);

  const handleFilesAdded = useCallback((files: File[]) => {
    setGlobalLoading(true);
    setLoadingMessage(`Processing ${files.length} file${files.length > 1 ? 's' : ''}...`);

    // Show loading for a moment, then add files
    setTimeout(() => {
      queue.addFiles(files, processingOptions);
      setGlobalLoading(false);
      setLoadingMessage('');
    }, 500);
  }, [queue, processingOptions]);

  const handlePreview = useCallback((jobId: string) => {
    const job = queue.getJob(jobId);
    if (job && job.result) {
      setSelectedJob(job);
      setShowPreview(true);
    }
  }, [queue]);

  const handleDownload = useCallback(async (jobId: string) => {
    const job = queue.getJob(jobId);
    if (job && job.result) {
      try {
        await exportManager.exportSingle(job);
      } catch (error) {
        console.error('Download failed:', error);
        alert('Failed to download file. Please try again.');
      }
    }
  }, [queue]);

  const handleDownloadFromPreview = useCallback(async () => {
    if (selectedJob) {
      await handleDownload(selectedJob.id);
    }
  }, [selectedJob, handleDownload]);

  const handleRetry = useCallback((jobId: string) => {
    queue.retryJob(jobId);
  }, [queue]);

  const handleCancel = useCallback((jobId: string) => {
    queue.cancelJob(jobId);
  }, [queue]);

  const handleRemove = useCallback((jobId: string) => {
    queue.removeJob(jobId);
  }, [queue]);

  const handleConfigure = useCallback((jobId: string) => {
    const job = queue.getJob(jobId);
    if (job) {
      setProcessingOptions(job.options);
      setShowOptions(true);
    }
  }, [queue]);

  const handleBatchDownload = useCallback(async () => {
    const completedJobs = jobs.filter(job => job.status === 'completed' && job.result);

    if (completedJobs.length === 0) {
      alert('No completed files to download');
      return;
    }

    setIsExporting(true);
    setExportProgress({ current: 0, total: completedJobs.length });

    try {
      await exportManager.exportBatch(
        completedJobs,
        {
          format: 'zip',
          includeOriginals: false,
          namingPattern: '{name}_{dpi}dpi'
        },
        setExportProgress
      );
    } catch (error) {
      console.error('Batch export failed:', error);
      alert('Failed to export batch. Please try again.');
    } finally {
      setIsExporting(false);
      setExportProgress(null);
    }
  }, [jobs]);

  const stats = {
    total: jobs.length,
    completed: jobs.filter(job => job.status === 'completed').length,
    processing: jobs.filter(job => ['analyzing', 'processing', 'rendering', 'encoding'].includes(job.status)).length,
    failed: jobs.filter(job => job.status === 'failed').length
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <Navigation />

      <div className="flex items-center justify-end h-16 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
  <button
    onClick={() => setShowOptions(!showOptions)}
    className={cn(
      "flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors",
      showOptions
        ? "bg-primary text-primary-foreground"
        : "bg-gray-100 hover:bg-gray-200 text-gray-700"
    )}
  >
    <Settings className="w-4 h-4" />
    <span>Options</span>
  </button>

  {stats.completed > 0 && (
    <button
      onClick={handleBatchDownload}
      disabled={isExporting}
      className="flex items-center space-x-2 px-4 py-2 ml-4 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
    >
      <Download className="w-4 h-4" />
      <span>
        {isExporting ? 'Exporting...' : `Download All (${stats.completed})`}
      </span>
    </button>
  )}
</div>


      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Bar */}
        {jobs.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-white p-4 rounded-lg border shadow-sm">
              <div className="flex items-center space-x-3">
                <div className="bg-blue-100 p-2 rounded">
                  <BarChart3 className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Total Files</p>
                  <p className="text-xl font-semibold">{stats.total}</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-4 rounded-lg border shadow-sm">
              <div className="flex items-center space-x-3">
                <div className="bg-green-100 p-2 rounded">
                  <FileCheck className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Completed</p>
                  <p className="text-xl font-semibold text-green-600">{stats.completed}</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-4 rounded-lg border shadow-sm">
              <div className="flex items-center space-x-3">
                <div className="bg-yellow-100 p-2 rounded">
                  <Zap className="w-5 h-5 text-yellow-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Processing</p>
                  <p className="text-xl font-semibold text-yellow-600">{stats.processing}</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-4 rounded-lg border shadow-sm">
              <div className="flex items-center space-x-3">
                <div className="bg-red-100 p-2 rounded">
                  <div className="w-5 h-5 bg-red-600 rounded-full"></div>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Failed</p>
                  <p className="text-xl font-semibold text-red-600">{stats.failed}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* File Upload */}
            <div className="bg-white rounded-lg border shadow-sm p-6">
              <div className="mb-6">
                <h2 className="text-lg font-semibold mb-2">Upload Files</h2>
                <p className="text-sm text-gray-600">
                  Drop your PDF and image files here to analyze and optimize their DPI settings
                </p>
              </div>

              <FileUpload
                onFilesAdded={handleFilesAdded}
                isProcessing={stats.processing > 0}
              />
            </div>

            {/* Processing Queue */}
            {jobs.length > 0 && (
              <div className="bg-white rounded-lg border shadow-sm p-6">
                <ProcessingQueue
                  jobs={jobs}
                  onPreview={handlePreview}
                  onDownload={handleDownload}
                  onRetry={handleRetry}
                  onCancel={handleCancel}
                  onRemove={handleRemove}
                  onConfigure={handleConfigure}
                />
              </div>
            )}

            {/* Export Progress */}
            {isExporting && exportProgress && (
              <div className="bg-white rounded-lg border shadow-sm p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold">Exporting Files</h3>
                  <span className="text-sm text-gray-600">
                    {exportProgress.current} / {exportProgress.total}
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-green-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${(exportProgress.current / exportProgress.total) * 100}%` }}
                    />
                  </div>

                  {exportProgress.currentFile && (
                    <p className="text-sm text-gray-600">
                      Processing: {exportProgress.currentFile}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Processing Options */}
            {showOptions && (
              <ProcessingOptions
                options={processingOptions}
                onChange={setProcessingOptions}
              />
            )}

            {/* Info Panel */}
            <div className="bg-background border border-border rounded-lg shadow-sm p-6">
              <h3 className="font-semibold mb-4 text-foreground">How it works</h3>

              <div className="space-y-4 text-sm">
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center text-xs font-medium">
                    1
                  </div>
                  <div>
                    <p className="font-medium text-foreground">Upload Files</p>
                    <p className="text-muted-foreground">Drag & drop PDF, JPG, PNG, TIFF, or WebP files</p>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center text-xs font-medium">
                    2
                  </div>
                  <div>
                    <p className="font-medium text-foreground">DPI Analysis</p>
                    <p className="text-muted-foreground">Automatic analysis of current DPI and quality</p>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center text-xs font-medium">
                    3
                  </div>
                  <div>
                    <p className="font-medium text-foreground">Optimization</p>
                    <p className="text-muted-foreground">Enhance to target DPI with size optimization</p>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center text-xs font-medium">
                    4
                  </div>
                  <div>
                    <p className="font-medium text-foreground">Download</p>
                    <p className="text-muted-foreground">Get optimized files individually or as a batch</p>
                  </div>
                </div>
              </div>

              <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-950 rounded-lg">
                <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2">Features</h4>
                <ul className="text-sm text-blue-800 dark:text-blue-200 space-y-1">
                  <li>• 100% browser-based processing</li>
                  <li>• Batch processing support</li>
                  <li>• Before/after preview</li>
                  <li>• Advanced edit operations</li>
                  <li>• Size-targeted compression</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <Footer />

      {/* Preview Modal */}
      {showPreview && selectedJob && selectedJob.result && (
        <Preview
          originalFile={selectedJob.fileInfo.file}
          result={selectedJob.result}
          isOpen={showPreview}
          onClose={() => setShowPreview(false)}
          onDownload={handleDownloadFromPreview}
        />
      )}

      {/* Global Loading Overlay */}
      {globalLoading && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-8 max-w-sm w-full mx-4">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-200 border-t-blue-600 mx-auto mb-4"></div>
              <h3 className="text-lg font-semibold mb-2">Processing Files</h3>
              <p className="text-gray-600 mb-4">{loadingMessage}</p>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-blue-600 h-2 rounded-full animate-pulse w-3/4"></div>
              </div>
              <p className="text-sm text-gray-500 mt-2">Analyzing DPI and preparing files...</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
