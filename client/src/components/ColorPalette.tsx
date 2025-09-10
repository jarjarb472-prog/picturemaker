import { cn } from "@/lib/utils";
import type { SVGData } from "@/pages/ColorByNumber";

interface ColorPaletteProps {
  colors: string[];
  selectedColor: string | null;
  onColorSelect: (color: string) => void;
  svgData: SVGData;
}

export default function ColorPalette({ colors, selectedColor, onColorSelect, svgData }: ColorPaletteProps) {
  const getColorStats = (color: string) => {
    const totalRegions = svgData.paths.filter(p => p.color === color).length;
    const filledRegions = svgData.paths.filter(p => p.color === color && p.filled).length;
    return { total: totalRegions, filled: filledRegions };
  };

  const getContrastColor = (bgColor: string): string => {
    // Convert hex to RGB
    const hex = bgColor.replace('#', '');
    const r = parseInt(hex.substr(0, 2), 16);
    const g = parseInt(hex.substr(2, 2), 16);
    const b = parseInt(hex.substr(4, 2), 16);
    
    // Calculate luminance
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    
    // Return black for light colors, white for dark colors
    return luminance > 0.5 ? '#000000' : '#ffffff';
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-foreground">Color Palette</label>
        <span className="text-xs text-muted-foreground">
          {colors.length} colors available
        </span>
      </div>
      
      <div className="grid grid-cols-8 lg:grid-cols-12 gap-2">
        {colors.map((color, index) => {
          const stats = getColorStats(color);
          const isSelected = selectedColor === color;
          const isComplete = stats.filled === stats.total && stats.total > 0;
          const colorNumber = index + 1;
          
          return (
            <div
              key={`${color}-${index}`}
              className={cn(
                "relative group cursor-pointer transition-all duration-200 hover:scale-110",
                isSelected && "scale-115 ring-3 ring-primary ring-offset-2 ring-offset-background"
              )}
              onClick={() => onColorSelect(color)}
              data-testid={`color-palette-item-${index}`}
            >
              <div
                className={cn(
                  "w-10 h-10 rounded-md border-2 transition-all flex items-center justify-center",
                  isSelected ? "border-primary" : "border-border",
                  isComplete && "opacity-60"
                )}
                style={{ backgroundColor: color }}
              >
                {/* Color number */}
                <span 
                  className="text-xs font-bold drop-shadow-md"
                  style={{ 
                    color: getContrastColor(color),
                    textShadow: '1px 1px 1px rgba(0,0,0,0.5), -1px -1px 1px rgba(255,255,255,0.5)'
                  }}
                >
                  {colorNumber}
                </span>
              </div>
              
              {/* Progress indicator */}
              {stats.total > 0 && (
                <div className="absolute -bottom-1 left-0 right-0 h-1 bg-border rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-300"
                    style={{ width: `${(stats.filled / stats.total) * 100}%` }}
                  />
                </div>
              )}
              
              {/* Tooltip */}
              <div className="absolute bottom-12 left-1/2 transform -translate-x-1/2 bg-popover text-popover-foreground text-xs px-2 py-1 rounded shadow-md opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-10">
                Color {colorNumber}: {stats.filled}/{stats.total} regions
              </div>
            </div>
          );
        })}
      </div>
      
      <div className="text-center">
        <span className="text-xs text-muted-foreground">
          Click a color to select it
        </span>
      </div>
    </div>
  );
}
