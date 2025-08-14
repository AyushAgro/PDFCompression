import { PDFDocument, rgb, degrees, StandardFonts } from 'pdf-lib';
import { EditOperation } from '@shared/types';

self.onmessage = async (event) => {
  const { type, jobId, pages, options, originalPdfData } = event.data;
  
  if (type !== 'BUILD_PDF') {
    return;
  }
  
  try {
    postProgress(jobId, 10, 'processing', 'Creating PDF document...');
    
    const pdfDoc = await PDFDocument.create();
    
    // Embed standard font for text operations
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    
    postProgress(jobId, 20, 'processing', 'Adding pages...');
    
    // Add pages from rendered blobs
    for (let i = 0; i < pages.length; i++) {
      const pageBlob = pages[i];
      const pageArrayBuffer = await pageBlob.arrayBuffer();
      
      let embeddedImage;
      if (pageBlob.type === 'image/png') {
        embeddedImage = await pdfDoc.embedPng(pageArrayBuffer);
      } else if (pageBlob.type === 'image/jpeg') {
        embeddedImage = await pdfDoc.embedJpg(pageArrayBuffer);
      } else {
        // Convert to PNG if unknown format
        const canvas = new OffscreenCanvas(1, 1);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const bitmap = await createImageBitmap(pageBlob);
          canvas.width = bitmap.width;
          canvas.height = bitmap.height;
          ctx.drawImage(bitmap, 0, 0);
          const pngBlob = await canvas.convertToBlob({ type: 'image/png' });
          const pngArrayBuffer = await pngBlob.arrayBuffer();
          embeddedImage = await pdfDoc.embedPng(pngArrayBuffer);
          bitmap.close();
        } else {
          throw new Error('Failed to convert unknown image format');
        }
      }
      
      const page = pdfDoc.addPage([embeddedImage.width, embeddedImage.height]);
      page.drawImage(embeddedImage, {
        x: 0,
        y: 0,
        width: embeddedImage.width,
        height: embeddedImage.height,
      });
      
      // Apply edit operations to this page
      if (options.enableEdits) {
        await applyEditsToPage(page, i + 1, options.edits, font, embeddedImage.width, embeddedImage.height);
      }
      
      const progress = 20 + ((i / pages.length) * 60);
      postProgress(jobId, progress, 'processing', `Added page ${i + 1}/${pages.length}`);
    }
    
    postProgress(jobId, 85, 'processing', 'Finalizing PDF...');
    
    // Set PDF metadata
    pdfDoc.setTitle('Processed by PDF DPI Analyzer');
    pdfDoc.setCreator('PDF DPI Analyzer & Fixer');
    pdfDoc.setProducer('PDF DPI Analyzer & Fixer');
    pdfDoc.setCreationDate(new Date());
    pdfDoc.setModificationDate(new Date());
    
    postProgress(jobId, 95, 'processing', 'Generating final PDF...');
    
    const pdfBytes = await pdfDoc.save();
    const pdfBlob = new Blob([pdfBytes], { type: 'application/pdf' });
    
    postProgress(jobId, 100, 'processing', 'PDF build complete');
    
    self.postMessage({
      type: 'PDF_BUILD_COMPLETE',
      jobId,
      pdfBlob,
      pageCount: pages.length,
      finalSize: pdfBlob.size
    });
    
  } catch (error) {
    self.postMessage({
      type: 'ERROR',
      jobId,
      error: error instanceof Error ? error.message : 'Unknown error during PDF building'
    });
  }
};

async function applyEditsToPage(
  page: any, 
  pageNumber: number, 
  edits: EditOperation[], 
  font: any,
  pageWidth: number,
  pageHeight: number
) {
  for (const edit of edits) {
    // Skip if this edit doesn't apply to this page
    if (edit.pageNumbers && !edit.pageNumbers.includes(pageNumber)) {
      continue;
    }
    
    try {
      switch (edit.type) {
        case 'rotate':
          await applyRotation(page, edit.params);
          break;
        case 'crop':
          await applyCrop(page, edit.params, pageWidth, pageHeight);
          break;
        case 'watermark':
          await applyWatermark(page, edit.params, font, pageWidth, pageHeight);
          break;
        case 'pageNumbers':
          await applyPageNumbers(page, edit.params, font, pageNumber, pageWidth, pageHeight);
          break;
        case 'addText':
          await applyAddText(page, edit.params, font, pageWidth, pageHeight);
          break;
        case 'whiteout':
          await applyWhiteout(page, edit.params, pageWidth, pageHeight);
          break;
      }
    } catch (error) {
      console.warn(`Failed to apply edit ${edit.type} to page ${pageNumber}:`, error);
    }
  }
}

