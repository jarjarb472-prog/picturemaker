import { useCallback, useState } from 'react';
import { ImageProcessor, ProcessingOptions } from '@/lib/imageProcessing';
import { SVGGenerator } from '@/lib/svgGenerator';
import type { SVGData } from '@/pages/ColorByNumber';

export function useImageProcessor() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const processImage = useCallback(async (
    file: File, 
    options: ProcessingOptions
  ): Promise<SVGData> => {
    setIsLoading(true);
    setError(null);

    try {
      // Create processor instances
      const imageProcessor = new ImageProcessor();
      const svgGenerator = new SVGGenerator();

      // Process the image
      const processedImage = await imageProcessor.processImage(file, options);
      
      // Generate SVG from processed image
      const svgData = svgGenerator.generateSVG(processedImage);
      
      return svgData;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to process image';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    processImage,
    isLoading,
    error,
    clearError
  };
}
