import { beforeAll, vi } from 'vitest';

// Mock browser APIs that aren't available in test environment
beforeAll(() => {
  // Mock URL.createObjectURL and revokeObjectURL
  global.URL = {
    createObjectURL: vi.fn(() => 'mock-object-url'),
    revokeObjectURL: vi.fn(),
  } as any;

  // Mock File API
  global.File = class MockFile {
    name: string;
    size: number;
    type: string;
    lastModified: number;
    arrayBuffer: () => Promise<ArrayBuffer>;

    constructor(bits: BlobPart[], filename: string, options: FilePropertyBag = {}) {
      this.name = filename;
      this.type = options.type || '';
      this.lastModified = options.lastModified || Date.now();
      this.size = new Blob(bits).size;
      this.arrayBuffer = async () => new ArrayBuffer(this.size);
    }
  } as any;

  // Mock Image for DPI analysis
  global.Image = class MockImage {
    onerror: (() => void) | null = null;
    src: string = '';
    naturalWidth: number = 2400;
    naturalHeight: number = 3000;
    private _onload: (() => void) | null = null;

    set onload(handler: (() => void) | null) {
      this._onload = handler;
      // Trigger onload after setting src
      setTimeout(() => {
        if (this._onload && this.src) {
          this._onload();
        }
      }, 0);
    }

    get onload() {
      return this._onload;
    }
  } as any;

  // Mock Worker
  global.Worker = class MockWorker {
    onmessage: ((event: MessageEvent) => void) | null = null;
    postMessage = vi.fn();
    terminate = vi.fn();
    
    constructor(scriptURL: string) {
      // Mock worker functionality
    }
  } as any;
});
