import React from 'react';
import { 
  File, 
  Eye, 
  Download, 
  X, 
  RotateCcw, 
  AlertCircle, 
  CheckCircle2, 
  Clock,
  Settings
} from 'lucide-react';
import { ProcessingJob, JobStatus } from '@shared/types';
import { formatFileSize } from '@/lib/fileGuards';
import { cn } from '@/lib/utils';

interface ProcessingQueueProps {
  jobs: ProcessingJob[];
  onPreview: (jobId: string) => void;
  onDownload: (jobId: string) => void;
  onRetry: (jobId: string) => void;
  onCancel: (jobId: string) => void;
  onRemove: (jobId: string) => void;
  onConfigure: (jobId: string) => void;
}

export function ProcessingQueue({
  jobs,
  onPreview,
  onDownload,
  onRetry,
  onCancel,
  onRemove,
  onConfigure
}: ProcessingQueueProps) {
  const getStatusIcon = (status: JobStatus) => {
    switch (status) {
      case 'queued':
        return <Clock className="w-4 h-4 text-yellow-600" />;
      case 'analyzing':
      case 'processing':
      case 'rendering':
      case 'encoding':
        return (
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
        );
      case 'completed':
        return <CheckCircle2 className="w-4 h-4 text-green-600" />;
      case 'failed':
        return <AlertCircle className="w-4 h-4 text-red-600" />;
      case 'cancelled':
        return <X className="w-4 h-4 text-gray-600" />;
      default:
        return <Clock className="w-4 h-4 text-gray-600" />;
    }
  };

  const getStatusColor = (status: JobStatus) => {
    switch (status) {
      case 'queued':
        return 'text-yellow-600';
      case 'analyzing':
      case 'processing':
      case 'rendering':
      case 'encoding':
        return 'text-blue-600';
      case 'completed':
        return 'text-green-600';
      case 'failed':
        return 'text-red-600';
      case 'cancelled':
        return 'text-gray-600';
      default:
        return 'text-gray-600';
    }
  };

  const getStatusText = (status: JobStatus) => {
    switch (status) {
      case 'queued':
        return 'Queued';
      case 'analyzing':
        return 'Analyzing DPI';
      case 'processing':
        return 'Processing';
      case 'rendering':
        return 'Rendering';
      case 'encoding':
        return 'Encoding';
      case 'completed':
        return 'Completed';
      case 'failed':
        return 'Failed';
      case 'cancelled':
        return 'Cancelled';
      default:
        return 'Unknown';
    }
  };

  const isActive = (status: JobStatus) => {
    return ['analyzing', 'processing', 'rendering', 'encoding'].includes(status);
  };

  const canCancel = (status: JobStatus) => {
    return ['queued', 'analyzing', 'processing', 'rendering', 'encoding'].includes(status);
  };

  if (jobs.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <File className="w-12 h-12 mx-auto mb-4 opacity-50" />
        <p>No files in queue</p>
        <p className="text-sm">Upload files to get started</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Processing Queue</h3>
        <span className="text-sm text-muted-foreground">
          {jobs.length} file{jobs.length !== 1 ? 's' : ''}
        </span>
      </div>
      
      <div className="space-y-2 max-h-96 overflow-y-auto">
        {jobs.map((job) => (
          <div
            key={job.id}
            className={cn(
              "border rounded-lg p-4 transition-colors",
              isActive(job.status) && "border-blue-200 bg-blue-50",
              job.status === 'completed' && "border-green-200 bg-green-50",
              job.status === 'failed' && "border-red-200 bg-red-50"
            )}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-start space-x-3 flex-1 min-w-0">
                <div className="flex-shrink-0 mt-0.5">
                  {getStatusIcon(job.status)}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2">
                    <File className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                    <span className="text-sm font-medium truncate">
                      {job.fileInfo.name}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {formatFileSize(job.fileInfo.size)}
                    </span>
                  </div>
                  
                  <div className="mt-1 flex items-center space-x-4">
                    <span className={cn("text-sm", getStatusColor(job.status))}>
                      {getStatusText(job.status)}
                    </span>
                    
                    {job.analysis && (
                      <span className="text-xs text-muted-foreground">
                        Avg DPI: {Math.round(job.analysis.averageDPI)}
                      </span>
                    )}
                    
                    {job.result && (
                      <span className="text-xs text-green-600">
                        {formatFileSize(job.result.processedSize)} 
                        ({job.result.compressionRatio.toFixed(1)}x compression)
                      </span>
                    )}
                  </div>
                  
                  {isActive(job.status) && (
                    <div className="mt-2">
                      <div className="flex items-center space-x-2">
                        <div className="flex-1 bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                            style={{ width: `${job.progress}%` }}
                          />
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {Math.round(job.progress)}%
                        </span>
                      </div>
                    </div>
                  )}
                  
                  {job.error && (
                    <div className="mt-2">
                      <p className="text-xs text-red-600">{job.error}</p>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="flex items-center space-x-1 ml-4">
                {job.status === 'queued' && (
                  <button
                    onClick={() => onConfigure(job.id)}
                    className="p-2 bg-gray-100 hover:bg-gray-200 text-gray-700 hover:text-gray-900 rounded transition-colors border border-gray-200 hover:border-gray-300"
                    title="Configure processing options"
                  >
                    <Settings className="w-4 h-4" />
                  </button>
                )}
                
                {job.status === 'completed' && job.result && (
                  <>
                    <button
                      onClick={() => onPreview(job.id)}
                      className="p-2 bg-blue-100 hover:bg-blue-200 text-blue-700 hover:text-blue-900 rounded transition-colors border border-blue-200 hover:border-blue-300"
                      title="Preview result"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onDownload(job.id)}
                      className="p-2 bg-green-100 hover:bg-green-200 text-green-700 hover:text-green-900 rounded transition-colors border border-green-200 hover:border-green-300"
                      title="Download processed file"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  </>
                )}
                
                {job.status === 'failed' && (
                  <button
                    onClick={() => onRetry(job.id)}
                    className="p-2 bg-orange-100 hover:bg-orange-200 text-orange-700 hover:text-orange-900 rounded transition-colors border border-orange-200 hover:border-orange-300"
                    title="Retry processing"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                )}
                
                {canCancel(job.status) && (
                  <button
                    onClick={() => onCancel(job.id)}
                    className="p-2 bg-red-100 hover:bg-red-200 text-red-700 hover:text-red-900 rounded transition-colors border border-red-200 hover:border-red-300"
                    title="Cancel processing"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                
                {!isActive(job.status) && (
                  <button
                    onClick={() => onRemove(job.id)}
                    className="p-2 bg-gray-100 hover:bg-gray-200 text-gray-700 hover:text-gray-900 rounded transition-colors border border-gray-200 hover:border-gray-300"
                    title="Remove from queue"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
