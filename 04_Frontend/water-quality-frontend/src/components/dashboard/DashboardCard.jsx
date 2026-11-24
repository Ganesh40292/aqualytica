import { motion } from "framer-motion";
import CountUpRaw from "react-countup";

const CountUp = typeof CountUpRaw === "function" ? CountUpRaw : (CountUpRaw.default || CountUpRaw);

function DashboardCard({
  title,
  value,
  color,
  suffix = "",
  icon,
}) {
  const glowMap = {
    "text-cyan-400": "hover:shadow-[0_0_35px_rgba(6,182,212,0.22)] hover:border-cyan-400/45",
    "text-green-400": "hover:shadow-[0_0_35px_rgba(34,197,94,0.22)] hover:border-green-400/45",
    "text-red-400": "hover:shadow-[0_0_35px_rgba(239,68,68,0.22)] hover:border-red-400/45",
    "text-yellow-400": "hover:shadow-[0_0_35px_rgba(250,204,21,0.22)] hover:border-yellow-400/45"
  };

  const currentGlow = glowMap[color] || "hover:shadow-[0_0_30px_rgba(6,182,212,0.2)]";

  return (
    <motion.div
      variants={{
        initial: { opacity: 0, y: 15 },
        animate: { opacity: 1, y: 0 }
      }}
      whileHover={{ y: -6, transition: { duration: 0.2 } }}
      className={`h-full bg-slate-900/60 backdrop-blur-2xl rounded-none p-5 sm:p-6 shadow-2xl border border-white/10 transition-all duration-300 relative overflow-hidden group min-h-[165px] sm:min-h-[175px] flex flex-col items-center justify-center text-center ${currentGlow} before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent`}
    >
      {/* Background radial accent glow on hover */}
      <div className="absolute -inset-px bg-gradient-to-r from-transparent via-cyan-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-none pointer-events-none" />

      {/* Centered Column Layout */}
      <div className="flex flex-col items-center justify-center space-y-3 relative z-10 w-full">
        {/* Icon (Centered top) */}
        <div className={`p-3 rounded-none bg-slate-950/80 border border-white/10 group-hover:scale-105 transition-transform duration-300 shadow-lg shrink-0 ${color}`}>
          {icon}
        </div>

        {/* Text Details (Centered bottom) */}
        <div className="space-y-1 w-full">
          <p className="text-slate-400 text-xs font-bold uppercase tracking-wider leading-none">
            {title}
          </p>

          <h2 className={`text-3xl sm:text-4xl font-black tracking-tight leading-none mt-1 ${color}`}>
            <CountUp end={Number(value) || 0} duration={1.5} separator="," decimals={suffix === "%" ? 1 : 0} />
            {suffix}
          </h2>
        </div>
      </div>
    </motion.div>
  );
}

export default DashboardCard;

