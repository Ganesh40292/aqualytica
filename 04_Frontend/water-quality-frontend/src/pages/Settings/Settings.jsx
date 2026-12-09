import { useState } from "react";
import PageWrapper from "../../components/common/PageWrapper";
import SystemStatus from "../../components/settings/SystemStatus";
import HardwareCalibrationTab from "../../components/settings/HardwareCalibrationTab";
import RegulatoryThresholdsTab from "../../components/settings/RegulatoryThresholdsTab";
import TelemetryNetworkTab from "../../components/settings/TelemetryNetworkTab";
import UserExperienceTab from "../../components/settings/UserExperienceTab";

import {
  Server,
  Cpu,
  ShieldCheck,
  Network,
  Palette,
  Settings as SettingsIcon
} from "lucide-react";

/**
 * Streamlined System Settings Page
 * Route: /settings
 * Concise, clear configuration tabs for system health, calibration, BIS thresholds, network, and preferences.
 */
const Settings = () => {
  const [activeTab, setActiveTab] = useState("cluster");

  const tabs = [
    { id: "cluster", label: "System Health", icon: Server },
    { id: "calibration", label: "Sensor Calibration", icon: Cpu },
    { id: "regulatory", label: "BIS Rules", icon: ShieldCheck },
    { id: "telemetry", label: "Network & MQTT", icon: Network },
    { id: "appearance", label: "Preferences", icon: Palette }
  ];

  return (
    <PageWrapper className="space-y-6 sm:space-y-8 max-w-6xl mx-auto pb-20">
      {/* Concise Header */}
      <header className="bg-slate-900/50 backdrop-blur-2xl border border-slate-800/70 rounded-none p-6 sm:p-8 shadow-xl relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-none bg-cyan-950/70 border border-cyan-800/70 text-cyan-400 text-xs font-bold uppercase tracking-wider">
            <SettingsIcon size={13} />
            Configuration
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight">
            System Settings
          </h1>
          <p className="text-xs sm:text-sm text-slate-300">
            Check service connectivity, sensor calibration offsets, BIS threshold rules, and display preferences.
          </p>
        </div>

        <div className="px-4 py-2.5 rounded-none bg-slate-950/70 border border-slate-800 shrink-0 self-start sm:self-auto">
          <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block font-mono">
            Active Standard
          </span>
          <span className="text-sm font-black text-cyan-300 font-mono">
            BIS IS 10500:2012
          </span>
        </div>
      </header>

      {/* Clean 5-Tab Navigation Bar */}
      <section className="bg-slate-900/50 backdrop-blur-2xl border border-slate-800/70 rounded-none p-2.5 shadow-lg">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center justify-center gap-2 px-3 py-3 rounded-none text-xs font-bold transition-all cursor-pointer border ${
                  isActive
                    ? "bg-gradient-to-r from-cyan-600/90 to-teal-600/90 text-white shadow-[0_0_16px_rgba(6,182,212,0.25)] border-cyan-400"
                    : "bg-slate-950/60 text-slate-400 hover:text-white hover:bg-slate-800/60 border-slate-800/80"
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-white" : "text-slate-400"}`} />
                <span className="whitespace-nowrap">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Tab Content */}
      <main className="w-full animate-in fade-in duration-300">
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
