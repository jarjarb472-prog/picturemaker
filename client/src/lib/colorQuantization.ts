export interface ColorCluster {
  color: number[];
  count: number;
  pixels: number[][];
}

export class ColorQuantizer {
  quantizeColors(imageData: ImageData, colorCount: number): string[] {
    const pixels = this.extractPixels(imageData);
    
    // Convert to HSV for better color family detection
    const hsvPixels = pixels.map(pixel => this.rgbToHsv(pixel));
    
    // First, find distinct color families by hue
    const colorFamilies = this.findColorFamilies(hsvPixels, pixels);
    
    // Then select representative colors from each family
    const selectedColors = this.selectRepresentativeColors(colorFamilies, colorCount);
    
    return selectedColors
      .sort((a, b) => b.count - a.count)
      .map(cluster => this.rgbToHex(cluster.color));
  }

  private extractPixels(imageData: ImageData): number[][] {
    const pixels: number[][] = [];
    const { data } = imageData;
    
    for (let i = 0; i < data.length; i += 4) {
      pixels.push([data[i], data[i + 1], data[i + 2]]);
    }
    
    return pixels;
  }

  private kMeansClustering(pixels: number[][], k: number): ColorCluster[] {
    // Initialize centroids randomly
    let centroids = this.initializeCentroids(pixels, k);
    let clusters: ColorCluster[] = [];
    let iterations = 0;
    const maxIterations = 20;
    
    while (iterations < maxIterations) {
      // Assign pixels to nearest centroid
      clusters = this.assignPixelsToClusters(pixels, centroids);
      
      // Update centroids
      const newCentroids = this.updateCentroids(clusters);
      
      // Check for convergence
      if (this.centroidsConverged(centroids, newCentroids)) {
        break;
      }
      
      centroids = newCentroids;
      iterations++;
    }
    
    return clusters;
  }

  private initializeCentroids(pixels: number[][], k: number): number[][] {
    const centroids: number[][] = [];
    const usedIndices = new Set<number>();
    
    for (let i = 0; i < k; i++) {
      let randomIndex;
      do {
        randomIndex = Math.floor(Math.random() * pixels.length);
      } while (usedIndices.has(randomIndex));
      
      usedIndices.add(randomIndex);
      centroids.push([...pixels[randomIndex]]);
    }
    
    return centroids;
  }

  private assignPixelsToClusters(pixels: number[][], centroids: number[][]): ColorCluster[] {
    const clusters: ColorCluster[] = centroids.map(centroid => ({
      color: [...centroid],
      count: 0,
      pixels: []
    }));
    
    pixels.forEach(pixel => {
      let minDistance = Infinity;
      let closestClusterIndex = 0;
      
      centroids.forEach((centroid, index) => {
        const distance = this.euclideanDistance(pixel, centroid);
        if (distance < minDistance) {
          minDistance = distance;
          closestClusterIndex = index;
        }
      });
      
      clusters[closestClusterIndex].pixels.push(pixel);
      clusters[closestClusterIndex].count++;
    });
    
    return clusters;
  }

  private updateCentroids(clusters: ColorCluster[]): number[][] {
    return clusters.map(cluster => {
      if (cluster.pixels.length === 0) {
        return cluster.color;
      }
      
      const sum = cluster.pixels.reduce(
        (acc, pixel) => [acc[0] + pixel[0], acc[1] + pixel[1], acc[2] + pixel[2]],
        [0, 0, 0]
      );
      
      return [
        Math.round(sum[0] / cluster.pixels.length),
        Math.round(sum[1] / cluster.pixels.length),
        Math.round(sum[2] / cluster.pixels.length)
      ];
    });
  }

  private centroidsConverged(old: number[][], current: number[][]): boolean {
    const threshold = 1;
    
    for (let i = 0; i < old.length; i++) {
      const distance = this.euclideanDistance(old[i], current[i]);
      if (distance > threshold) {
        return false;
      }
    }
    
    return true;
  }

  private euclideanDistance(a: number[], b: number[]): number {
    return Math.sqrt(
      Math.pow(a[0] - b[0], 2) +
      Math.pow(a[1] - b[1], 2) +
      Math.pow(a[2] - b[2], 2)
    );
  }

  private findColorFamilies(hsvPixels: number[][], rgbPixels: number[][]): Map<number, {hsv: number[][], rgb: number[][]}> {
    const families = new Map<number, {hsv: number[][], rgb: number[][]}>();
    
    // Group by hue families (every 30 degrees for 12 main families)
    hsvPixels.forEach((hsv, index) => {
      const rgb = rgbPixels[index];
      const [h, s, v] = hsv;
      
      // Skip very desaturated colors (grays) - handle separately
      if (s < 0.15 || v < 0.15) {
        const grayFamily = 360; // Special family for grays
        if (!families.has(grayFamily)) {
          families.set(grayFamily, { hsv: [], rgb: [] });
        }
        families.get(grayFamily)!.hsv.push(hsv);
        families.get(grayFamily)!.rgb.push(rgb);
        return;
      }
      
      // Determine hue family (0-11 for main color families)
      const hueFamily = Math.floor(h / 30);
      
      if (!families.has(hueFamily)) {
        families.set(hueFamily, { hsv: [], rgb: [] });
      }
      families.get(hueFamily)!.hsv.push(hsv);
      families.get(hueFamily)!.rgb.push(rgb);
    });
    
    return families;
  }

