/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useMemo } from "react";

/**
 * SIMULATION PRESETS
 * Verified realistic scenarios conforming to Indian Standard BIS IS 10500:2012 parameters.
 * Note: EC is estimated via standard formula: EC = TDS * 2.0 uS/cm.
 */
export const SIMULATION_PRESETS = [
  {
    id: "pristine_ro",
    name: "Pristine RO Drinking Water",
    badge: "Within BIS Limit",
    isSafe: true,
    ph: 7.20,
    turbidity: 0.25,
    totalDissolvedSolids: 85.0,
    temperature: 22.0,
    conductivity: 170.0,
    prediction: "Within BIS Limit",
    confidence: 96.4,
    description: "Reverse Osmosis purified drinking water. Low dissolved solids, crystal clarity, and neutral pH well within BIS acceptable thresholds.",
    statusSummary: "Optimal Potability Profile"
  },
  {
    id: "mineral_spring",
    name: "Natural Mineral Water",
    badge: "Within BIS Limit",
    isSafe: true,
    ph: 7.45,
    turbidity: 0.60,
    totalDissolvedSolids: 240.0,
    temperature: 23.5,
    conductivity: 480.0,
    prediction: "Within BIS Limit",
    confidence: 94.2,
    description: "Natural mineral water with balanced essential electrolytes. Turbidity < 1.0 NTU and TDS < 500 mg/L conforming to BIS IS 10500 standards.",
    statusSummary: "Balanced Mineral Potability"
  },
  {
    id: "industrial_effluent",
    name: "Industrial Effluent Runoff",
    badge: "Above BIS Limit",
    isSafe: false,
    ph: 4.80,
    turbidity: 8.50,
    totalDissolvedSolids: 1420.0,
    temperature: 31.0,
    conductivity: 2840.0,
    prediction: "Above BIS Limit",
    confidence: 99.1,
    description: "Severe chemical and particulate contamination. Low acidic pH (< 6.5), high cloudiness (> 5.0 NTU), and heavy mineral salts exceeding BIS limits.",
    statusSummary: "Critical Contamination Breach"
  },
  {
    id: "borewell_water",
    name: "Borewell / Saline Groundwater",
    badge: "Above BIS Limit",
    isSafe: false,
    ph: 8.65,
    turbidity: 3.20,
    totalDissolvedSolids: 1150.0,
    temperature: 26.5,
    conductivity: 2300.0,
    prediction: "Above BIS Limit",
    confidence: 91.8,
    description: "Deep subterranean aquifer with alkaline mineral scaling. Total Dissolved Solids exceeds the 500 mg/L BIS acceptable threshold.",
    statusSummary: "Elevated Dissolved Solids"
  }
];

const SimulationContext = createContext(null);

export const SimulationProvider = ({ children }) => {
  const [isSimulating, setIsSimulating] = useState(false);
  const [activePresetId, setActivePresetId] = useState(null);

  const activePreset = useMemo(() => {
    if (!activePresetId) return null;
    return SIMULATION_PRESETS.find((p) => p.id === activePresetId) || null;
  }, [activePresetId]);

  // Construct standardized simulated record matching backend schema
  const simulatedRecord = useMemo(() => {
    if (!isSimulating || !activePreset) return null;
    return {
      id: "SIM-" + activePreset.id.toUpperCase(),
      ph: activePreset.ph,
      turbidity: activePreset.turbidity,
      totalDissolvedSolids: activePreset.totalDissolvedSolids,
      temperature: activePreset.temperature,
      conductivity: activePreset.conductivity,
      prediction: activePreset.prediction,
      confidence: activePreset.confidence,
      isAnomaly: !activePreset.isSafe,
      anomalyReason: !activePreset.isSafe ? activePreset.description : null,
      temperatureValid: true,
      createdAt: new Date().toISOString(),
      isSimulation: true,
      presetName: activePreset.name,
      presetDescription: activePreset.description,
      statusSummary: activePreset.statusSummary
    };
  }, [isSimulating, activePreset]);

  // Activate a simulation preset (Strictly in frontend memory - NO MQTT, NO DB WRITE)
  const activatePreset = (presetId) => {
    const target = SIMULATION_PRESETS.find((p) => p.id === presetId);
    if (!target) return;
    setActivePresetId(presetId);
    setIsSimulating(true);
  };

  // Restore live hardware mode instantly without page refresh
  const returnToLiveHardware = () => {
    setIsSimulating(false);
    setActivePresetId(null);
  };

  const value = {
    isSimulating,
    activePresetId,
    activePreset,
    simulatedRecord,
    presets: SIMULATION_PRESETS,
    activatePreset,
    returnToLiveHardware
  };

  return (
    <SimulationContext.Provider value={value}>
      {children}
    </SimulationContext.Provider>
  );
};

export const useSimulation = () => {
  const context = useContext(SimulationContext);
  if (!context) {
    throw new Error("useSimulation must be used within a SimulationProvider");
  }
  return context;
};

export default SimulationContext;