async function applyRotation(page: any, params: any) {
  const rotation = params.degrees || 0;
  if (rotation !== 0) {
    page.setRotation(degrees(rotation));
  }
}

async function applyCrop(page: any, params: any, pageWidth: number, pageHeight: number) {
  // Note: PDF-lib doesn't support true cropping, but we can overlay a white rectangle
  const { left = 0, top = 0, right = pageWidth, bottom = pageHeight } = params;
  
  // Draw white rectangles to "crop" by covering unwanted areas
  if (left > 0) {
    page.drawRectangle({
      x: 0,
      y: 0,
      width: left,
      height: pageHeight,
      color: rgb(1, 1, 1), // White
    });
  }
  
  if (top > 0) {
    page.drawRectangle({
      x: 0,
      y: pageHeight - top,
      width: pageWidth,
      height: top,
      color: rgb(1, 1, 1),
    });
  }
  
  if (right < pageWidth) {
    page.drawRectangle({
      x: right,
      y: 0,
      width: pageWidth - right,
      height: pageHeight,
      color: rgb(1, 1, 1),
    });
  }
  
  if (bottom < pageHeight) {
    page.drawRectangle({
      x: 0,
      y: 0,
      width: pageWidth,
      height: bottom,
      color: rgb(1, 1, 1),
    });
  }
}

async function applyWatermark(page: any, params: any, font: any, pageWidth: number, pageHeight: number) {
  const { text = 'WATERMARK', opacity = 0.3, fontSize = 48, color = [0.5, 0.5, 0.5] } = params;
  
  page.drawText(text, {
    x: pageWidth / 4,
    y: pageHeight / 2,
    size: fontSize,
    font: font,
    color: rgb(color[0], color[1], color[2]),
    opacity: opacity,
    rotate: degrees(45),
  });
}

async function applyPageNumbers(page: any, params: any, font: any, pageNumber: number, pageWidth: number, pageHeight: number) {
  const { 
    position = 'bottom-right', 
    fontSize = 12, 
    color = [0, 0, 0],
    format = '{page}'
  } = params;
  
  const text = format.replace('{page}', pageNumber.toString());
  
  let x, y;
  switch (position) {
    case 'top-left':
      x = 20;
      y = pageHeight - 20;
      break;
    case 'top-right':
      x = pageWidth - 60;
      y = pageHeight - 20;
      break;
    case 'bottom-left':
      x = 20;
      y = 20;
      break;
    case 'bottom-right':
    default:
      x = pageWidth - 60;
      y = 20;
      break;
  }
  
  page.drawText(text, {
    x,
    y,
    size: fontSize,
    font: font,
    color: rgb(color[0], color[1], color[2]),
  });
}

async function applyAddText(page: any, params: any, font: any, pageWidth: number, pageHeight: number) {
  const { 
    text = '', 
    x = 100, 
    y = 100, 
    fontSize = 12, 
    color = [0, 0, 0],
    rotation = 0
  } = params;
  
  page.drawText(text, {
    x: Math.max(0, Math.min(x, pageWidth)),
    y: Math.max(0, Math.min(y, pageHeight)),
    size: fontSize,
    font: font,
    color: rgb(color[0], color[1], color[2]),
    rotate: degrees(rotation),
  });
}

async function applyWhiteout(page: any, params: any, pageWidth: number, pageHeight: number) {
  const { x = 0, y = 0, width = 100, height = 100 } = params;
  
  page.drawRectangle({
    x: Math.max(0, Math.min(x, pageWidth)),
    y: Math.max(0, Math.min(y, pageHeight)),
    width: Math.min(width, pageWidth - x),
    height: Math.min(height, pageHeight - y),
    color: rgb(1, 1, 1), // White
  });
}

function postProgress(jobId: string, progress: number, status: string, message?: string) {
  self.postMessage({
    type: 'PROGRESS',
    jobId,
    progress,
    status,
    message
  });
}
