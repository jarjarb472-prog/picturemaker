import { useState } from "react";
import { Download, RotateCcw, Wand2, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import FileUpload from "./FileUpload";

interface ControlPanelProps {
  uploadedImage: File | null;
  onFileSelect: (file: File) => void;
  colorCount: number;
  onColorCountChange: (count: number) => void;
  difficulty: number;
  onDifficultyChange: (difficulty: number) => void;
  revealMode: boolean;
  onRevealModeChange: (enabled: boolean) => void;
  onGenerate: () => void;
  onReset: () => void;
  onDownload: (format: 'colored' | 'outline' | 'timelapse') => void;
  isProcessing: boolean;
  progress: { completed: number; total: number };
  hasGeneratedSVG: boolean;
}

export default function ControlPanel({
  uploadedImage,
  onFileSelect,
  colorCount,
  onColorCountChange,
  difficulty,
  onDifficultyChange,
  revealMode,
  onRevealModeChange,
  onGenerate,
  onReset,
  onDownload,
  isProcessing,
  progress,
  hasGeneratedSVG
}: ControlPanelProps) {
  const [colorCountInput, setColorCountInput] = useState(colorCount.toString());

  const handleColorCountSliderChange = (value: number[]) => {
    const newValue = value[0];
    onColorCountChange(newValue);
    setColorCountInput(newValue.toString());
  };

  const handleColorCountInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setColorCountInput(value);
    
    const numValue = parseInt(value);
    if (!isNaN(numValue) && numValue >= 5 && numValue <= 100) {
      onColorCountChange(numValue);
    }
  };

  const handleColorCountInputBlur = () => {
    const numValue = parseInt(colorCountInput);
    if (isNaN(numValue) || numValue < 5 || numValue > 100) {
      setColorCountInput(colorCount.toString());
    }
  };

  const progressPercentage = progress.total > 0 ? (progress.completed / progress.total) * 100 : 0;

  return (
    <div className="p-6 overflow-y-auto space-y-6">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-2xl font-bold text-foreground mb-2">Color by Number Creator</h1>
        <p className="text-sm text-muted-foreground">
          Upload an image and create your coloring masterpiece
        </p>
      </div>

      {/* File Upload */}
      <FileUpload onFileSelect={onFileSelect} disabled={isProcessing} />

      {/* Reveal Mode Toggle */}
      {uploadedImage && !hasGeneratedSVG && (
        <div className="space-y-2">
          <Label htmlFor="reveal-mode" className="text-sm font-medium">
            Reveal Mode
          </Label>
          <div className="flex items-center space-x-3">
            <Switch
              id="reveal-mode"
              checked={revealMode}
              onCheckedChange={onRevealModeChange}
              disabled={isProcessing}
              data-testid="switch-reveal-mode"
            />
            <div className="flex items-center space-x-2">
              <Eye className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">
                Fill with original image
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Difficulty Control */}
      {uploadedImage && !hasGeneratedSVG && (
        <div className="space-y-4">
          <Label className="text-sm font-medium text-foreground">Difficulty Level</Label>
          <div className="space-y-3">
            <Slider
              value={[difficulty]}
              onValueChange={(value) => onDifficultyChange(value[0])}
              min={1}
              max={5}
              step={1}
              className="w-full"
              disabled={isProcessing}
              data-testid="slider-difficulty"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Simple</span>
              <span>Detailed</span>
            </div>
          </div>
        </div>
      )}

      {/* Color Count Control */}
      {uploadedImage && !hasGeneratedSVG && (
        <div className="space-y-4">
          <Label className="text-sm font-medium text-foreground">Number of Colors</Label>
          <div className="space-y-3">
            <Slider
              value={[colorCount]}
              onValueChange={handleColorCountSliderChange}
              min={5}
              max={100}
              step={1}
              className="w-full"
              disabled={isProcessing}
              data-testid="slider-color-count"
            />
            <div className="flex items-center space-x-3">
              <Input
                type="number"
                min={5}
                max={100}
                value={colorCountInput}
                onChange={handleColorCountInputChange}
                onBlur={handleColorCountInputBlur}
                className="w-20"
                disabled={isProcessing}
                data-testid="input-color-count"
              />
              <span className="text-sm text-muted-foreground">colors</span>
            </div>
          </div>
        </div>
      )}

      {/* Progress Tracker */}
      {hasGeneratedSVG && (
        <div className="space-y-4">
          <Label className="text-sm font-medium text-foreground">Progress</Label>
          <div className="space-y-2">
            <Progress value={progressPercentage} className="w-full" data-testid="progress-bar" />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span data-testid="text-progress-regions">
                {progress.completed}/{progress.total} regions completed
              </span>
              <span data-testid="text-progress-percentage">
                {Math.round(progressPercentage)}%
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="space-y-3">
        <Button
          onClick={onGenerate}
          disabled={!uploadedImage || isProcessing}
          className="w-full"
          data-testid="button-generate"
        >
          <Wand2 className="w-4 h-4 mr-2" />
          {isProcessing ? "Processing..." : "Generate Coloring Page"}
        </Button>

        {hasGeneratedSVG && (
          <>
            <Button
              onClick={onReset}
              variant="secondary"
              className="w-full"
              data-testid="button-reset"
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Start Over
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="w-full" data-testid="button-download">
                  <Download className="w-4 h-4 mr-2" />
                  Download
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem onClick={() => onDownload('colored')} data-testid="download-colored">
                  <Download className="w-4 h-4 mr-2" />
                  Colored Version
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onDownload('outline')} data-testid="download-outline">
                  <Download className="w-4 h-4 mr-2" />
                  Blank Outline
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onDownload('timelapse')} data-testid="download-timelapse">
                  <Download className="w-4 h-4 mr-2" />
                  Timelapse Video
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        )}
      </div>
    </div>
  );
}
