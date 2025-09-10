import { useRef, useCallback, useEffect, useState } from "react";
import { ZoomIn, ZoomOut, Move, Palette } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { SVGData } from "@/pages/ColorByNumber";
import { useIsMobile } from "@/hooks/use-mobile";

interface SVGCanvasProps {
  svgData: SVGData | null;
  selectedColor: string | null;
  coloredRegions: Set<number>;
  onColorRegion: (regionId: number) => void;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  panOffset: { x: number; y: number };
  onPanOffsetChange: (offset: { x: number; y: number }) => void;
  isProcessing: boolean;
  revealMode: boolean;
  uploadedImage: File | null;
}

export default function SVGCanvas({
  svgData,
  selectedColor,
  coloredRegions,
  onColorRegion,
  zoom,
  onZoomChange,
  panOffset,
  onPanOffsetChange,
  isProcessing,
  revealMode,
  uploadedImage
}: SVGCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const isMobile = useIsMobile();
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [originalImageUrl, setOriginalImageUrl] = useState<string | null>(null);

  // Create object URL for original image when in reveal mode
  useEffect(() => {
    if (uploadedImage && revealMode) {
      const url = URL.createObjectURL(uploadedImage);
      setOriginalImageUrl(url);
      return () => URL.revokeObjectURL(url);
    } else {
      setOriginalImageUrl(null);
    }
  }, [uploadedImage, revealMode]);

  const handleZoomIn = useCallback(() => {
    onZoomChange(Math.min(zoom * 1.2, 5));
  }, [zoom, onZoomChange]);

  const handleZoomOut = useCallback(() => {
    onZoomChange(Math.max(zoom / 1.2, 0.2));
  }, [zoom, onZoomChange]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button === 2) { // Right mouse button for dragging
      e.preventDefault();
      setIsDragging(true);
      setDragStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
    }
  }, [panOffset]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (isDragging) {
      onPanOffsetChange({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      });
    }
  }, [isDragging, dragStart, onPanOffsetChange]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      const touch = e.touches[0];
      setIsDragging(true);
      setDragStart({ x: touch.clientX - panOffset.x, y: touch.clientY - panOffset.y });
    }
  }, [panOffset]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (isDragging && e.touches.length === 1) {
      const touch = e.touches[0];
      onPanOffsetChange({
        x: touch.clientX - dragStart.x,
        y: touch.clientY - dragStart.y
      });
    }
  }, [isDragging, dragStart, onPanOffsetChange]);

  const handleTouchEnd = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    const container = containerRef.current;
    if (!container) return;
    
    // Get mouse position relative to the canvas content area
    const rect = container.getBoundingClientRect();
    const containerCenterX = rect.width / 2;
    const containerCenterY = rect.height / 2;
    
    // Mouse position relative to container center
    const mouseX = e.clientX - rect.left - containerCenterX;
    const mouseY = e.clientY - rect.top - containerCenterY;
    
    // Calculate zoom factor
    const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
    const newZoom = Math.min(Math.max(zoom * zoomFactor, 0.2), 5);
    
    // Calculate new pan offset to zoom towards mouse cursor
    const zoomDelta = newZoom - zoom;
    const newPanOffset = {
      x: panOffset.x - (mouseX * zoomDelta),
      y: panOffset.y - (mouseY * zoomDelta)
    };
    
    onZoomChange(newZoom);
    onPanOffsetChange(newPanOffset);
  }, [zoom, panOffset, onZoomChange, onPanOffsetChange]);

  const handlePathClick = useCallback((e: React.MouseEvent, regionId: number, pathColor: string) => {
    // Only left click for coloring
    if (e.button !== 0) return;
    
    if (!selectedColor) return;
    if (pathColor === selectedColor) {
      onColorRegion(regionId);
    }
  }, [selectedColor, onColorRegion]);

  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault(); // Disable right-click context menu
  }, []);

  const getPathFill = useCallback((path: any) => {
    if (path.filled) {
      if (revealMode && originalImageUrl) {
        return `url(#pattern-${path.regionId})`;
      } else {
        return path.color;
      }
    }
    
    // Highlight matching colors when a color is selected
    if (selectedColor && path.color === selectedColor) {
      return 'rgba(200, 200, 200, 0.3)';
    }
    
    return 'none';
  }, [selectedColor, revealMode, originalImageUrl]);

  if (isProcessing) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <div>
            <h3 className="text-lg font-medium text-foreground mb-2">Processing Image</h3>
            <p className="text-sm text-muted-foreground">Converting your image to SVG outline...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!svgData) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center mx-auto">
            <Palette className="w-12 h-12 text-muted-foreground" />
          </div>
          <div>
            <h3 className="text-lg font-medium text-foreground mb-2">Ready to Create</h3>
            <p className="text-sm text-muted-foreground max-w-md">
              Upload an image and adjust your settings to generate your personalized color by number experience.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Canvas Header */}
      <div className="bg-card border-b border-border p-4 flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <span className="text-sm font-medium text-foreground">Canvas</span>
          {selectedColor && (
            <div className="flex items-center space-x-2">
              <span className="text-xs text-muted-foreground">Selected:</span>
              <div 
                className="w-6 h-6 rounded border-2 border-border"
                style={{ backgroundColor: selectedColor }}
                data-testid="selected-color-preview"
              />
            </div>
          )}
        </div>
        
        <div className="flex items-center space-x-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleZoomOut}
            data-testid="button-zoom-out"
          >
            <ZoomOut className="w-4 h-4" />
          </Button>
          <span className="text-xs text-muted-foreground px-2" data-testid="text-zoom-level">
            {Math.round(zoom * 100)}%
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleZoomIn}
            data-testid="button-zoom-in"
          >
            <ZoomIn className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Canvas Content */}
      <div 
        ref={containerRef}
        className="flex-1 overflow-hidden relative bg-gradient-to-br from-muted/20 to-muted/40"
        style={{
          backgroundImage: `radial-gradient(circle at 25px 25px, rgba(0,0,0,0.1) 2px, transparent 0), radial-gradient(circle at 75px 75px, rgba(0,0,0,0.1) 2px, transparent 0)`,
          backgroundSize: '50px 50px'
        }}
      >
        <div 
          className={cn(
            "w-full h-full cursor-move",
            isDragging && "cursor-grabbing"
          )}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onWheel={handleWheel}
          onContextMenu={handleContextMenu}
          data-testid="canvas-container"
          style={{
            cursor: isDragging ? 'grabbing' : 'default'
          }}
        >
          <div 
            className="flex items-center justify-center w-full h-full"
            style={{
              transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoom})`,
              transformOrigin: 'center'
            }}
          >
            <svg
              ref={svgRef}
              viewBox={svgData.viewBox}
              className="max-w-full max-h-full bg-white rounded-lg shadow-lg border border-border"
              style={{ minWidth: '400px', minHeight: '300px' }}
              data-testid="svg-canvas"
            >
              {/* Define patterns for reveal mode */}
              {revealMode && originalImageUrl && (
                <defs>
                  {svgData.paths.map(path => (
                    <pattern
                      key={`pattern-${path.regionId}`}
                      id={`pattern-${path.regionId}`}
                      patternUnits="userSpaceOnUse"
                      width="100%"
                      height="100%"
                    >
                      <image
                        href={originalImageUrl}
                        width="100%"
                        height="100%"
                        preserveAspectRatio="xMidYMid slice"
                      />
                    </pattern>
                  ))}
                </defs>
              )}
              
              {svgData.paths.map((path) => {
                // Calculate the centroid of the path for number placement
                const pathElement = document.createElementNS('http://www.w3.org/2000/svg', 'path');
                pathElement.setAttribute('d', path.d);
                const bbox = pathElement.getBBox ? pathElement.getBBox() : { x: 0, y: 0, width: 100, height: 100 };
                const centerX = bbox.x + bbox.width / 2;
                const centerY = bbox.y + bbox.height / 2;
                
                // Find the color index for numbering
                const colorIndex = svgData.originalColors.indexOf(path.color) + 1;
                
                return (
                  <g key={path.regionId}>
                    <path
                      d={path.d}
                      fill={getPathFill(path)}
                      stroke="#333"
                      strokeWidth={1 / zoom}
                      className={cn(
                        "transition-all duration-200",
                        selectedColor && path.color === selectedColor && !path.filled && "hover:fill-gray-200",
                        selectedColor && path.color === selectedColor && "cursor-pointer"
                      )}
                      onClick={(e) => handlePathClick(e, path.regionId, path.color)}
                      data-testid={`path-region-${path.regionId}`}
                    />
                    {/* Section number */}
                    {!path.filled && bbox.width > 20 && bbox.height > 20 && (
                      <text
                        x={centerX}
                        y={centerY + 4}
                        fontSize={Math.max(12 / zoom, 8)}
                        fontWeight="bold"
                        fill="#000"
                        textAnchor="middle"
                        dominantBaseline="middle"
                        style={{ 
                          pointerEvents: 'none',
                          textShadow: '1px 1px 1px rgba(255,255,255,0.8)'
                        }}
                      >
                        {colorIndex}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
