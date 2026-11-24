import { useState } from "react";
import PageWrapper from "../../components/common/PageWrapper";
import SystemStatus from "../../components/settings/SystemStatus";
import PipelineDiagnosticsStudioHUD from "../../components/settings/PipelineDiagnosticsStudioHUD";
import SensorCalibrationWizardHUD from "../../components/settings/SensorCalibrationWizardHUD";
import HardwareCalibrationTab from "../../components/settings/HardwareCalibrationTab";
import RegulatoryThresholdsTab from "../../components/settings/RegulatoryThresholdsTab";
import TelemetryNetworkTab from "../../components/settings/TelemetryNetworkTab";
import UserExperienceTab from "../../components/settings/UserExperienceTab";
import OfflineTelemetrySyncManager from "../../components/common/OfflineTelemetrySyncManager";
import LabCertificateButton from "../../components/common/LabCertificateButton";

import {
  Server,
  Activity,
  Cpu,
  ShieldCheck,
  Network,
  Palette,
  Sliders,
  Settings as SettingsIcon,
  Sparkles,
  Layers,
  Wrench
} from "lucide-react";

/**
 * System Administration & Configuration Hub
 * Route: /settings
 * Spacious, breathable layout with generous section padding, clear typography,
 * and high-contrast glassmorphic card boundaries.
 * Includes Option 2 (Live Sensor Calibration Wizard) & Option 3 (Offline Telemetry Buffer).
 */
const Settings = () => {
  const [activeTab, setActiveTab] = useState("pipeline");

  const tabs = [
    {
      id: "pipeline",
      label: "Pipeline & Diagnostics",
      icon: Activity,
      desc: "5-Tier latency waterfall & jitter profiling"
    },
    {
      id: "wizard",
      label: "Calibration Wizard",
      icon: Wrench,
      desc: "Live probe 2-point drift compensator"
    },
    {
      id: "cluster",
      label: "Microservices Cluster",
      icon: Server,
      desc: "Spring Boot, Flask ML & Supabase DB health"
    },
    {
      id: "calibration",
      label: "Firmware Constants",
      icon: Cpu,
      desc: "Raw ADC equations & register offsets"
    },
    {
      id: "regulatory",
      label: "BIS IS 10500 Rules",
      icon: ShieldCheck,
      desc: "Statutory thresholds & anomaly alerts"
    },
    {
      id: "telemetry",
      label: "Network & MQTT",
      icon: Network,
      desc: "Broker addresses & telemetry topics"
    },
    {
      id: "appearance",
      label: "Sensory & Theme",
      icon: Palette,
      desc: "Audio feedback & visual styling"
    }
  ];

  return (
    <PageWrapper className="space-y-8 sm:space-y-10 max-w-7xl mx-auto pb-24">
      {/* ─── 1. SPACIOUS HERO CONSOLE HEADER ─── */}
      <header className="bg-slate-900/50 backdrop-blur-2xl border border-slate-800/70 rounded-none p-6 sm:p-10 shadow-2xl relative overflow-hidden flex flex-col lg:flex-row lg:items-center justify-between gap-8 no-print">
        {/* Subtle decorative glow in top-right */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-500/10 rounded-none blur-3xl pointer-events-none -mr-20 -mt-20" />
        <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />

        <div className="space-y-3 relative z-10">
          <div className="flex flex-wrap items-center gap-3">
            <span className="px-3.5 py-1.5 rounded-none bg-cyan-950/80 border border-cyan-800/80 text-cyan-400 text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-[0_0_12px_rgba(6,182,212,0.15)]">
              <SettingsIcon size={14} className="text-cyan-400" />
              Aqualytica Control Plane
            </span>
            <span className="px-3.5 py-1.5 rounded-none bg-slate-800/80 border border-slate-700/80 text-slate-300 text-xs font-semibold uppercase tracking-wider font-mono">
              Hardware: ESP32 DevKit V1
            </span>
            <span className="px-3.5 py-1.5 rounded-none bg-emerald-950/70 border border-emerald-800/80 text-emerald-400 text-xs font-semibold flex items-center gap-2 font-mono">
              <span className="w-2 h-2 rounded-none bg-emerald-400 shadow-[0_0_8px_#10b981] animate-pulse" />
              Microservices Active
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight pt-1 uppercase">
            System Configuration & Operational Hub
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 font-normal max-w-3xl leading-relaxed">
            Manage distributed latency profiling, microservice cluster connectivity, physical sensor calibration offsets, and BIS IS 10500:2012 regulatory enforcement parameters.
          </p>
        </div>

        {/* Regulatory Badge & Lab Certificate Action */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 relative z-10 self-start lg:self-auto shrink-0">
          <LabCertificateButton />
          <div className="flex items-center gap-4 px-5 py-3 rounded-none bg-slate-950/80 border border-slate-800 shadow-xl">
            <div className="p-2 rounded-none bg-cyan-950/60 border border-cyan-800/80 text-cyan-400">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-black tracking-widest block font-mono">
                Statutory Standard
              </span>
              <span className="text-sm font-black text-white font-mono mt-0.5 block">
                BIS IS 10500:2012
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* ─── UPGRADE 3: OFFLINE TELEMETRY SYNC BUFFER ─── */}
      <OfflineTelemetrySyncManager />

      {/* ─── 2. SPACIOUS & CLEAR CATEGORY NAVIGATION TABS ─── */}
      <section className="bg-slate-900/50 backdrop-blur-2xl border border-slate-800/70 rounded-none p-3 shadow-xl">
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center gap-2 p-3 rounded-none text-xs font-bold transition-all duration-300 cursor-pointer text-center border ${
                  isActive
                    ? "bg-gradient-to-r from-cyan-600/90 to-teal-600/90 text-white shadow-[0_0_20px_rgba(6,182,212,0.3)] border-cyan-400"
                    : "bg-slate-950/60 text-slate-400 hover:text-white hover:bg-slate-800/60 border-slate-800/80"
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-white" : "text-slate-400"}`} />
                <span className="font-semibold tracking-wide truncate w-full">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* ─── 3. ACTIVE TAB VIEWPORT WITH GENEROUS INNER SPACING ─── */}
      <main className="w-full animate-in fade-in duration-300">
        {activeTab === "pipeline" && <PipelineDiagnosticsStudioHUD />}
        {activeTab === "wizard" && <SensorCalibrationWizardHUD />}
        {activeTab === "cluster" && <SystemStatus />}
        {activeTab === "calibration" && <HardwareCalibrationTab />}
        {activeTab === "regulatory" && <RegulatoryThresholdsTab />}
        {activeTab === "telemetry" && <TelemetryNetworkTab />}
        {activeTab === "appearance" && <UserExperienceTab />}
      </main>
    </PageWrapper>
  );
};

export default Settings;
