import type { ProcessedImage } from './imageProcessing';
import type { SVGData } from '@/pages/ColorByNumber';

interface Point {
  x: number;
  y: number;
}

interface Contour {
  points: Point[];
  area: number;
  isHole: boolean;
}

export class SVGGenerator {
  generateSVG(processedImage: ProcessedImage): SVGData {
    const { canvas, colors, width, height } = processedImage;
    const ctx = canvas.getContext('2d')!;
    const imageData = ctx.getImageData(0, 0, width, height);
    
    // Create color map for each pixel
    const colorMap = this.createColorMap(imageData, colors, width, height);
    
    // Generate SVG paths using improved algorithm
    const paths = this.generatePaths(colorMap, colors, width, height);
    
    return {
      paths,
      viewBox: `0 0 ${width} ${height}`,
      originalColors: colors
    };
  }

  private createColorMap(
    imageData: ImageData, 
    colors: string[], 
    width: number, 
    height: number
  ): Map<string, number> {
    const { data } = imageData;
    const pixelColorMap = new Map<string, number>();
    
    // Create lookup map for fast color matching
    const colorLookup = new Map<string, number>();
    colors.forEach((color, index) => {
      colorLookup.set(color, index);
    });
    
    // Map each pixel to a color index
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        
        const pixelColor = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
        
        // Find closest matching color
        let bestMatch = 0;
        let minDistance = Infinity;
        
        colors.forEach((color, index) => {
          const distance = this.colorDistance(pixelColor, color);
          if (distance < minDistance) {
            minDistance = distance;
            bestMatch = index;
          }
        });
        
        pixelColorMap.set(`${x},${y}`, bestMatch);
      }
    }
    
    return pixelColorMap;
  }

  private colorDistance(color1: string, color2: string): number {
    const rgb1 = this.hexToRgb(color1);
    const rgb2 = this.hexToRgb(color2);
    
    const dr = rgb1.r - rgb2.r;
    const dg = rgb1.g - rgb2.g;
    const db = rgb1.b - rgb2.b;
    
    return Math.sqrt(dr * dr + dg * dg + db * db);
  }

  private hexToRgb(hex: string): { r: number; g: number; b: number } {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    } : { r: 0, g: 0, b: 0 };
  }

  private generatePaths(colorMap: Map<string, number>, colors: string[], width: number, height: number): SVGData['paths'] {
    const paths: SVGData['paths'] = [];
    let regionId = 0;
    
    // Process each color
    colors.forEach((color, colorIndex) => {
      const contours = this.findColorContours(colorMap, colorIndex, width, height);
      
      contours.forEach(contour => {
        if (contour.points.length > 3) {
          const pathData = this.createSmoothPath(contour.points);
          if (pathData) {
            paths.push({
              d: pathData,
              color,
              regionId: regionId++,
              filled: false
            });
          }
        }
      });
    });
    
    return paths;
  }

  private findColorContours(colorMap: Map<string, number>, targetColor: number, width: number, height: number): Contour[] {
    const visited = new Set<string>();
    const contours: Contour[] = [];
    const smallRegions: Point[][] = [];
    
    // Find all connected components for this color
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const key = `${x},${y}`;
        if (!visited.has(key) && colorMap.get(key) === targetColor) {
          const component = this.floodFill(colorMap, targetColor, x, y, width, height, visited);
          
          if (component.length < 50) { // Small regions to be merged
            smallRegions.push(component);
          } else { // Large enough regions to keep
            const boundary = this.traceBoundary(component, width, height);
            if (boundary.length > 3) {
              contours.push({
                points: boundary,
                area: component.length,
                isHole: false
              });
            }
          }
        }
      }
    }
    
    // Merge small regions into neighboring larger regions
    this.mergeSmallRegions(colorMap, smallRegions, width, height);
    
    // Re-find contours after merging
    const newVisited = new Set<string>();
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const key = `${x},${y}`;
        if (!newVisited.has(key) && colorMap.get(key) === targetColor) {
          const component = this.floodFill(colorMap, targetColor, x, y, width, height, newVisited);
          if (component.length > 10) {
            const boundary = this.traceBoundary(component, width, height);
            if (boundary.length > 3) {
              contours.push({
                points: boundary,
                area: component.length,
                isHole: false
              });
            }
          }
        }
      }
    }
    
    return contours;
  }

  private mergeSmallRegions(colorMap: Map<string, number>, smallRegions: Point[][], width: number, height: number): void {
    for (const region of smallRegions) {
      // Find the most common neighboring color
      const neighborCounts = new Map<number, number>();
      
      for (const point of region) {
        const neighbors = [
          { x: point.x - 1, y: point.y }, { x: point.x + 1, y: point.y },
          { x: point.x, y: point.y - 1 }, { x: point.x, y: point.y + 1 }
        ];
        
        for (const neighbor of neighbors) {
          if (neighbor.x >= 0 && neighbor.x < width && neighbor.y >= 0 && neighbor.y < height) {
            const neighborKey = `${neighbor.x},${neighbor.y}`;
            const neighborColor = colorMap.get(neighborKey);
            if (neighborColor !== undefined) {
              neighborCounts.set(neighborColor, (neighborCounts.get(neighborColor) || 0) + 1);
            }
          }
        }
      }
      
      // Find the most common neighbor color (excluding the current region's color)
      const currentColor = colorMap.get(`${region[0].x},${region[0].y}`);
      let mostCommonColor = currentColor;
      let maxCount = 0;
      
      for (const [color, count] of Array.from(neighborCounts.entries())) {
        if (color !== currentColor && count > maxCount) {
          mostCommonColor = color;
          maxCount = count;
        }
      }
      
      // Merge region into the most common neighboring color
      if (mostCommonColor !== undefined && mostCommonColor !== currentColor) {
        for (const point of region) {
          colorMap.set(`${point.x},${point.y}`, mostCommonColor);
        }
      }
    }
  }

  private floodFill(
    colorMap: Map<string, number>, 
    targetColor: number, 
    startX: number, 
    startY: number, 
    width: number, 
    height: number, 
    visited: Set<string>
  ): Point[] {
    const component: Point[] = [];
    const stack: Point[] = [{ x: startX, y: startY }];
    
    while (stack.length > 0) {
      const current = stack.pop()!;
      const key = `${current.x},${current.y}`;
      
      if (visited.has(key) || 
          current.x < 0 || current.x >= width || 
          current.y < 0 || current.y >= height ||
          colorMap.get(key) !== targetColor) {
        continue;
      }
      
      visited.add(key);
      component.push(current);
      
      // Add 4-connected neighbors
      stack.push(
        { x: current.x + 1, y: current.y },
        { x: current.x - 1, y: current.y },
        { x: current.x, y: current.y + 1 },
        { x: current.x, y: current.y - 1 }
      );
    }
    
    return component;
  }

  private traceBoundary(component: Point[], width: number, height: number): Point[] {
    if (component.length === 0) return [];
    
    // Create a grid for fast lookup
    const grid = new Set(component.map(p => `${p.x},${p.y}`));
    
    // Find boundary points using marching squares approach
    const boundary: Point[] = [];
    const boundarySet = new Set<string>();
    
    for (const point of component) {
      const { x, y } = point;
      
      // Check if this is a boundary pixel (has at least one non-matching neighbor)
      const neighbors = [
        { x: x - 1, y: y }, { x: x + 1, y: y },
        { x: x, y: y - 1 }, { x: x, y: y + 1 }
      ];
      
      const isBoundary = neighbors.some(neighbor => {
        if (neighbor.x < 0 || neighbor.x >= width || neighbor.y < 0 || neighbor.y >= height) {
          return true; // Edge of image
        }
        return !grid.has(`${neighbor.x},${neighbor.y}`);
      });
      
      if (isBoundary) {
        const key = `${x},${y}`;
        if (!boundarySet.has(key)) {
          boundary.push({ x: x + 0.5, y: y + 0.5 }); // Offset to pixel center
          boundarySet.add(key);
        }
      }
    }
    
    // Sort boundary points to create a proper contour
    return this.sortBoundaryPoints(boundary);
  }

  private sortBoundaryPoints(boundary: Point[]): Point[] {
    if (boundary.length <= 2) return boundary;
    
    // Find the leftmost point as starting point
    let start = boundary.reduce((min, point) => 
      point.x < min.x || (point.x === min.x && point.y < min.y) ? point : min
    );
    
    const sorted: Point[] = [start];
    const remaining = boundary.filter(p => p !== start);
    
    // Greedily connect nearest points
    while (remaining.length > 0) {
      const current = sorted[sorted.length - 1];
      let nearest = remaining[0];
      let minDist = this.distance(current, nearest);
      
      for (let i = 1; i < remaining.length; i++) {
        const dist = this.distance(current, remaining[i]);
        if (dist < minDist) {
          minDist = dist;
          nearest = remaining[i];
        }
      }
      
      sorted.push(nearest);
      remaining.splice(remaining.indexOf(nearest), 1);
    }
    
    return sorted;
  }

  private distance(p1: Point, p2: Point): number {
    const dx = p1.x - p2.x;
    const dy = p1.y - p2.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  private createSmoothPath(points: Point[]): string {
    if (points.length < 3) return '';
    
    // Simplify the path first
    const simplified = this.simplifyPath(points, 1.5);
    
    if (simplified.length < 3) return '';
    
    // Create smooth curve using quadratic bezier curves
    let pathData = `M ${simplified[0].x} ${simplified[0].y}`;
    
    for (let i = 1; i < simplified.length - 1; i++) {
      const current = simplified[i];
      const next = simplified[i + 1];
      
      // Create control point for smooth curve
      const controlX = current.x;
      const controlY = current.y;
      const endX = (current.x + next.x) / 2;
      const endY = (current.y + next.y) / 2;
      
      pathData += ` Q ${controlX} ${controlY} ${endX} ${endY}`;
    }
    
    // Close the path smoothly
    const last = simplified[simplified.length - 1];
    const first = simplified[0];
    pathData += ` Q ${last.x} ${last.y} ${first.x} ${first.y} Z`;
    
    return pathData;
  }

  private simplifyPath(points: Point[], tolerance: number): Point[] {
    if (points.length <= 2) return points;
    
    // Douglas-Peucker algorithm for path simplification
    const dmax = { distance: 0, index: 0 };
    const end = points.length - 1;
    
    for (let i = 1; i < end; i++) {
      const distance = this.perpendicularDistance(points[i], points[0], points[end]);
      if (distance > dmax.distance) {
        dmax.distance = distance;
        dmax.index = i;
      }
    }
    
    if (dmax.distance > tolerance) {
      const left = this.simplifyPath(points.slice(0, dmax.index + 1), tolerance);
      const right = this.simplifyPath(points.slice(dmax.index), tolerance);
      
      return left.slice(0, -1).concat(right);
    } else {
      return [points[0], points[end]];
    }
  }

  private perpendicularDistance(point: Point, lineStart: Point, lineEnd: Point): number {
    const { x: x0, y: y0 } = point;
    const { x: x1, y: y1 } = lineStart;
    const { x: x2, y: y2 } = lineEnd;
    
    const numerator = Math.abs((y2 - y1) * x0 - (x2 - x1) * y0 + x2 * y1 - y2 * x1);
    const denominator = Math.sqrt(Math.pow(y2 - y1, 2) + Math.pow(x2 - x1, 2));
    
    return denominator === 0 ? 0 : numerator / denominator;
  }
}
