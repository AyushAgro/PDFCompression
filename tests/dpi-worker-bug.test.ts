import { describe, it, expect } from 'vitest';
import { calculatePDFPageDPI } from '../client/lib/pdfDpiMath';

describe('DPI Worker Bug Fixes', () => {
  describe('Original DPI Worker Bug', () => {
    it('should NOT return 72 DPI for all files (the original bug)', () => {
      // This test verifies the bug we fixed in dpi.worker.ts
      // Original bug: calculatePDFPageDPI(width, height, width, height) always returned 72 DPI
      
      // Simulate what the worker was doing BEFORE the fix (wrong parameters)
      const viewport = { width: 612, height: 792 }; // 8.5x11 inches
      
      // BEFORE: This was the buggy calculation (same values for all parameters)
      const buggyResult = calculatePDFPageDPI(
        viewport.width,   // PDF points
        viewport.height,  // PDF points  
        viewport.width,   // Same PDF points again! ❌ 
        viewport.height   // Same PDF points again! ❌
      );
      
      // The buggy calculation always returned 72 DPI
      expect(buggyResult.dpi).toBe(72);
      
      // AFTER: This is the correct calculation (with proper render scale)
      const renderScale = 2.0;
      const renderWidth = Math.round(viewport.width * renderScale);
      const renderHeight = Math.round(viewport.height * renderScale);
      
      const correctResult = calculatePDFPageDPI(
        viewport.width,   // Page width in points
        viewport.height,  // Page height in points
        renderWidth,      // Actual render width in pixels 
        renderHeight      // Actual render height in pixels
      );
      
      // The correct calculation returns actual DPI based on render scale
      expect(correctResult.dpi).toBeCloseTo(144, 1); // 72 * 2 = 144 DPI
      expect(correctResult.dpi).not.toBe(72); // Should NOT be 72!
    });
    
    it('should calculate different DPI values for different render scales', () => {
      const viewport = { width: 612, height: 792 }; // 8.5x11 inches
      
      // Test various render scales
      const scales = [1.0, 1.5, 2.0, 3.0, 4.0];
      const expectedDPIs = [72, 108, 144, 216, 288]; // 72 * scale
      
      scales.forEach((scale, index) => {
        const renderWidth = Math.round(viewport.width * scale);
        const renderHeight = Math.round(viewport.height * scale);
        
        const result = calculatePDFPageDPI(
          viewport.width,
          viewport.height,
          renderWidth,
          renderHeight
        );
        
        expect(result.dpi).toBeCloseTo(expectedDPIs[index], 1);
      });
    });
    
    it('should properly calculate DPI for high-resolution rendering', () => {
      // Test case: Rendering at 300 DPI for print quality
      const viewport = { width: 612, height: 792 }; // 8.5x11 inches
      const targetDPI = 300;
      
      // Calculate what the render dimensions should be for 300 DPI
      const widthInches = viewport.width / 72;
      const heightInches = viewport.height / 72;
      const renderWidth = Math.round(widthInches * targetDPI);
      const renderHeight = Math.round(heightInches * targetDPI);
      
      const result = calculatePDFPageDPI(
        viewport.width,
        viewport.height,
        renderWidth,
        renderHeight
      );
      
      expect(result.dpi).toBeCloseTo(targetDPI, 1);
      expect(result.widthInches).toBeCloseTo(8.5, 1);
      expect(result.heightInches).toBeCloseTo(11, 1);
    });
  });
  
  describe('Real-world KDP/Etsy Scenarios', () => {
    it('should detect low DPI that needs enhancement for KDP', () => {
      // Common scenario: User uploads 72 DPI book cover that gets rejected by KDP
      const viewport = { width: 432, height: 648 }; // 6x9 inch book cover
      
      // Simulate current 72 DPI render (1:1 points to pixels)
      const lowDPIResult = calculatePDFPageDPI(
        viewport.width,
        viewport.height,
        viewport.width,  // 1:1 ratio = 72 DPI
        viewport.height
      );
      
      expect(lowDPIResult.dpi).toBe(72);
      
      // Now simulate what it should be enhanced to for KDP (300 DPI)
      const enhancedRenderWidth = Math.round((viewport.width / 72) * 300);
      const enhancedRenderHeight = Math.round((viewport.height / 72) * 300);
      
      const enhancedResult = calculatePDFPageDPI(
        viewport.width,
        viewport.height,
        enhancedRenderWidth,
        enhancedRenderHeight
      );
      
      expect(enhancedResult.dpi).toBeCloseTo(300, 1);
      
      // Verify this meets KDP requirements
      expect(enhancedResult.dpi).toBeGreaterThan(299); // KDP requires 300+ DPI
    });
    
    it('should handle Etsy digital product sizing correctly', () => {
      // Common Etsy scenario: 8x10 printable wall art
      const artSizes = [
        { name: '8x10', width: 576, height: 720 },    // 8*72, 10*72
        { name: '11x14', width: 792, height: 1008 },  // 11*72, 14*72
        { name: '16x20', width: 1152, height: 1440 }  // 16*72, 20*72
      ];
      
      artSizes.forEach(size => {
        // Render at 300 DPI for print quality
        const renderWidth = Math.round((size.width / 72) * 300);
        const renderHeight = Math.round((size.height / 72) * 300);
        
        const result = calculatePDFPageDPI(
          size.width,
          size.height,
          renderWidth,
          renderHeight
        );
        
        expect(result.dpi).toBeCloseTo(300, 1);
        expect(result.dpi).toBeGreaterThan(299); // Print quality requirement
      });
    });
  });
});
