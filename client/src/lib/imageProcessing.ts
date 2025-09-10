import { ColorQuantizer } from './colorQuantization';

export interface ProcessingOptions {
  colorCount: number;
  difficulty: number;
  revealMode: boolean;
}

export interface ProcessedImage {
  canvas: HTMLCanvasElement;
  colors: string[];
  width: number;
  height: number;
}

export class ImageProcessor {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private colorQuantizer: ColorQuantizer;

  constructor() {
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d')!;
    this.colorQuantizer = new ColorQuantizer();
  }

  async loadImage(file: File): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = URL.createObjectURL(file);
    });
  }

  async processImage(file: File, options: ProcessingOptions): Promise<ProcessedImage> {
    const img = await this.loadImage(file);
    
    // Set canvas size
    const maxSize = 800;
    const scale = Math.min(maxSize / img.width, maxSize / img.height);
    this.canvas.width = img.width * scale;
    this.canvas.height = img.height * scale;
    
    // Draw image
    this.ctx.drawImage(img, 0, 0, this.canvas.width, this.canvas.height);
    
    // Get image data
    const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
    
    // Apply color quantization
    const quantizedColors = this.colorQuantizer.quantizeColors(imageData, options.colorCount);
    
    // Apply edge detection based on difficulty
    const edgeData = this.detectEdges(imageData, options.difficulty);
    
    // Simplify colors
    const simplifiedData = this.simplifyColors(imageData, quantizedColors);
    
    // Put processed data back
    this.ctx.putImageData(simplifiedData, 0, 0);
    
    URL.revokeObjectURL(img.src);
    
    return {
      canvas: this.canvas,
      colors: quantizedColors,
      width: this.canvas.width,
      height: this.canvas.height
    };
  }


  private detectEdges(imageData: ImageData, difficulty: number): ImageData {
    const { width, height, data } = imageData;
    const edgeData = new Uint8ClampedArray(data);
    
    // Sobel edge detection
    const threshold = 100 - (difficulty * 15); // Higher difficulty = lower threshold
    
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = (y * width + x) * 4;
        
        // Calculate gradient
        const gx = this.getGradientX(data, x, y, width);
        const gy = this.getGradientY(data, x, y, width);
        const magnitude = Math.sqrt(gx * gx + gy * gy);
        
        if (magnitude > threshold) {
          edgeData[idx] = 0;     // R
          edgeData[idx + 1] = 0; // G
          edgeData[idx + 2] = 0; // B
        }
      }
    }
    
    return new ImageData(edgeData, width, height);
  }

  private getGradientX(data: Uint8ClampedArray, x: number, y: number, width: number): number {
    const getPixel = (px: number, py: number) => {
      const idx = (py * width + px) * 4;
      return (data[idx] + data[idx + 1] + data[idx + 2]) / 3; // Grayscale
    };
    
    return (
      -1 * getPixel(x - 1, y - 1) +
      -2 * getPixel(x - 1, y) +
      -1 * getPixel(x - 1, y + 1) +
      1 * getPixel(x + 1, y - 1) +
      2 * getPixel(x + 1, y) +
      1 * getPixel(x + 1, y + 1)
    );
  }

  private getGradientY(data: Uint8ClampedArray, x: number, y: number, width: number): number {
    const getPixel = (px: number, py: number) => {
      const idx = (py * width + px) * 4;
      return (data[idx] + data[idx + 1] + data[idx + 2]) / 3; // Grayscale
    };
    
    return (
      -1 * getPixel(x - 1, y - 1) +
      -2 * getPixel(x, y - 1) +
      -1 * getPixel(x + 1, y - 1) +
      1 * getPixel(x - 1, y + 1) +
      2 * getPixel(x, y + 1) +
      1 * getPixel(x + 1, y + 1)
    );
  }

  private simplifyColors(imageData: ImageData, targetColors: string[]): ImageData {
    const { width, height, data } = imageData;
    const newData = new Uint8ClampedArray(data);
    
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      
      // Find closest color
      let closestColor = targetColors[0];
      let minDistance = Infinity;
      
      for (const color of targetColors) {
        const hex = color.replace('#', '');
        const tr = parseInt(hex.substr(0, 2), 16);
        const tg = parseInt(hex.substr(2, 2), 16);
        const tb = parseInt(hex.substr(4, 2), 16);
        
        const distance = Math.sqrt(
          Math.pow(r - tr, 2) +
          Math.pow(g - tg, 2) +
          Math.pow(b - tb, 2)
        );
        
        if (distance < minDistance) {
          minDistance = distance;
          closestColor = color;
        }
      }
      
      // Apply closest color
      const hex = closestColor.replace('#', '');
      newData[i] = parseInt(hex.substr(0, 2), 16);     // R
      newData[i + 1] = parseInt(hex.substr(2, 2), 16); // G
      newData[i + 2] = parseInt(hex.substr(4, 2), 16); // B
      newData[i + 3] = data[i + 3];                    // A
    }
    
    return new ImageData(newData, width, height);
  }
}
