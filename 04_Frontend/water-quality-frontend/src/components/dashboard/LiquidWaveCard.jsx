import { useEffect, useRef, useMemo } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, AlertTriangle, HelpCircle, TrendingUp, TrendingDown, Minus } from "lucide-react";

const LiquidWaveCard = ({
  title,
  value,
  unit,
  minVal, // Min full scale
  maxVal, // Max full scale
  safeMin, // BIS safe min
  safeMax, // BIS safe max
  rangeLabel = null,
  themeColor = "cyan",
  history = [] // Recent readings array for sparkline trend
}) => {
  const canvasRef = useRef(null);
  const val = Number(value) || 0;
  
  // Verify BIS safety boundaries
  const isSafe = val >= safeMin && val <= safeMax;

  // Normalize current level to fill height (0.15 to 0.85 to keep wave visible)
  const normalized = (val - minVal) / ((maxVal - minVal) || 1);
  const targetFill = Math.min(0.85, Math.max(0.15, normalized));

  // Determine trend direction from history
  const trendInfo = useMemo(() => {
    if (!history || history.length < 2) return { direction: "flat", diff: 0 };
    const latest = Number(history[0]) || val;
    const previous = Number(history[1]) || val;
    const diff = latest - previous;
    if (Math.abs(diff) < 0.01) return { direction: "flat", diff: 0 };
    return {
      direction: diff > 0 ? "up" : "down",
      diff: Math.abs(diff)
    };
  }, [history, val]);

  // Generate SVG Sparkline points from history (chronological: oldest to newest)
  const sparklineData = useMemo(() => {
    const raw = history && history.length > 0 ? [...history].reverse() : [val, val];
    if (raw.length === 1) raw.unshift(raw[0]);
    const numPoints = raw.length;
    const min = Math.min(...raw, safeMin);
    const max = Math.max(...raw, safeMax);
    const range = (max - min) || 1;

    const width = 120;
    const height = 24;
    const step = width / (numPoints - 1);

    const points = raw.map((pt, i) => {
      const x = Math.round(i * step);
      const y = Math.round(height - ((Number(pt) - min) / range) * (height - 4) - 2);
      return `${x},${y}`;
    });

    return {
      polyline: points.join(" "),
      area: `0,${height} ${points.join(" ")} ${width},${height}`
    };
  }, [history, val, safeMin, safeMax]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let animationFrameId;
    let angle = 0;

    const resize = () => {
      if (!canvas.parentElement) return;
      canvas.width = canvas.parentElement.clientWidth;
      canvas.height = canvas.parentElement.clientHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    // Wave color selection based on safety status
    let waveColor = "rgba(6, 182, 212, 0.12)";
    let waveColorAccent = "rgba(6, 182, 212, 0.22)";
    
    if (!isSafe) {
      waveColor = "rgba(239, 68, 68, 0.14)";
      waveColorAccent = "rgba(239, 68, 68, 0.24)";
    } else if (themeColor === "teal") {
      waveColor = "rgba(20, 184, 166, 0.12)";
      waveColorAccent = "rgba(20, 184, 166, 0.22)";
    } else if (themeColor === "green") {
      waveColor = "rgba(16, 185, 129, 0.12)";
      waveColorAccent = "rgba(16, 185, 129, 0.22)";
    } else if (themeColor === "orange") {
      waveColor = "rgba(249, 115, 22, 0.12)";
      waveColorAccent = "rgba(249, 115, 22, 0.22)";
    }

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      const width = canvas.width;
      const height = canvas.height;
      const fillY = height - (height * targetFill);

      // Draw Wave 1 (Accent wave behind)
      ctx.beginPath();
      ctx.fillStyle = waveColor;
      for (let x = 0; x <= width; x++) {
        const y = fillY + Math.sin((x / 40) + angle) * 6;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.fill();
      ctx.closePath();

      // Draw Wave 2 (Main wave in front)
      ctx.beginPath();
      ctx.fillStyle = waveColorAccent;
      for (let x = 0; x <= width; x++) {
        const y = fillY + Math.cos((x / 50) + angle * 1.3) * 8;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.fill();
      ctx.closePath();

      angle += 0.025;
      animationFrameId = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", resize);
    };
  }, [targetFill, isSafe, themeColor]);

  const handleCardClick = () => {
    window.dispatchEvent(new CustomEvent("open-parameter-drawer", { detail: title }));
  };

  const cardBorderColor = isSafe 
    ? "border-white/10 hover:border-cyan-400/40 shadow-[0_8px_32px_0_rgba(0,0,0,0.37)] hover:shadow-[0_0_25px_rgba(6,182,212,0.18)]" 
    : "border-red-500/30 hover:border-red-400/50 shadow-[0_8px_32px_0_rgba(0,0,0,0.37)] hover:shadow-[0_0_28px_rgba(239,68,68,0.25)]";

  const strokeColor = isSafe ? "#06b6d4" : "#ef4444";

  return (
    <motion.div
      variants={{
        initial: { opacity: 0, y: 15 },
        animate: { opacity: 1, y: 0 }
      }}
      whileHover={{ y: -5, transition: { duration: 0.2 } }}
      onClick={handleCardClick}
      className={`h-full bg-slate-950/75 backdrop-blur-2xl rounded-none p-5 shadow-2xl border transition-all duration-300 relative overflow-hidden flex flex-col items-center justify-between text-center min-h-[195px] cursor-pointer group ${cardBorderColor} before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent`}
    >
      {/* Wave Background Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 pointer-events-none z-0"
      />

      {/* Top Bar: Title & Status Indicator */}
      <div className="w-full flex items-center justify-between z-10 relative">
        <span className="text-[10.5px] font-bold text-slate-300 uppercase tracking-wider text-left whitespace-nowrap">{title}</span>
        <div className="flex items-center gap-1.5 shrink-0 ml-2">
          {isSafe ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-red-400 animate-pulse" />
          )}
          <HelpCircle className="w-3.5 h-3.5 text-slate-500 group-hover:text-slate-300 transition-colors" />
        </div>
      </div>

      {/* Centered Value */}
      <div className="z-10 relative flex flex-col items-center my-auto py-1">
        <h2 className="text-3xl font-black text-slate-100 tracking-tight leading-none flex items-baseline justify-center">
          {val.toFixed(2)}
          <span className="text-xs font-bold text-slate-400 normal-case ml-1.5">{unit}</span>
        </h2>

        {/* Micro Sparkline Trend */}
        <div className="w-full mt-2 flex items-center justify-center gap-2">
          <svg className="w-24 h-6 overflow-visible opacity-75 group-hover:opacity-100 transition-opacity" viewBox="0 0 120 24">
            <defs>
              <linearGradient id={`grad-${title.replace(/\s+/g, "")}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={strokeColor} stopOpacity={0.4} />
                <stop offset="100%" stopColor={strokeColor} stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <polygon points={sparklineData.area} fill={`url(#grad-${title.replace(/\s+/g, "")})`} />
            <polyline
              points={sparklineData.polyline}
              fill="none"
              stroke={strokeColor}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          {/* Trend arrow */}
          <div className="flex items-center text-[10px] font-mono font-bold text-slate-400">
            {trendInfo.direction === "up" && (
              <span className="flex items-center text-cyan-400"><TrendingUp className="w-3 h-3 mr-0.5" />+{trendInfo.diff.toFixed(1)}</span>
            )}
            {trendInfo.direction === "down" && (
              <span className="flex items-center text-teal-400"><TrendingDown className="w-3 h-3 mr-0.5" />-{trendInfo.diff.toFixed(1)}</span>
            )}
            {trendInfo.direction === "flat" && (
              <span className="flex items-center text-slate-500"><Minus className="w-3 h-3" /></span>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Status pill & Safe Range */}
      <div className="z-10 relative flex items-center justify-between w-full pt-1 border-t border-white/5">
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-none border ${
          isSafe
            ? "bg-emerald-950/60 border-emerald-800/40 text-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.2)]"
            : "bg-red-950/60 border-red-800/40 text-red-400 shadow-[0_0_8px_rgba(239,68,68,0.2)]"
        }`}>
          {isSafe ? "Within Limit" : "Limit Breached"}
        </span>
        <span className="text-[10px] font-mono text-slate-400">
          {rangeLabel || `BIS: ${safeMin}–${safeMax}`}
        </span>
      </div>
    </motion.div>
  );
};

export default LiquidWaveCard;

