import { 
  ProcessingJob, 
  JobStatus, 
  FileInfo, 
  ProcessingOptions, 
  DPIAnalysis,
  ProcessingResult,
  ProgressUpdate
} from '@shared/types';
import { createFileInfo } from './fileGuards';
import Emittery from 'emittery';

export interface BatchQueueEvents {
  jobAdded: { job: ProcessingJob };
  jobUpdated: { job: ProcessingJob };
  jobCompleted: { job: ProcessingJob };
  jobFailed: { job: ProcessingJob; error: string };
  queueEmpty: void;
  progress: ProgressUpdate;
}

export class BatchQueue extends Emittery<BatchQueueEvents> {
  private jobs = new Map<string, ProcessingJob>();
  private workers = new Map<string, Worker>();
  private isProcessing = false;
  private concurrency = 2; // Process 2 files simultaneously
  private activeJobs = new Set<string>();

  constructor() {
    super();
    this.initializeWorkers();
  }

  private initializeWorkers() {
    // Initialize workers with static imports
    const dpiWorker = new Worker(
      new URL('../workers/dpi.worker.ts', import.meta.url),
      { type: 'module' }
    );
    const renderWorker = new Worker(
      new URL('../workers/render.worker.ts', import.meta.url),
      { type: 'module' }
    );
    const encodeWorker = new Worker(
      new URL('../workers/encode.worker.ts', import.meta.url),
      { type: 'module' }
    );
    const pdfbuildWorker = new Worker(
      new URL('../workers/pdfbuild.worker.ts', import.meta.url),
      { type: 'module' }
    );

    const workers = [
      { name: 'dpi', worker: dpiWorker },
      { name: 'render', worker: renderWorker },
      { name: 'encode', worker: encodeWorker },
      { name: 'pdfbuild', worker: pdfbuildWorker }
    ];

    workers.forEach(({ name, worker }) => {
      worker.onmessage = (event) => {
        this.handleWorkerMessage(event.data);
      };

      worker.onerror = (error) => {
        console.error(`Worker ${name} error:`, error);
      };

      this.workers.set(name, worker);
    });
  }

  addFiles(files: File[], options: ProcessingOptions): string[] {
    const jobIds: string[] = [];
    
    files.forEach(file => {
      const fileInfo = createFileInfo(file);
      const job: ProcessingJob = {
        id: fileInfo.id,
        fileInfo,
        analysis: null,
        options: { ...options },
        status: 'queued',
        progress: 0,
        error: null,
        result: null,
        createdAt: Date.now(),
        updatedAt: Date.now()
      };
      
      this.jobs.set(job.id, job);
      jobIds.push(job.id);
      
      this.emit('jobAdded', { job });
    });
    
    if (!this.isProcessing) {
      this.startProcessing();
    }
    
    return jobIds;
  }

  getJob(jobId: string): ProcessingJob | undefined {
    return this.jobs.get(jobId);
  }

  getAllJobs(): ProcessingJob[] {
    return Array.from(this.jobs.values()).sort((a, b) => a.createdAt - b.createdAt);
  }

  cancelJob(jobId: string): boolean {
    const job = this.jobs.get(jobId);
    if (!job) return false;
    
    if (['queued', 'analyzing', 'processing', 'rendering', 'encoding'].includes(job.status)) {
      this.updateJob(jobId, { 
        status: 'cancelled',
        error: 'Cancelled by user'
      });
      
      this.activeJobs.delete(jobId);
      return true;
    }
    
    return false;
  }

  removeJob(jobId: string): boolean {
    const job = this.jobs.get(jobId);
    if (!job) return false;
    
    if (!['analyzing', 'processing', 'rendering', 'encoding'].includes(job.status)) {
      this.jobs.delete(jobId);
      this.activeJobs.delete(jobId);
      return true;
    }
    
    return false;
  }

  retryJob(jobId: string): boolean {
    const job = this.jobs.get(jobId);
    if (!job || job.status !== 'failed') return false;
    
    this.updateJob(jobId, {
      status: 'queued',
      progress: 0,
      error: null,
      result: null
    });
    
    if (!this.isProcessing) {
      this.startProcessing();
    }
    
    return true;
  }

  updateJobOptions(jobId: string, options: ProcessingOptions): boolean {
    const job = this.jobs.get(jobId);
    if (!job || job.status !== 'queued') return false;
    
    this.updateJob(jobId, { options });
    return true;
  }