  private selectRepresentativeColors(families: Map<number, {hsv: number[][], rgb: number[][]}>, targetCount: number): ColorCluster[] {
    const familiesArray = Array.from(families.entries())
      .filter(([_, family]) => family.rgb.length > 0)
      .sort((a, b) => b[1].rgb.length - a[1].rgb.length); // Sort by frequency
    
    const colors: ColorCluster[] = [];
    const colorsPerFamily = Math.max(1, Math.floor(targetCount / familiesArray.length));
    let remainingSlots = targetCount;
    
    familiesArray.forEach(([familyId, family]) => {
      const familyColors = this.selectFromFamily(family, Math.min(colorsPerFamily, remainingSlots));
      colors.push(...familyColors);
      remainingSlots -= familyColors.length;
    });
    
    // If we still have slots, add more colors from the largest families
    if (remainingSlots > 0) {
      const sortedFamilies = familiesArray.filter(([_, family]) => family.rgb.length > 100);
      for (const [familyId, family] of sortedFamilies) {
        if (remainingSlots <= 0) break;
        const additionalColors = this.selectFromFamily(family, Math.min(2, remainingSlots), true);
        colors.push(...additionalColors);
        remainingSlots -= additionalColors.length;
      }
    }
    
    return colors.slice(0, targetCount);
  }

  private selectFromFamily(family: {hsv: number[][], rgb: number[][]}, count: number, skipExisting = false): ColorCluster[] {
    if (count <= 0) return [];
    
    // For gray family, select based on lightness variation
    const isGrayFamily = family.hsv.some(hsv => hsv[1] < 0.15);
    
    if (isGrayFamily) {
      return this.selectGrayVariations(family, count);
    }
    
    // For color families, select based on saturation and value variation
    return this.selectColorVariations(family, count);
  }

  private selectGrayVariations(family: {hsv: number[][], rgb: number[][]}, count: number): ColorCluster[] {
    // Group by lightness (value in HSV)
    const lightnessGroups = new Map<number, number[][]>();
    
    family.rgb.forEach((rgb, index) => {
      const lightness = Math.floor(family.hsv[index][2] * 10); // 0-10 lightness levels
      if (!lightnessGroups.has(lightness)) {
        lightnessGroups.set(lightness, []);
      }
      lightnessGroups.get(lightness)!.push(rgb);
    });
    
    // Select representative colors from different lightness levels
    const sortedGroups = Array.from(lightnessGroups.entries())
      .sort((a, b) => b[1].length - a[1].length)
      .slice(0, count);
    
    return sortedGroups.map(([lightness, pixels]) => ({
      color: this.averageColor(pixels),
      count: pixels.length,
      pixels: pixels
    }));
  }

  private selectColorVariations(family: {hsv: number[][], rgb: number[][]}, count: number): ColorCluster[] {
    // Use k-means within the family to get variations
    const clusters = this.kMeansClustering(family.rgb, count);
    
    // Ensure minimum distance between colors to avoid very similar shades
    const filteredClusters = this.filterSimilarColors(clusters, 30); // Minimum distance threshold
    
    return filteredClusters;
  }

  private filterSimilarColors(clusters: ColorCluster[], minDistance: number): ColorCluster[] {
    const filtered: ColorCluster[] = [];
    
    clusters.sort((a, b) => b.count - a.count); // Sort by frequency
    
    for (const cluster of clusters) {
      let isSimilar = false;
      for (const existing of filtered) {
        if (this.euclideanDistance(cluster.color, existing.color) < minDistance) {
          isSimilar = true;
          break;
        }
      }
      
      if (!isSimilar) {
        filtered.push(cluster);
      }
    }
    
    return filtered;
  }

  private averageColor(pixels: number[][]): number[] {
    const sum = pixels.reduce(
      (acc, pixel) => [acc[0] + pixel[0], acc[1] + pixel[1], acc[2] + pixel[2]],
      [0, 0, 0]
    );
    
    return [
      Math.round(sum[0] / pixels.length),
      Math.round(sum[1] / pixels.length),
      Math.round(sum[2] / pixels.length)
    ];
  }

  private rgbToHsv(rgb: number[]): number[] {
    const [r, g, b] = rgb.map(x => x / 255);
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const diff = max - min;
    
    let h = 0;
    if (diff !== 0) {
      if (max === r) {
        h = ((g - b) / diff) % 6;
      } else if (max === g) {
        h = (b - r) / diff + 2;
      } else {
        h = (r - g) / diff + 4;
      }
    }
    h = (h * 60 + 360) % 360;
    
    const s = max === 0 ? 0 : diff / max;
    const v = max;
    
    return [h, s, v];
  }

  private rgbToHex(rgb: number[]): string {
    const [r, g, b] = rgb.map(val => Math.max(0, Math.min(255, Math.round(val))));
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
  }
}
