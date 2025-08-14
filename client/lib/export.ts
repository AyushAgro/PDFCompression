import JSZip from 'jszip';
import { ProcessingJob, BatchExportOptions } from '@shared/types';
import { formatFileSize } from './fileGuards';

export interface ExportProgress {
  current: number;
  total: number;
  currentFile?: string;
}

export class ExportManager {
  async exportSingle(job: ProcessingJob): Promise<void> {
    if (!job.result) {
      throw new Error('No processed result available for download');
    }

    const blob = job.result.blob;
    const filename = this.generateFileName(job);
    
    this.downloadBlob(blob, filename);
  }

  async exportBatch(
    jobs: ProcessingJob[], 
    options: BatchExportOptions,
    onProgress?: (progress: ExportProgress) => void
  ): Promise<void> {
    const completedJobs = jobs.filter(job => job.status === 'completed' && job.result);
    
    if (completedJobs.length === 0) {
      throw new Error('No completed jobs to export');
    }

    if (options.format === 'zip') {
      await this.exportAsZip(completedJobs, options, onProgress);
    } else {
      await this.exportIndividual(completedJobs, options, onProgress);
    }
  }

  private async exportAsZip(
    jobs: ProcessingJob[], 
    options: BatchExportOptions,
    onProgress?: (progress: ExportProgress) => void
  ): Promise<void> {
    const zip = new JSZip();
    
    // Create folders for organization
    const processedFolder = zip.folder('processed');
    const originalFolder = options.includeOriginals ? zip.folder('originals') : null;
    
    for (let i = 0; i < jobs.length; i++) {
      const job = jobs[i];
      
      onProgress?.({
        current: i + 1,
        total: jobs.length,
        currentFile: job.fileInfo.name
      });
      
      if (job.result) {
        // Add processed file
        const processedFilename = this.generateFileName(job, options.namingPattern);
        processedFolder?.file(processedFilename, job.result.blob);
        
        // Add original file if requested
        if (options.includeOriginals && originalFolder) {
          originalFolder.file(job.fileInfo.name, job.fileInfo.file);
        }
      }
    }
    
    // Add metadata file
    const metadata = this.generateMetadata(jobs);
    zip.file('processing_report.json', JSON.stringify(metadata, null, 2));
    
    onProgress?.({
      current: jobs.length,
      total: jobs.length,
      currentFile: 'Generating ZIP...'
    });
    
    // Generate and download ZIP
    const zipBlob = await zip.generateAsync({
      type: 'blob',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 }
    });
    
    const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
    const zipFilename = `pdf-dpi-analyzer-batch-${timestamp}.zip`;
    
    this.downloadBlob(zipBlob, zipFilename);
  }

  private async exportIndividual(
    jobs: ProcessingJob[], 
    options: BatchExportOptions,
    onProgress?: (progress: ExportProgress) => void
  ): Promise<void> {
    for (let i = 0; i < jobs.length; i++) {
      const job = jobs[i];
      
      onProgress?.({
        current: i + 1,
        total: jobs.length,
        currentFile: job.fileInfo.name
      });
      
      if (job.result) {
        await new Promise(resolve => setTimeout(resolve, 100)); // Small delay between downloads
        
        const filename = this.generateFileName(job, options.namingPattern);
        this.downloadBlob(job.result.blob, filename);
        
        if (options.includeOriginals) {
          this.downloadBlob(job.fileInfo.file, `original_${job.fileInfo.name}`);
        }
      }
    }
  }

  private generateFileName(job: ProcessingJob, pattern?: string): string {
    if (!job.result) return job.fileInfo.name;
    
    const originalName = job.fileInfo.name;
    const nameWithoutExt = originalName.replace(/\.[^/.]+$/, '');
    const ext = this.getExtensionForFormat(job.options.outputFormat);
    
    if (pattern) {
      return pattern
        .replace('{name}', nameWithoutExt)
        .replace('{dpi}', Math.round(job.result.dpiAchieved).toString())
        .replace('{size}', formatFileSize(job.result.processedSize))
        .replace('{compression}', job.result.compressionRatio.toFixed(1))
        + ext;
    }
    
    // Default naming: originalname_300dpi_processed.pdf
    const dpi = Math.round(job.result.dpiAchieved);
    return `${nameWithoutExt}_${dpi}dpi_processed${ext}`;
  }

  private getExtensionForFormat(format: string): string {
    switch (format.toLowerCase()) {
      case 'pdf':
        return '.pdf';
      case 'png':
        return '.png';
      case 'jpg':
      case 'jpeg':
        return '.jpg';
      case 'webp':
        return '.webp';
      default:
        return '.pdf';
    }
  }

  private generateMetadata(jobs: ProcessingJob[]) {
    const completedJobs = jobs.filter(job => job.status === 'completed' && job.result);
    
    const totalOriginalSize = completedJobs.reduce((sum, job) => sum + job.result!.originalSize, 0);
    const totalProcessedSize = completedJobs.reduce((sum, job) => sum + job.result!.processedSize, 0);
    const averageCompression = totalOriginalSize / totalProcessedSize;
    
    return {
      generated: new Date().toISOString(),
      tool: 'PDF DPI Analyzer & Fixer',
      summary: {
        totalFiles: completedJobs.length,
        totalOriginalSize: formatFileSize(totalOriginalSize),
        totalProcessedSize: formatFileSize(totalProcessedSize),
        averageCompression: `${averageCompression.toFixed(1)}x`,
        spaceSaved: formatFileSize(totalOriginalSize - totalProcessedSize),
        spaceSavedPercentage: `${(((totalOriginalSize - totalProcessedSize) / totalOriginalSize) * 100).toFixed(1)}%`
      },
      files: completedJobs.map(job => ({
        original: {
          name: job.fileInfo.name,
          size: formatFileSize(job.fileInfo.size),
          type: job.fileInfo.type
        },
        processed: {
          size: formatFileSize(job.result!.processedSize),
          dpi: Math.round(job.result!.dpiAchieved),
          compression: `${job.result!.compressionRatio.toFixed(1)}x`,
          format: job.options.outputFormat
        },
        options: {
          targetDPI: job.options.targetDPI,
          maxSizeMB: job.options.maxSizeMB,
          quality: job.options.quality,
          editsApplied: job.options.edits.length
        },
        analysis: job.analysis ? {
          averageDPI: Math.round(job.analysis.averageDPI),
          pageCount: job.analysis.pages.length,
          imageCount: job.analysis.images.length
        } : null,
        processingTime: job.updatedAt - job.createdAt
      }))
    };
  }

  private downloadBlob(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // Clean up the URL after a short delay
    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
  }
}

export const exportManager = new ExportManager();
