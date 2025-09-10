import { useState, useCallback, useEffect } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useImageProcessor } from "@/hooks/useImageProcessor";
import FileUpload from "@/components/FileUpload";
import ControlPanel from "@/components/ControlPanel";
import SVGCanvas from "@/components/SVGCanvas";
import ColorPalette from "@/components/ColorPalette";
import ThemeToggle from "@/components/ThemeToggle";

export interface ColorData {
  color: string;
  regions: number[];
}

export interface SVGData {
  paths: Array<{
    d: string;
    color: string;
    regionId: number;
    filled: boolean;
  }>;
  viewBox: string;
  originalColors: string[];
}

export default function ColorByNumber() {
  const { toast } = useToast();
  const [uploadedImage, setUploadedImage] = useState<File | null>(null);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [colorCount, setColorCount] = useState(25);
  const [difficulty, setDifficulty] = useState(3);
  const [revealMode, setRevealMode] = useState(false);
  const [svgData, setSvgData] = useState<SVGData | null>(null);
  const [coloredRegions, setColoredRegions] = useLocalStorage<Set<number>>("coloredRegions", new Set());
  const [isProcessing, setIsProcessing] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [progress, setProgress] = useState({ completed: 0, total: 0 });

  const { processImage, isLoading } = useImageProcessor();

  // Update progress when colored regions change
  useEffect(() => {
    if (svgData) {
      setProgress({
        completed: coloredRegions.size,
        total: svgData.paths.length
      });
    }
  }, [coloredRegions, svgData]);

  const handleFileSelect = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid file type",
        description: "Please upload an image file (PNG, JPG, GIF, etc.)",
        variant: "destructive",
      });
      return;
    }

    setUploadedImage(file);
    setSvgData(null);
    setColoredRegions(new Set());
    setSelectedColor(null);
    
    toast({
      title: "Image uploaded",
      description: "Ready to generate your color-by-number outline!",
    });
  }, [toast, setColoredRegions]);

  const handleGenerateOutline = useCallback(async () => {
    if (!uploadedImage) {
      toast({
        title: "No image uploaded",
        description: "Please upload an image first.",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);
    try {
      const result = await processImage(uploadedImage, {
        colorCount,
        difficulty,
        revealMode
      });
      
      setSvgData(result);
      setColoredRegions(new Set());
      setSelectedColor(null);
      
      toast({
        title: "Outline generated!",
        description: "Your color-by-number outline is ready. Select a color to start!",
      });
    } catch (error) {
      toast({
        title: "Processing failed",
        description: "Failed to process the image. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  }, [uploadedImage, colorCount, difficulty, revealMode, processImage, toast, setColoredRegions]);

  const handleColorRegion = useCallback((regionId: number) => {
    if (!selectedColor || !svgData) return;

    const targetPath = svgData.paths.find(p => p.regionId === regionId);
    if (!targetPath || targetPath.color !== selectedColor) return;

    const newColoredRegions = new Set(coloredRegions);
    newColoredRegions.add(regionId);
    setColoredRegions(newColoredRegions);

    // Update SVG data
    setSvgData(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        paths: prev.paths.map(path => 
          path.regionId === regionId 
            ? { ...path, filled: true }
            : path
        )
      };
    });
  }, [selectedColor, svgData, coloredRegions, setColoredRegions]);

  const handleReset = useCallback(() => {
    setUploadedImage(null);
    setSvgData(null);
    setColoredRegions(new Set());
    setSelectedColor(null);
    setZoom(1);
    setPanOffset({ x: 0, y: 0 });
    setProgress({ completed: 0, total: 0 });
    
    toast({
      title: "Reset complete",
      description: "Ready for a new image!",
    });
  }, [toast, setColoredRegions]);

  const handleDownload = useCallback((format: 'colored' | 'outline' | 'timelapse') => {
    if (!svgData) return;

    // TODO: Implement download functionality for different formats
    toast({
      title: "Download started",
      description: `Downloading ${format} version...`,
    });
  }, [svgData, toast]);

  return (
    <div className="flex flex-col lg:flex-row h-screen bg-background text-foreground">
      {/* Theme Toggle */}
      <div className="absolute top-4 right-4 z-50">
        <ThemeToggle />
      </div>

      {/* Control Panel */}
      <div className="w-full lg:w-80 bg-card border-r border-border">
        <ControlPanel
          uploadedImage={uploadedImage}
          onFileSelect={handleFileSelect}
          colorCount={colorCount}
          onColorCountChange={setColorCount}
          difficulty={difficulty}
          onDifficultyChange={setDifficulty}
          revealMode={revealMode}
          onRevealModeChange={setRevealMode}
          onGenerate={handleGenerateOutline}
          onReset={handleReset}
          onDownload={handleDownload}
          isProcessing={isProcessing || isLoading}
          progress={progress}
          hasGeneratedSVG={!!svgData}
        />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-auto">
        {/* Color Palette */}
        {svgData && (
          <div className="bg-card border-b border-border p-4 flex-shrink-0">
            <ColorPalette
              colors={svgData.originalColors}
              selectedColor={selectedColor}
              onColorSelect={setSelectedColor}
              svgData={svgData}
            />
          </div>
        )}

        {/* Canvas Area */}
        <div className="h-[600px] bg-muted/30 p-6 overflow-hidden flex-shrink-0">
          <SVGCanvas
            svgData={svgData}
            selectedColor={selectedColor}
            coloredRegions={coloredRegions}
            onColorRegion={handleColorRegion}
            zoom={zoom}
            onZoomChange={setZoom}
            panOffset={panOffset}
            onPanOffsetChange={setPanOffset}
            isProcessing={isProcessing || isLoading}
            revealMode={revealMode}
            uploadedImage={uploadedImage}
          />
        </div>
      </div>
    </div>
  );
}