  private async startProcessing() {
    this.isProcessing = true;
    
    while (this.hasQueuedJobs() || this.activeJobs.size > 0) {
      // Start new jobs up to concurrency limit
      while (this.activeJobs.size < this.concurrency && this.hasQueuedJobs()) {
        const nextJob = this.getNextQueuedJob();
        if (nextJob) {
          this.activeJobs.add(nextJob.id);
          this.processJob(nextJob.id);
        }
      }
      
      // Wait a bit before checking again
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    this.isProcessing = false;
    this.emit('queueEmpty');
  }

  private hasQueuedJobs(): boolean {
    return Array.from(this.jobs.values()).some(job => job.status === 'queued');
  }

  private getNextQueuedJob(): ProcessingJob | null {
    return Array.from(this.jobs.values())
      .filter(job => job.status === 'queued')
      .sort((a, b) => a.createdAt - b.createdAt)[0] || null;
  }

  private async processJob(jobId: string) {
    try {
      const job = this.jobs.get(jobId);
      if (!job) return;

      // Step 1: Analyze DPI
      await this.analyzeDPI(jobId);
      
      // Step 2: Process based on file type
      if (job.options.outputFormat === 'pdf' && job.fileInfo.type === 'application/pdf') {
        await this.processPDF(jobId);
      } else {
        await this.processImage(jobId);
      }
      
      // Mark as completed
      this.updateJob(jobId, { 
        status: 'completed',
        progress: 100
      });
      
      const completedJob = this.jobs.get(jobId)!;
      this.emit('jobCompleted', { job: completedJob });
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown processing error';
      this.updateJob(jobId, {
        status: 'failed',
        error: errorMessage
      });
      
      const failedJob = this.jobs.get(jobId)!;
      this.emit('jobFailed', { job: failedJob, error: errorMessage });
      
    } finally {
      this.activeJobs.delete(jobId);
    }
  }

  private async analyzeDPI(jobId: string): Promise<void> {
    const job = this.jobs.get(jobId);
    if (!job) throw new Error('Job not found');
    
    this.updateJob(jobId, { status: 'analyzing', progress: 0 });
    
    return new Promise((resolve, reject) => {
      const worker = this.workers.get('dpi');
      if (!worker) {
        reject(new Error('DPI worker not available'));
        return;
      }
      
      const timeout = setTimeout(() => {
        reject(new Error('DPI analysis timeout'));
      }, 30000); // 30 second timeout
      
      const handleMessage = (event: MessageEvent) => {
        if (event.data.jobId !== jobId) return;
        
        if (event.data.type === 'DPI_ANALYSIS_COMPLETE') {
          clearTimeout(timeout);
          worker.removeEventListener('message', handleMessage);
          
          this.updateJob(jobId, { 
            analysis: event.data.analysis,
            progress: 20
          });
          
          resolve();
        } else if (event.data.type === 'ERROR') {
          clearTimeout(timeout);
          worker.removeEventListener('message', handleMessage);
          reject(new Error(event.data.error));
        } else if (event.data.type === 'PROGRESS') {
          this.updateJobProgress(jobId, event.data);
        }
      };
      
      worker.addEventListener('message', handleMessage);
      worker.postMessage({
        type: 'ANALYZE_DPI',
        jobId,
        file: job.fileInfo.file
      });
    });
  }

  private async processPDF(jobId: string): Promise<void> {
    // For PDF processing, we'll implement a simplified version
    // In a full implementation, this would coordinate multiple workers
    
    const job = this.jobs.get(jobId);
    if (!job) throw new Error('Job not found');
    
    this.updateJob(jobId, { status: 'processing', progress: 40 });
    
    // For now, create a mock result
    const mockResult: ProcessingResult = {
      originalSize: job.fileInfo.size,
      processedSize: Math.round(job.fileInfo.size * 0.7), // 30% compression
      compressionRatio: 1.43,
      dpiAchieved: job.options.targetDPI,
      blob: job.fileInfo.file, // In reality, this would be the processed blob
      preview: URL.createObjectURL(job.fileInfo.file) // Mock preview
    };
    
    this.updateJob(jobId, { 
      result: mockResult,
      progress: 90
    });
  }

  private async processImage(jobId: string): Promise<void> {
    // Similar to PDF processing, simplified for now
    const job = this.jobs.get(jobId);
    if (!job) throw new Error('Job not found');
    
    this.updateJob(jobId, { status: 'processing', progress: 40 });
    
    // Mock image processing
    const mockResult: ProcessingResult = {
      originalSize: job.fileInfo.size,
      processedSize: Math.round(job.fileInfo.size * 0.6), // 40% compression
      compressionRatio: 1.67,
      dpiAchieved: job.options.targetDPI,
      blob: job.fileInfo.file,
      preview: URL.createObjectURL(job.fileInfo.file)
    };
    
    this.updateJob(jobId, { 
      result: mockResult,
      progress: 90
    });
  }

  private updateJob(jobId: string, updates: Partial<ProcessingJob>) {
    const job = this.jobs.get(jobId);
    if (!job) return;
    
    const updatedJob = {
      ...job,
      ...updates,
      updatedAt: Date.now()
    };
    
    this.jobs.set(jobId, updatedJob);
    this.emit('jobUpdated', { job: updatedJob });
  }

  private updateJobProgress(jobId: string, progressData: ProgressUpdate) {
    this.updateJob(jobId, {
      progress: progressData.progress,
      status: progressData.status
    });
    
    this.emit('progress', progressData);
  }

  private handleWorkerMessage(data: any) {
    // Handle worker messages generically
    if (data.type === 'PROGRESS') {
      this.updateJobProgress(data.jobId, data);
    } else if (data.type === 'ERROR') {
      const job = this.jobs.get(data.jobId);
      if (job) {
        this.updateJob(data.jobId, {
          status: 'failed',
          error: data.error
        });
      }
    }
  }

  destroy() {
    // Clean up workers
    this.workers.forEach(worker => {
      worker.terminate();
    });
    this.workers.clear();
    this.jobs.clear();
    this.activeJobs.clear();
  }
}
