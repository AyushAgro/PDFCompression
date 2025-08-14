import { describe, it, expect, beforeEach } from 'vitest';
import {
  calculateDPI,
  calculatePDFPageDPI,
  calculateOptimalRenderSize,
  estimateImageDPI,
  pointsToInches,
  inchesToPoints,
  calculateTargetScale,
  recommendProcessingSettings
} from '../client/lib/pdfDpiMath';

describe('DPI Calculation Functions', () => {
  describe('calculateDPI', () => {
    it('should calculate correct DPI for standard scenarios', () => {
      // Test case: 300 DPI image (2400x3000 pixels on 8x10 inches)
      const result = calculateDPI(2400, 3000, 8, 10);
      expect(result.dpi).toBe(300);
      expect(result.widthPixels).toBe(2400);
      expect(result.heightPixels).toBe(3000);
      expect(result.widthInches).toBe(8);
      expect(result.heightInches).toBe(10);
    });

    it('should use minimum DPI when width and height DPI differ', () => {
      // Test case: Different DPI in width vs height
      const result = calculateDPI(2400, 2160, 8, 6); // 300 DPI width, 360 DPI height
      expect(result.dpi).toBe(300); // Should use the lower value
    });

    it('should handle edge cases correctly', () => {
      // Very high DPI
      const highDPI = calculateDPI(6000, 6000, 10, 10);
      expect(highDPI.dpi).toBe(600);

      // Very low DPI
      const lowDPI = calculateDPI(720, 720, 10, 10);
      expect(lowDPI.dpi).toBe(72);
    });
  });

  describe('pointsToInches and inchesToPoints', () => {
    it('should convert points to inches correctly', () => {
      expect(pointsToInches(72)).toBe(1);
      expect(pointsToInches(144)).toBe(2);
      expect(pointsToInches(36)).toBe(0.5);
    });

    it('should convert inches to points correctly', () => {
      expect(inchesToPoints(1)).toBe(72);
      expect(inchesToPoints(2)).toBe(144);
      expect(inchesToPoints(0.5)).toBe(36);
    });

    it('should be inverse operations', () => {
      const inches = 8.5;
      expect(pointsToInches(inchesToPoints(inches))).toBeCloseTo(inches);
    });
  });

  describe('calculatePDFPageDPI', () => {
    it('should calculate correct DPI for PDF pages', () => {
      // Test case: 8.5x11 inch page (612x792 points) rendered at 300 DPI
      const pageWidth = 612; // 8.5 inches * 72 points/inch
      const pageHeight = 792; // 11 inches * 72 points/inch
      const renderWidth = 2550; // 8.5 inches * 300 DPI
      const renderHeight = 3300; // 11 inches * 300 DPI

      const result = calculatePDFPageDPI(pageWidth, pageHeight, renderWidth, renderHeight);
      expect(result.dpi).toBeCloseTo(300, 1);
    });

    it('should handle A4 page size correctly', () => {
      // A4 page: 8.27 x 11.69 inches = 595 x 842 points
      const pageWidth = 595;
      const pageHeight = 842;
      // For 300 DPI: 8.27 * 300 = 2481, 11.69 * 300 = 3507
      const renderWidth = 2481; // Correct 300 DPI render for A4 width
      const renderHeight = 3507; // Correct 300 DPI render for A4 height

      const result = calculatePDFPageDPI(pageWidth, pageHeight, renderWidth, renderHeight);
      expect(result.dpi).toBeCloseTo(300, 0); // Allow ±0.5 DPI tolerance for A4
    });
  });

  describe('calculateOptimalRenderSize', () => {
    it('should calculate correct render dimensions for target DPI', () => {
      // 8.5x11 inch page at 300 DPI should be 2550x3300 pixels
      const result = calculateOptimalRenderSize(612, 792, 300);
      expect(result.width).toBe(2550);
      expect(result.height).toBe(3300);
    });

    it('should handle different target DPI values', () => {
      const page612x792 = { width: 612, height: 792 }; // 8.5x11 inches
      
      const dpi150 = calculateOptimalRenderSize(page612x792.width, page612x792.height, 150);
      expect(dpi150.width).toBe(1275);
      expect(dpi150.height).toBe(1650);

      const dpi600 = calculateOptimalRenderSize(page612x792.width, page612x792.height, 600);
      expect(dpi600.width).toBe(5100);
      expect(dpi600.height).toBe(6600);
    });
  });

  describe('estimateImageDPI', () => {
    it('should calculate DPI when physical dimensions are provided', () => {
      // 2400x3000 pixel image on 8x10 inches = 300 DPI
      const dpi = estimateImageDPI(2400, 3000, 8, 10);
      expect(dpi).toBe(300);
    });

    it('should estimate DPI when no physical dimensions provided', () => {
      // High resolution image should be estimated as 300 DPI
      const highResDPI = estimateImageDPI(2400, 3000);
      expect(highResDPI).toBe(300);

      // Medium resolution should be 150 DPI
      const medResDPI = estimateImageDPI(1200, 1500);
      expect(medResDPI).toBe(150);

      // Low resolution should be 72 DPI
      const lowResDPI = estimateImageDPI(800, 600);
      expect(lowResDPI).toBe(72);
    });
  });

  describe('calculateTargetScale', () => {
    it('should calculate correct scaling factors', () => {
      // Scale from 150 DPI to 300 DPI = 2x scale
      const result = calculateTargetScale(150, 300, 1200, 1600);
      expect(result.scaleX).toBe(2);
      expect(result.scaleY).toBe(2);
      expect(result.newWidth).toBe(2400);
      expect(result.newHeight).toBe(3200);
    });

    it('should handle downscaling', () => {
      // Scale from 600 DPI to 300 DPI = 0.5x scale
      const result = calculateTargetScale(600, 300, 4800, 6000);
      expect(result.scaleX).toBe(0.5);
      expect(result.scaleY).toBe(0.5);
      expect(result.newWidth).toBe(2400);
      expect(result.newHeight).toBe(3000);
    });
  });

  describe('recommendProcessingSettings', () => {
    it('should recommend appropriate settings for low DPI files', () => {
      // Low DPI file should get enhanced to 150 DPI minimum
      const result = recommendProcessingSettings(72, 5 * 1024 * 1024, 1);
      expect(result.targetDPI).toBe(150);
      expect(result.processingMode).toBe('fast');
    });

    it('should recommend preservation for high DPI files', () => {
      // High DPI file should be preserved but capped at 600 DPI
      const result = recommendProcessingSettings(800, 10 * 1024 * 1024, 1);
      expect(result.targetDPI).toBe(600);
      expect(result.processingMode).toBe('quality');
    });

    it('should adjust for large files', () => {
      // Large files should get more aggressive compression
      const result = recommendProcessingSettings(300, 60 * 1024 * 1024, 1);
      expect(result.quality).toBe(0.75);
      expect(result.processingMode).toBe('fast');
    });

    it('should adjust for multi-page documents', () => {
      // Many pages should get faster processing
      const result = recommendProcessingSettings(300, 20 * 1024 * 1024, 150);
      expect(result.quality).toBe(0.8);
      expect(result.processingMode).toBe('fast');
    });
  });
});

