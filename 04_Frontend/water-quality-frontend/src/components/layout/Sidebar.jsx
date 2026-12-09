import { useState, useEffect, useCallback } from "react";
import { NavLink, useLocation, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, User, ShieldCheck, LogOut, Cpu, Database, Server, Brain } from "lucide-react";
import navLinks from "../../constants/navLinks";
import useLiveClock from "../../hooks/useLiveClock";
import axios from "axios";
import { getBackendOrigin, getMlOrigin } from "../../utils/apiConfig";

const Sidebar = ({ collapsed, setCollapsed }) => {
  const location = useLocation();
  const { time, date } = useLiveClock();
  const [hoveredPath, setHoveredPath] = useState(null);

  // Live System Health checks
  const [status, setStatus] = useState({
    backend: "checking",
    db: "checking",
    python: "checking",
    model: "checking"
  });

  const checkHealth = useCallback(async () => {
    const newStatus = {
      backend: "offline",
      db: "offline",
      python: "offline",
      model: "offline"
    };

    try {
      const backendRes = await axios.get(`${getBackendOrigin()}/api/health`, { timeout: 2000 });
      if (backendRes.status === 200) {
        newStatus.backend = "online";
        newStatus.db = "online";
      }
    } catch {
      newStatus.backend = "offline";
      newStatus.db = "offline";
    }

    try {
      const pythonRes = await axios.get(`${getMlOrigin()}/`, { timeout: 2000 });
      if (pythonRes.status === 200) {
        newStatus.python = "online";
        newStatus.model = "online";
      }
    } catch {
      newStatus.python = "offline";
      newStatus.model = "offline";
    }

    setStatus(newStatus);
  }, []);

  const [username, setUsername] = useState(() => {
    return localStorage.getItem("wqms-username") || "Dr. A. Sharma";
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      checkHealth();
    }, 0);
    const interval = setInterval(checkHealth, 5000);
    
    const handleStorageChange = () => {
      setUsername(localStorage.getItem("wqms-username") || "Dr. A. Sharma");
    };
    window.addEventListener("storage", handleStorageChange);
    
    return () => {
      clearTimeout(timer);
      clearInterval(interval);
      window.removeEventListener("storage", handleStorageChange);
    };
  }, [checkHealth]);

  const toggleCollapse = () => {
    setCollapsed(!collapsed);
  };

  const handleLogout = () => {
    localStorage.removeItem("wqms-logged-in");
    localStorage.removeItem("wqms-username");
    localStorage.removeItem("wqms-email");
    window.location.reload();
  };

  const getStatusDot = (state) => {
    if (state === "online") return "bg-green-500 shadow-[0_0_8px_#22c55e]";
    if (state === "offline") return "bg-red-500 shadow-[0_0_8px_#ef4444]";
    return "bg-slate-500 animate-pulse";
  };

  return (
    <motion.aside
      animate={{ width: collapsed ? 96 : 280 }}
      transition={{ duration: 0.3, ease: [0.25, 0.8, 0.25, 1] }}
      className="bg-slate-950/40 backdrop-blur-3xl border-r border-slate-800/40 h-full flex flex-col relative z-30 shrink-0 select-none shadow-[10px_0_40px_rgba(0,0,0,0.4)] overflow-hidden"
    >
      {/* 🌌 Animated High-Visibility Neon Background Blobs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        
        {/* Glowing Vibrant Cyan Blob (Top Left) */}
        <motion.div
          animate={{
            x: [-20, 60, -40, -20],
            y: [-20, -50, 40, -20],
            scale: [1, 1.25, 0.85, 1],
          }}
          transition={{
            duration: 12,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute -top-12 -left-12 w-64 h-64 rounded-full bg-cyan-500/25 blur-2xl"
        />

        {/* Glowing Vibrant Purple Blob (Bottom Right) */}
        <motion.div
          animate={{
            x: [20, -50, 40, 20],
            y: [20, 40, -40, 20],
            scale: [1, 0.85, 1.2, 1],
          }}
          transition={{
            duration: 15,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute bottom-28 -right-12 w-64 h-64 rounded-full bg-purple-500/20 blur-2xl"
        />
      </div>

      {/* Floating Border Toggle Button */}
      <button
        onClick={toggleCollapse}
        className="absolute -right-4 top-24 z-50 p-2.5 rounded-full bg-slate-900 border border-slate-800 hover:border-cyan-500/50 hover:bg-slate-800 text-slate-400 hover:text-cyan-400 transition-all shadow-md cursor-pointer"
      >
        {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
      </button>

      {/* Header Logo */}
      <div className="px-5 py-5 flex items-center gap-3.5 border-b border-slate-800/80 min-h-[88px] justify-start relative z-10">
        <div
          className="relative w-11 h-11 flex items-center justify-center shrink-0 rounded-none bg-gradient-to-br from-cyan-950 to-slate-950 border border-cyan-500/40 shadow-[0_0_16px_rgba(6,182,212,0.28)]"
          aria-label="Aqualytica Logo"
        >
          <svg
            viewBox="0 0 40 40"
            className="w-7 h-7"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="aqDropGrad" x1="8" y1="4" x2="32" y2="36" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#22d3ee" />
                <stop offset="100%" stopColor="#0d9488" />
              </linearGradient>
            </defs>
            <path
              d="M20 4C20 4 9 16.5 9 24.5C9 30.575 13.925 35.5 20 35.5C26.075 35.5 31 30.575 31 24.5C31 16.5 20 4 20 4Z"
              fill="url(#aqDropGrad)"
              fillOpacity="0.22"
              stroke="url(#aqDropGrad)"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path
              d="M12.5 25.5C14.5 23.5 16.5 23.5 18.5 25.5C20.5 27.5 22.5 27.5 24.5 25.5C25.8 24.2 26.8 24 27.8 24.5"
              stroke="#67e8f9"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <circle cx="16.5" cy="17.5" r="1.6" fill="#a5f3fc" />
          </svg>
        </div>

        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col min-w-0"
            >
              <span className="font-black text-2xl tracking-tight text-slate-100 leading-none">
                Aqualytica
              </span>
              <span className="text-[10px] font-bold text-cyan-400/80 uppercase tracking-wider mt-1.5 leading-snug">
                Water Quality Monitoring
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Middle Part: Live clock time and date */}
      {!collapsed && (
        <div className="mx-5 mt-5 p-4 rounded-none bg-slate-950/60 border border-slate-800/80 flex flex-col items-center justify-center text-center shadow-inner relative overflow-hidden z-10">
          <div className="absolute top-0 left-0 w-full h-[1.5px] bg-gradient-to-r from-transparent via-cyan-500/30 to-transparent" />
          <span className="text-xl font-black text-slate-100 tracking-tight leading-none font-mono">
            {time || "00:00:00 AM"}
          </span>
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mt-1.5">
            {date || "Loading Date..."}
          </span>
        </div>
      )}

      {/* Navigation List */}
      <nav 
        className="flex-1 px-4 py-3 overflow-y-auto scrollbar-none relative z-10"
        onMouseLeave={() => setHoveredPath(null)}
      >
        {navLinks.map((link) => {
          const Icon = link.icon;
          const isActive = location.pathname === link.path;
          
          let badge = null;
          if (link.path === "/prediction") badge = "TEST";
          if (link.path === "/telemetry") badge = "LIVE";

          return (
            <NavLink
              key={link.path}
              to={link.path}
              onMouseEnter={() => setHoveredPath(link.path)}
              className={({ isActive }) =>
                `flex items-center justify-between px-3.5 py-2.5 rounded-none transition-all duration-200 relative group font-bold text-sm mb-1.5 border cursor-pointer ${
                  isActive
                    ? "text-cyan-400 bg-slate-900/80 border-cyan-800/40 shadow-[inset_0_0_12px_rgba(6,182,212,0.06)]"
                    : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/40 border-transparent bg-slate-950/10"
                }`
              }
            >
              {/* Floating Hover highlight background pill */}
              <AnimatePresence>
                {hoveredPath === link.path && !isActive && (
                  <motion.div
                    layoutId="hoverHighlight"
                    className="absolute inset-0 bg-slate-800/40 border border-slate-800/30 rounded-none z-0"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.15 }}
                  />
                )}
              </AnimatePresence>

              {/* Content items */}
              <div className="flex items-center gap-3 min-w-0 z-10 relative">
                <Icon className={`w-4 h-4 shrink-0 transition-transform duration-300 group-hover:scale-110 ${
                  isActive ? "text-cyan-400 drop-shadow-[0_0_6px_rgba(6,182,212,0.3)]" : "text-slate-400 group-hover:text-slate-200"
                }`} />
                
                {!collapsed && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="truncate tracking-wide"
                  >
                    {link.label}
                  </motion.span>
                )}
              </div>

              {/* Link Badges */}
              {!collapsed && badge && (
                <span className={`text-[10px] font-black px-2 py-0.5 rounded-none uppercase tracking-wider z-10 relative ${
                  badge === "LIVE" 
                    ? "bg-emerald-950/50 border border-emerald-800/40 text-emerald-400 animate-pulse" 
                    : "bg-cyan-950/50 border border-cyan-800/40 text-cyan-400"
                }`}>
                  {badge}
                </span>
              )}

              {/* Active side indicator */}
              {isActive && (
                <motion.div
                  layoutId="activeIndicator"
                  className="absolute left-0 w-[4px] h-7 bg-cyan-500 rounded-r-full shadow-[0_0_8px_#06b6d4] z-10"
                  transition={{ type: "spring", stiffness: 350, damping: 30 }}
                />
              )}

              {/* Collapsed Tooltip */}
              {collapsed && (
                <div className="absolute left-26 scale-0 group-hover:scale-100 opacity-0 group-hover:opacity-100 transition-all duration-200 bg-slate-900 border border-slate-800 text-slate-200 text-sm font-semibold rounded-none px-3.5 py-2.5 shadow-2xl pointer-events-none whitespace-nowrap z-50">
                  {link.label}
                  {badge && <span className="ml-2.5 text-[9px] bg-cyan-950 px-1.5 py-0.5 border border-cyan-800/40 text-cyan-400 rounded-none">{badge}</span>}
                </div>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom Part: Real-time System Integration statuses panel */}
      {!collapsed && (
        <div className="mx-5 mb-5 p-4 rounded-none bg-slate-950/50 border border-slate-800/80 space-y-3 relative overflow-hidden z-10">
          <div className="flex items-center gap-2 border-b border-slate-800/80 pb-2.5">
            <Server className="w-4 h-4 text-cyan-400" />
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">System Integration</span>
          </div>

          <div className="space-y-3 text-xs font-semibold text-slate-300">
            <div className="flex justify-between items-center">
              <span className="flex items-center gap-2"><Server size={13} className="text-slate-500" /> REST API Port: 8080</span>
              <span className={`w-2.5 h-2.5 rounded-full ${getStatusDot(status.backend)}`} />
            </div>
            
            <div className="flex justify-between items-center">
              <span className="flex items-center gap-2"><Cpu size={13} className="text-slate-500" /> ML Service Port: 5000</span>
              <span className={`w-2.5 h-2.5 rounded-full ${getStatusDot(status.python)}`} />
            </div>

            <div className="flex justify-between items-center">
              <span className="flex items-center gap-2"><Database size={13} className="text-slate-500" /> Supabase PostgreSQL</span>
              <span className={`w-2.5 h-2.5 rounded-full ${getStatusDot(status.db)}`} />
            </div>

            <div className="flex justify-between items-center">
              <span className="flex items-center gap-2"><Brain size={13} className="text-slate-500" /> Classifier Model</span>
              <span className={`w-2.5 h-2.5 rounded-full ${getStatusDot(status.model)}`} />
            </div>
          </div>
        </div>
      )}

      {/* User profile section */}
      <div className="p-5 border-t border-slate-800/80 bg-slate-950/30 relative z-10">
        <div className={`flex items-center gap-3.5 p-3 rounded-none border border-transparent ${collapsed ? "justify-center" : "bg-slate-950/50 border-slate-800"}`}>
          {/* Avatar core */}
          <Link to="/profile" className="relative w-10 h-10 rounded-full p-[2px] bg-gradient-to-tr from-cyan-500 to-teal-400 shrink-0 shadow-[0_0_8px_rgba(6,182,212,0.15)] block">
            <div className="w-full h-full rounded-full bg-slate-900 flex items-center justify-center border border-slate-950">
              <User className="w-5 h-5 text-slate-400" />
            </div>
            <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-green-500 border-2 border-slate-900" />
          </Link>

          {/* User information details */}
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex-1 min-w-0"
            >
              <Link to="/profile" className="text-sm font-bold text-slate-200 hover:text-cyan-400 truncate flex items-center gap-1">
                {username}
                <ShieldCheck className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              </Link>
            </motion.div>
          )}

          {/* Logout Action Button */}
          {!collapsed && (
            <button
              onClick={handleLogout}
              className="p-2 rounded-none hover:bg-slate-900 text-slate-500 hover:text-red-400 transition-colors cursor-pointer"
              title="Log Out Access"
            >
              <LogOut size={16} />
            </button>
          )}
        </div>
      </div>
    </motion.aside>
  );
};

export default Sidebar;