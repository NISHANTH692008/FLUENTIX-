import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Eraser, Eye, EyeOff, RotateCcw } from 'lucide-react';

interface WritingCanvasProps {
  character: string;
  strokeHint: string;
  isPracticed: boolean;
  onPracticeConfirmed: () => void;
}

interface Point {
  x: number;
  y: number;
}

export const WritingCanvas: React.FC<WritingCanvasProps> = ({
  character,
  strokeHint,
  isPracticed,
  onPracticeConfirmed,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [strokes, setStrokes] = useState<Point[][]>([]);
  const [activeStroke, setActiveStroke] = useState<Point[] | null>(null);
  const [showGuide, setShowGuide] = useState(true);

  useEffect(() => {
    setStrokes([]);
    setActiveStroke(null);
  }, [character]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    // Subtle writing grid lines
    ctx.save();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 5]);

    ctx.beginPath();
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.moveTo(width / 2, 0);
    ctx.lineTo(width / 2, height);
    ctx.stroke();
    ctx.restore();

    // Ghost traceable template character
    if (showGuide) {
      ctx.save();
      ctx.fillStyle = 'rgba(37, 99, 235, 0.16)';
      ctx.font = '700 132px "Fredoka", "Plus Jakarta Sans", "Noto Sans Tamil", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(character, width / 2, height / 2 + 6);
      ctx.restore();
    }

    // Render all user strokes
    const allStrokes = activeStroke ? [...strokes, activeStroke] : strokes;
    ctx.save();
    ctx.strokeStyle = '#1E1B4B';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const stroke of allStrokes) {
      if (stroke.length === 0) continue;
      ctx.beginPath();
      ctx.moveTo(stroke[0].x, stroke[0].y);
      if (stroke.length === 1) {
        ctx.lineTo(stroke[0].x + 0.1, stroke[0].y + 0.1);
      } else {
        for (let i = 1; i < stroke.length; i += 1) {
          ctx.lineTo(stroke[i].x, stroke[i].y);
        }
      }
      ctx.stroke();
    }
    ctx.restore();
  }, [character, strokes, activeStroke, showGuide]);

  const getPointerPoint = (event: React.PointerEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = getPointerPoint(event);
    setActiveStroke([point]);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!activeStroke) return;
    const point = getPointerPoint(event);
    setActiveStroke((prev) => (prev ? [...prev, point] : [point]));
  };

  const finishStroke = () => {
    if (!activeStroke) return;
    const nextStrokes = [...strokes, activeStroke];
    setStrokes(nextStrokes);
    setActiveStroke(null);
    const totalPoints = nextStrokes.reduce((sum, s) => sum + s.length, 0);
    if (totalPoints >= 6 && !isPracticed) {
      onPracticeConfirmed();
    }
  };

  const handleUndo = () => {
    setStrokes((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    setStrokes([]);
    setActiveStroke(null);
  };

  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between gap-2 pb-3">
        <div>
          <h3 className="font-display text-base font-bold text-[#1E1B4B]">Writing Practice</h3>
          <p className="text-xs text-slate-600">Trace the character on the pad below</p>
        </div>
        {isPracticed ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#065F46]">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span>Practiced</span>
          </span>
        ) : (
          <span className="text-xs font-medium text-slate-500">Ready to trace</span>
        )}
      </div>

      <div className="relative overflow-hidden rounded-2xl border-2 border-[#1E1B4B] bg-[#FFFBF2]">
        <canvas
          ref={canvasRef}
          width={320}
          height={230}
          data-testid="writing-canvas"
          aria-label={`Writing practice pad for ${character}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          className="block w-full h-[220px] touch-none cursor-crosshair"
        />
      </div>

      <p className="mt-3 text-xs leading-relaxed text-slate-700">
        <span className="font-bold text-[#1E1B4B]">Stroke guide: </span>
        {strokeHint}
      </p>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowGuide((v) => !v)}
            className="cartoon-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold whitespace-nowrap"
          >
            {showGuide ? (
              <>
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hide Guide</span>
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Show Guide</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleUndo}
            disabled={strokes.length === 0}
            className="cartoon-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Undo</span>
          </button>

          <button
            type="button"
            onClick={handleClear}
            disabled={strokes.length === 0}
            className="cartoon-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold whitespace-nowrap"
          >
            <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear</span>
          </button>
        </div>

        {!isPracticed && (
          <button
            type="button"
            onClick={onPracticeConfirmed}
            className="cartoon-btn-sunny inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold whitespace-nowrap shrink-0"
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Mark Practiced</span>
          </button>
        )}
      </div>
    </div>
  );
};