describe('Integration Tests - Real World Scenarios', () => {
  describe('Amazon KDP Requirements', () => {
    it('should handle typical book cover scenario', () => {
      // Book cover: 6x9 inches at 72 DPI needs enhancement to 300 DPI
      const currentDPI = 72;
      const targetDPI = 300;
      
      // Cover dimensions in points (6x9 inches)
      const coverWidth = 432; // 6 * 72
      const coverHeight = 648; // 9 * 72
      
      const optimalSize = calculateOptimalRenderSize(coverWidth, coverHeight, targetDPI);
      expect(optimalSize.width).toBe(1800); // 6 * 300
      expect(optimalSize.height).toBe(2700); // 9 * 300
      
      const scaling = calculateTargetScale(currentDPI, targetDPI, 432, 648);
      expect(scaling.scaleX).toBeCloseTo(4.17, 1); // 300/72 ≈ 4.17
    });

    it('should handle book interior scenario', () => {
      // Book interior: 6x9 inches, multiple pages, size optimization needed
      const settings = recommendProcessingSettings(150, 25 * 1024 * 1024, 200);
      
      expect(settings.targetDPI).toBe(300);
      expect(settings.quality).toBeLessThan(0.85); // Should compress for large multi-page
      expect(settings.processingMode).toBe('fast');
    });
  });

  describe('Etsy Digital Products', () => {
    it('should handle printable wall art', () => {
      // Wall art: 8x10 inches at various DPI
      const artWidth = 576; // 8 * 72 points
      const artHeight = 720; // 10 * 72 points
      
      // Test different target sizes
      const sizes = [
        { name: '8x10', dpi: 300, expectedWidth: 2400, expectedHeight: 3000 },
        { name: '11x14', dpi: 300, expectedWidth: 3300, expectedHeight: 4200 },
        { name: '16x20', dpi: 300, expectedWidth: 4800, expectedHeight: 6000 }
      ];
      
      sizes.forEach(size => {
        const result = calculateOptimalRenderSize(
          size.expectedWidth / size.dpi * 72, 
          size.expectedHeight / size.dpi * 72, 
          size.dpi
        );
        expect(result.width).toBeCloseTo(size.expectedWidth, 0);
        expect(result.height).toBeCloseTo(size.expectedHeight, 0);
      });
    });
  });
});
