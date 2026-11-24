import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import PageWrapper from "../../components/common/PageWrapper";
import ModelInfoCard from "../../components/about/ModelInfoCard";
import ArchitectureFlowchart from "../../components/about/ArchitectureFlowchart";
import SensorCalibrationCard from "../../components/about/SensorCalibrationCard";
import AnomalyDetectionOverview from "../../components/about/AnomalyDetectionOverview";
import SystemSpecsTable from "../../components/about/SystemSpecsTable";
import { 
  BookOpen, Layers, Brain, Target, Terminal, Compass, 
  ShieldCheck, Cpu, Award, ChevronDown, 
  ChevronsUpDown, Sparkles, Check
} from "lucide-react";

/**
 * About System & Academic Project Overview
 * Clear, concise, evaluator-friendly presentation with high-contrast text and crisp typography.
 */
const About = () => {
  const [openSections, setOpenSections] = useState({
    1: true,
    2: true,
    3: false,
    4: false,
    5: false,
    6: false,
  });

  const toggleSection = (id) => {
    setOpenSections((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const expandAll = () => {
    setOpenSections({ 1: true, 2: true, 3: true, 4: true, 5: true, 6: true });
  };

  const collapseAll = () => {
    setOpenSections({ 1: false, 2: false, 3: false, 4: false, 5: false, 6: false });
  };

  const allExpanded = Object.values(openSections).every(Boolean);

  const sectionsList = [
    { id: 1, title: "Overview & Objectives", icon: BookOpen, color: "text-cyan-400" },
    { id: 2, title: "System Architecture", icon: Layers, color: "text-purple-400" },
    { id: 3, title: "Sensors & Calibration", icon: Cpu, color: "text-cyan-400" },
    { id: 4, title: "Anomaly Detection Guardrails", icon: ShieldCheck, color: "text-amber-400" },
    { id: 5, title: "Random Forest ML Model", icon: Brain, color: "text-emerald-400" },
    { id: 6, title: "Hardware & Software Specs", icon: Terminal, color: "text-yellow-400" },
  ];

  return (
    <PageWrapper className="space-y-6 sm:space-y-8 max-w-6xl mx-auto pb-20">
      {/* Hero Title Section */}
      <div className="bg-slate-900/40 backdrop-blur-3xl border border-slate-800/50 rounded-none p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-cyan-500/10 via-purple-500/5 to-transparent rounded-none blur-3xl pointer-events-none" />
        <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-cyan-500/40 to-transparent" />

        <div className="relative z-10 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-none bg-cyan-950/60 border border-cyan-800/50 text-cyan-400 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
              <Award size={13} /> Final-Year Major Project
            </span>
            <span className="px-3 py-1 rounded-none bg-purple-950/60 border border-purple-800/50 text-purple-400 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles size={13} /> IoT + Machine Learning
            </span>
            <span className="px-3 py-1 rounded-none bg-emerald-950/60 border border-emerald-800/50 text-emerald-400 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
              <ShieldCheck size={13} /> BIS IS 10500:2012 Compliance
            </span>
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight">
              AQUALYTICA
            </h1>
            <p className="text-sm sm:text-base text-cyan-400 font-semibold tracking-wide mt-1">
              IoT-Based Smart Water Quality Monitoring and Anomaly Detection System Using Machine Learning
            </p>
          </div>

          <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed font-normal">
            A real-time environmental monitoring platform uniting submersible physical sensors, sub-second MQTT telemetry, deterministic safety bounds, and a trained Random Forest model for automated potability classification.
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/60">
            <div className="flex flex-wrap gap-2 text-xs font-mono">
              <span className="text-slate-400 font-bold uppercase">Quick Navigation:</span>
              {sectionsList.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => {
                    setOpenSections((prev) => ({ ...prev, [sec.id]: true }));
                    const el = document.getElementById(`about-sec-${sec.id}`);
                    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}
                  className="text-cyan-400 hover:text-white underline cursor-pointer"
                >
                  {sec.title}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={allExpanded ? collapseAll : expandAll}
              className="px-3 py-1 text-xs font-mono font-bold uppercase rounded-none border border-slate-700 bg-slate-900 text-slate-300 hover:text-white cursor-pointer"
            >
              {allExpanded ? "Collapse All" : "Expand All"}
            </button>
          </div>
        </div>
      </div>

      {/* SECTION 1: OVERVIEW */}
      <div id="about-sec-1" className="bg-slate-900/40 backdrop-blur-2xl border border-slate-800/50 rounded-none overflow-hidden shadow-xl">
        <button
          type="button"
          onClick={() => toggleSection(1)}
          className="w-full p-5 sm:p-6 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-slate-900/40 transition-colors"
        >
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-none bg-cyan-950/40 border border-cyan-800/40 flex items-center justify-center text-cyan-400 shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-mono font-bold text-cyan-400 uppercase tracking-widest">Section 01</span>
              <h3 className="text-base sm:text-lg font-bold text-white mt-0.5">
                Project Overview & Objectives
              </h3>
            </div>
          </div>
          <ChevronDown className={`w-4 h-4 transition-transform duration-300 text-slate-400 ${openSections[1] ? "rotate-180 text-cyan-400" : ""}`} />
        </button>

        {openSections[1] && (
          <div className="p-6 sm:p-8 space-y-5 border-t border-slate-800/60 bg-slate-950/30">
            <div className="space-y-3 text-sm sm:text-base text-slate-200 leading-relaxed font-normal">
              <p>
                Conventional water potability verification depends on manual sample collection and lab-based chemical titration requiring 24 to 72 hours. This delay makes timely detection of sudden industrial leaks, agricultural runoff, or sewage intrusion virtually impossible.
              </p>
              <p>
                <strong className="text-white font-bold">Aqualytica</strong> solves this with continuous, autonomous in-situ measurement. Submersible probes measure 5 core physicochemical indicators, stream telemetry packets via MQTT over Wi-Fi, validate physical limits, and evaluate potability in 0.03 ms using a trained Random Forest classifier.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="p-5 rounded-none bg-slate-950/60 border border-slate-800 space-y-2.5">
                <span className="text-xs font-mono font-bold text-cyan-400 uppercase tracking-wider block">
                  Core Project Deliverables
                </span>
                <ul className="space-y-2 text-xs sm:text-sm text-slate-300">
                  <li className="flex items-start gap-2">
                    <Check size={15} className="text-cyan-400 shrink-0 mt-0.5" />
                    <span>In-situ sampling of pH, Turbidity, TDS, Temperature, and EC.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check size={15} className="text-cyan-400 shrink-0 mt-0.5" />
                    <span>Real-time sub-second MQTT telemetry transmission to Spring Boot.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check size={15} className="text-cyan-400 shrink-0 mt-0.5" />
                    <span>Deterministic sensor fault and out-of-bounds anomaly guardrails.</span>
                  </li>
                </ul>
              </div>

              <div className="p-5 rounded-none bg-slate-950/60 border border-slate-800 space-y-2.5">
                <span className="text-xs font-mono font-bold text-purple-400 uppercase tracking-wider block">
                  Key Academic Highlights
                </span>
                <ul className="space-y-2 text-xs sm:text-sm text-slate-300">
                  <li className="flex items-start gap-2">
                    <Check size={15} className="text-purple-400 shrink-0 mt-0.5" />
                    <span>82.60% Testing Accuracy & 89.06% Precision on validation dataset.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check size={15} className="text-purple-400 shrink-0 mt-0.5" />
                    <span>Two-tier intelligence isolating hardware faults from ML inference.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check size={15} className="text-purple-400 shrink-0 mt-0.5" />
                    <span>Full compliance with BIS IS 10500:2012 drinking water standards.</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* SECTION 2: SYSTEM ARCHITECTURE */}
      <div id="about-sec-2" className="bg-slate-900/40 backdrop-blur-2xl border border-slate-800/50 rounded-none overflow-hidden shadow-xl">
        <button
          type="button"
          onClick={() => toggleSection(2)}
          className="w-full p-5 sm:p-6 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-slate-900/40 transition-colors"
        >
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-none bg-purple-950/40 border border-purple-800/40 flex items-center justify-center text-purple-400 shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-mono font-bold text-purple-400 uppercase tracking-widest">Section 02</span>
              <h3 className="text-base sm:text-lg font-bold text-white mt-0.5">
                Cyber-Physical System Architecture
              </h3>
            </div>
          </div>
          <ChevronDown className={`w-4 h-4 transition-transform duration-300 text-slate-400 ${openSections[2] ? "rotate-180 text-cyan-400" : ""}`} />
        </button>

        {openSections[2] && (
          <div className="p-6 sm:p-8 space-y-6 border-t border-slate-800/60 bg-slate-950/30">
            <ArchitectureFlowchart />
          </div>
        )}
      </div>

      {/* SECTION 3: SENSORS & FORMULAS */}
      <div id="about-sec-3" className="bg-slate-900/40 backdrop-blur-2xl border border-slate-800/50 rounded-none overflow-hidden shadow-xl">
        <button
          type="button"
          onClick={() => toggleSection(3)}
          className="w-full p-5 sm:p-6 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-slate-900/40 transition-colors"
        >
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-none bg-cyan-950/40 border border-cyan-800/40 flex items-center justify-center text-cyan-400 shrink-0">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-mono font-bold text-cyan-400 uppercase tracking-widest">Section 03</span>
              <h3 className="text-base sm:text-lg font-bold text-white mt-0.5">
                Physical Sensors, Pinouts & Conversion Equations
              </h3>
            </div>
          </div>
          <ChevronDown className={`w-4 h-4 transition-transform duration-300 text-slate-400 ${openSections[3] ? "rotate-180 text-cyan-400" : ""}`} />
        </button>

        {openSections[3] && (
          <div className="p-6 sm:p-8 space-y-6 border-t border-slate-800/60 bg-slate-950/30">
            <SensorCalibrationCard />
          </div>
        )}
      </div>

      {/* SECTION 4: ANOMALY INTELLIGENCE */}
      <div id="about-sec-4" className="bg-slate-900/40 backdrop-blur-2xl border border-slate-800/50 rounded-none overflow-hidden shadow-xl">
        <button
          type="button"
          onClick={() => toggleSection(4)}
          className="w-full p-5 sm:p-6 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-slate-900/40 transition-colors"
        >
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-none bg-amber-950/40 border border-amber-800/40 flex items-center justify-center text-amber-400 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-mono font-bold text-amber-400 uppercase tracking-widest">Section 04</span>
              <h3 className="text-base sm:text-lg font-bold text-white mt-0.5">
                Deterministic Anomaly Detection Guardrails
              </h3>
            </div>
          </div>
          <ChevronDown className={`w-4 h-4 transition-transform duration-300 text-slate-400 ${openSections[4] ? "rotate-180 text-cyan-400" : ""}`} />
        </button>

        {openSections[4] && (
          <div className="p-6 sm:p-8 space-y-6 border-t border-slate-800/60 bg-slate-950/30">
            <AnomalyDetectionOverview />
          </div>
        )}
      </div>

      {/* SECTION 5: RANDOM FOREST ML */}
      <div id="about-sec-5" className="bg-slate-900/40 backdrop-blur-2xl border border-slate-800/50 rounded-none overflow-hidden shadow-xl">
        <button
          type="button"
          onClick={() => toggleSection(5)}
          className="w-full p-5 sm:p-6 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-slate-900/40 transition-colors"
        >
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-none bg-emerald-950/40 border border-emerald-800/40 flex items-center justify-center text-emerald-400 shrink-0">
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-mono font-bold text-emerald-400 uppercase tracking-widest">Section 05</span>
              <h3 className="text-base sm:text-lg font-bold text-white mt-0.5">
                Random Forest ML Model Architecture & Metrics
              </h3>
            </div>
          </div>
          <ChevronDown className={`w-4 h-4 transition-transform duration-300 text-slate-400 ${openSections[5] ? "rotate-180 text-cyan-400" : ""}`} />
        </button>

        {openSections[5] && (
          <div className="p-6 sm:p-8 space-y-6 border-t border-slate-800/60 bg-slate-950/30">
            <ModelInfoCard />
          </div>
        )}
      </div>

      {/* SECTION 6: SYSTEM SPECS TABLE */}
      <div id="about-sec-6" className="bg-slate-900/40 backdrop-blur-2xl border border-slate-800/50 rounded-none overflow-hidden shadow-xl">
        <button
          type="button"
          onClick={() => toggleSection(6)}
          className="w-full p-5 sm:p-6 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-slate-900/40 transition-colors"
        >
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-none bg-yellow-950/40 border border-yellow-800/40 flex items-center justify-center text-yellow-400 shrink-0">
              <Terminal className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-mono font-bold text-yellow-400 uppercase tracking-widest">Section 06</span>
              <h3 className="text-base sm:text-lg font-bold text-white mt-0.5">
                Hardware, Firmware & Full-Stack Specifications
              </h3>
            </div>
          </div>
          <ChevronDown className={`w-4 h-4 transition-transform duration-300 text-slate-400 ${openSections[6] ? "rotate-180 text-cyan-400" : ""}`} />
        </button>

        {openSections[6] && (
          <div className="p-6 sm:p-8 space-y-6 border-t border-slate-800/60 bg-slate-950/30">
            <SystemSpecsTable />
          </div>
        )}
      </div>
    </PageWrapper>
  );
};

export default About;
