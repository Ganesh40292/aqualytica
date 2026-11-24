import { useState, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ShieldCheck, AlertOctagon, Sparkles } from "lucide-react";

/**
 * BisRadarChart — Aqualytica
 * Interactive 5-Axis Parametric Radar / Spider Chart
 * Visually evaluates the 5 key water parameters against the standard BIS IS 10500:2012 acceptable boundary.
 */
const BisRadarChart = ({
  ph = 7.2,
  turbidity = 0.8,
  tds = 180,
  temperature = 25.0,
  conductivity = 360,
  prediction = "Within BIS Limit"
}) => {
  const [activeParam, setActiveParam] = useState(null);

  // Parameter definitions with BIS IS 10500:2012 standards
  const params = useMemo(() => [
    {
      id: "ph",
      name: "pH Level",
      short: "pH",
      unit: "pH",
      val: Number(ph) || 7.0,
      safeMin: 6.5,
      safeMax: 8.5,
      bisLimit: "6.5 – 8.5 pH",
      calcRatio: (v) => {
        // Ideal 7.0. If |v-7| <= 1.5 -> safe (maps to 0.25 - 0.65)
        const dev = Math.abs(v - 7.0);
        if (dev <= 1.5) {
          return 0.25 + (dev / 1.5) * 0.40;
        }
        return Math.min(1.0, 0.65 + ((dev - 1.5) / 3.0) * 0.35);
      }
    },
    {
      id: "turbidity",
      name: "Turbidity",
      short: "Turbidity",
      unit: "NTU",
      val: Number(turbidity) || 0,
      safeMin: 0,
      safeMax: 5.0,
      bisLimit: "≤ 5.0 NTU (Acceptable: 1.0)",
      calcRatio: (v) => {
        // Safe <= 5.0 NTU. Maps 0-5.0 to 0.22 - 0.65
        if (v <= 5.0) {
          return 0.22 + (v / 5.0) * 0.43;
        }
        return Math.min(1.0, 0.65 + ((v - 5.0) / 5.0) * 0.35);
      }
    },
    {
      id: "tds",
      name: "Total Dissolved Solids",
      short: "TDS",
      unit: "mg/L",
      val: Number(tds) || 0,
      safeMin: 0,
      safeMax: 500,
      bisLimit: "≤ 500 mg/L (Permissible: 2000)",
      calcRatio: (v) => {
        // Safe <= 500. Maps 0-500 to 0.20 - 0.65
        if (v <= 500) {
          return 0.20 + (v / 500) * 0.45;
        }
        return Math.min(1.0, 0.65 + ((v - 500) / 1000) * 0.35);
      }
    },
    {
      id: "conductivity",
      name: "Est. Conductivity",
      short: "Conductivity",
      unit: "µS/cm",
      val: Number(conductivity) || (Number(tds) * 2.0) || 0,
      safeMin: 0,
      safeMax: 1000,
      bisLimit: "≤ 1000 µS/cm",
      calcRatio: (v) => {
        // Safe <= 1000. Maps 0-1000 to 0.22 - 0.65
        if (v <= 1000) {
          return 0.22 + (v / 1000) * 0.43;
        }
        return Math.min(1.0, 0.65 + ((v - 1000) / 1000) * 0.35);
      }
    },
    {
      id: "temperature",
      name: "Water Temp",
      short: "Temp",
      unit: "°C",
      val: Number(temperature) || 25.0,
      safeMin: 20,
      safeMax: 30,
      bisLimit: "20.0 – 30.0 °C",
      calcRatio: (v) => {
        const dev = Math.abs(v - 25.0);
        if (dev <= 5.0) {
          return 0.25 + (dev / 5.0) * 0.40;
        }
        return Math.min(1.0, 0.65 + ((dev - 5.0) / 15.0) * 0.35);
      }
    }
  ], [ph, turbidity, tds, temperature, conductivity]);

  // Dimensions & Geometry
  const size = 320;
  const center = size / 2;
  const maxRadius = 110;
  const safeRadius = maxRadius * 0.65; // Safe BIS boundary is fixed at 65% radius
  const totalAxes = params.length;

  // Calculate coordinates for any radius and angle index
  const getPoint = useCallback((radius, index) => {
    // 12 o'clock start, clockwise
    const angle = (index * 2 * Math.PI) / totalAxes - Math.PI / 2;
    return {
      x: center + radius * Math.cos(angle),
      y: center + radius * Math.sin(angle),
      angle
    };
  }, [totalAxes, center]);

  // Safe boundary regular pentagon points
  const safePolygonPoints = params
    .map((_, i) => {
      const pt = getPoint(safeRadius, i);
      return `${pt.x},${pt.y}`;
    })
    .join(" ");

  // Grid concentric pentagons (25%, 50%, 75%, 100%)
  const gridRings = [0.25, 0.5, 0.75, 1.0].map((ratio) =>
    params.map((_, i) => {
      const pt = getPoint(maxRadius * ratio, i);
      return `${pt.x},${pt.y}`;
    }).join(" ")
  );

  // Sample actual dynamic footprint points & breach detection
  const { samplePoints, vertices, breaches } = useMemo(() => {
    let breachList = [];
    const pts = [];
    const verts = [];

    params.forEach((p, i) => {
      const ratio = p.calcRatio(p.val);
      const isBreach = p.val < p.safeMin || p.val > p.safeMax;
      if (isBreach) breachList.push(p);

      const pt = getPoint(maxRadius * ratio, i);
      pts.push(`${pt.x},${pt.y}`);
      verts.push({
        ...pt,
        param: p,
        isBreach,
        ratio
      });
    });

    return {
      samplePoints: pts.join(" "),
      vertices: verts,
      breaches: breachList
    };
  }, [params, maxRadius, getPoint]);

  const hasBreach = breaches.length > 0;
  const isOverallWithin = !hasBreach;

  return (
    <div className="bg-slate-900/45 backdrop-blur-2xl border border-white/10 rounded-none p-5 sm:p-6 shadow-2xl flex flex-col justify-between h-full relative group overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent">
      {/* Top Header & Real-time Status Badge */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 w-full pb-3 border-b border-white/5 relative z-10">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-none bg-cyan-950/70 border border-cyan-800/40 text-cyan-400">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-100 uppercase tracking-wider flex items-center gap-2">
              BIS IS 10500 Parametric Radar
            </h3>
            <p className="text-[10px] font-bold text-slate-400">
              Multi-Parametric Compliance Envelope • ML Status:{" "}
              <span className={prediction?.toLowerCase().includes("within") || prediction?.toLowerCase() === "potable" ? "text-emerald-400 font-bold" : "text-red-400 font-bold"}>
                {prediction}
              </span>
            </p>
          </div>
        </div>

        {/* Dynamic Status Badge */}
        <div className="self-start sm:self-auto flex items-center gap-2">
          {isOverallWithin ? (
            <span className="flex items-center gap-1.5 px-3 py-1 rounded-none text-[11px] font-black uppercase tracking-wider bg-emerald-950/70 border border-emerald-500/40 text-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.25)]">
              <ShieldCheck className="w-3.5 h-3.5" />
              100% Within Limit
            </span>
          ) : (
            <span className="flex items-center gap-1.5 px-3 py-1 rounded-none text-[11px] font-black uppercase tracking-wider bg-red-950/70 border border-red-500/40 text-red-400 shadow-[0_0_15px_rgba(239,68,68,0.25)] animate-pulse">
              <AlertOctagon className="w-3.5 h-3.5" />
              {breaches.length} Limit Breach{breaches.length > 1 ? "es" : ""}
            </span>
          )}
        </div>
      </div>

      {/* SVG Radar Chart Display */}
      <div className="relative flex-1 flex items-center justify-center my-2 select-none min-h-[280px]">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className="w-full max-w-[310px] h-auto overflow-visible"
        >
          <defs>
            {/* Compliant Gradient */}
            <radialGradient id="radarCyanGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.45" />
              <stop offset="70%" stopColor="#14b8a6" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#0284c7" stopOpacity="0.08" />
            </radialGradient>

            {/* Breach Gradient */}
            <radialGradient id="radarBreachGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ef4444" stopOpacity="0.5" />
              <stop offset="65%" stopColor="#f59e0b" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#b91c1c" stopOpacity="0.08" />
            </radialGradient>

            {/* Subtle glow filter */}
            <filter id="radarGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* 1. Concentric Pentagonal Web Grid */}
          {gridRings.map((pts, i) => (
            <polygon
              key={`ring-${i}`}
              points={pts}
              fill="none"
              stroke="rgba(255, 255, 255, 0.06)"
              strokeWidth="1"
            />
          ))}

          {/* 2. Axis Spokes connecting Center to Vertices */}
          {params.map((_, i) => {
            const edgePt = getPoint(maxRadius, i);
            return (
              <line
                key={`spoke-${i}`}
                x1={center}
                y1={center}
                x2={edgePt.x}
                y2={edgePt.y}
                stroke="rgba(255, 255, 255, 0.08)"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
            );
          })}

          {/* 3. BIS Safe Boundary Polygon (Green dashed envelope) */}
          <polygon
            points={safePolygonPoints}
            fill="rgba(16, 185, 129, 0.05)"
            stroke="#10b981"
            strokeWidth="1.8"
            strokeDasharray="4 3"
            strokeOpacity="0.75"
          />

          {/* 4. Current Sample Actual Footprint Polygon */}
          <polygon
            points={samplePoints}
            fill={hasBreach ? "url(#radarBreachGrad)" : "url(#radarCyanGrad)"}
            stroke={hasBreach ? "#ef4444" : "#06b6d4"}
            strokeWidth="2.5"
            filter="url(#radarGlow)"
            className="transition-all duration-700 ease-out"
          />

          {/* 5. Center Core Node */}
          <circle cx={center} cy={center} r="3" fill="#06b6d4" opacity="0.6" />

          {/* 6. Interactive Sample Vertices */}
          {vertices.map((v, i) => {
            const isHovered = activeParam?.id === v.param.id;
            return (
              <g
                key={`vertex-${i}`}
                className="cursor-pointer"
                onMouseEnter={() => setActiveParam(v.param)}
                onMouseLeave={() => setActiveParam(null)}
              >
                {/* Breach pulse ring */}
                {v.isBreach && (
                  <circle
                    cx={v.x}
                    cy={v.y}
                    r="8"
                    fill="none"
                    stroke="#ef4444"
                    strokeWidth="1.5"
                    className="animate-ping origin-center"
                  />
                )}

                {/* Outer highlight dot */}
                <circle
                  cx={v.x}
                  cy={v.y}
                  r={isHovered ? "6" : "4.5"}
                  fill={v.isBreach ? "#ef4444" : "#06b6d4"}
                  stroke="#ffffff"
                  strokeWidth="1.5"
                  className="transition-all duration-200"
                />
              </g>
            );
          })}

          {/* 7. Axis Labels around the Perimeter */}
          {params.map((p, i) => {
            const labelPt = getPoint(maxRadius + 22, i);
            const isBreach = p.val < p.safeMin || p.val > p.safeMax;
            return (
              <text
                key={`label-${p.id}`}
                x={labelPt.x}
                y={labelPt.y}
                textAnchor="middle"
                dominantBaseline="central"
                className={`text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                  isBreach
                    ? "fill-red-400 font-black"
                    : activeParam?.id === p.id
                    ? "fill-cyan-300"
                    : "fill-slate-400 hover:fill-slate-200"
                }`}
                onClick={() => setActiveParam(p)}
              >
                {p.short}
              </text>
            );
          })}
        </svg>

        {/* Hover / Active Parameter Tooltip Popup */}
        <AnimatePresence>
          {activeParam && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 5 }}
              className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-slate-950/90 backdrop-blur-xl border border-cyan-500/40 px-3.5 py-2 rounded-none shadow-2xl text-center pointer-events-none z-20 min-w-[210px]"
            >
              <div className="flex items-center justify-between gap-3 text-xs font-bold text-slate-200 border-b border-white/10 pb-1 mb-1">
                <span>{activeParam.name}</span>
                <span className={activeParam.val >= activeParam.safeMin && activeParam.val <= activeParam.safeMax ? "text-emerald-400" : "text-red-400"}>
                  {activeParam.val >= activeParam.safeMin && activeParam.val <= activeParam.safeMax ? "Within Limit" : "Breached"}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Current Reading:</span>
                <span className="font-mono font-bold text-slate-100">{activeParam.val.toFixed(2)} {activeParam.unit}</span>
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-400 mt-0.5">
                <span>BIS IS 10500:</span>
                <span className="font-mono text-cyan-300">{activeParam.bisLimit}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer Legend */}
      <div className="flex items-center justify-center gap-4 pt-3 border-t border-white/5 text-[10px] font-bold uppercase tracking-wider text-slate-400 select-none">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-0.5 bg-emerald-400 rounded-none border-t border-dashed border-emerald-300" />
          <span>BIS Safe Envelope (≤ 100%)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className={`w-2.5 h-2.5 rounded-none ${hasBreach ? "bg-red-500/40 border border-red-500" : "bg-cyan-500/40 border border-cyan-400"}`} />
          <span>Current Sample Footprint</span>
        </div>
      </div>
    </div>
  );
};

export default BisRadarChart;

