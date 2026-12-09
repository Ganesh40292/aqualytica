import { motion } from "framer-motion";

function DashboardHero({ children }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="w-full rounded-none p-5 sm:p-6 bg-slate-900/45 border border-white/10 shadow-2xl backdrop-blur-2xl relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-bold text-slate-100 tracking-wide">
            Water Quality Overview
          </h2>
          <p className="text-slate-400 text-xs sm:text-sm mt-1 leading-relaxed">
            Real-time sensor monitoring, BIS IS 10500:2012 compliance status, and recent sample readings.
          </p>
        </div>
        {children && (
          <div className="shrink-0 flex flex-wrap items-center gap-3">
            {children}
          </div>
        )}
      </div>
    </motion.section>
  );
}

export default DashboardHero;
