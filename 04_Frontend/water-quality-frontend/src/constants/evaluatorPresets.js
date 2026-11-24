import { CheckCircle2, Droplets, Waves, Flame } from "lucide-react";

export const EVALUATOR_PRESETS = [
  {
    id: "tap_nominal",
    label: "Municipal Tap Water",
    category: "Safe / Compliant",
    icon: CheckCircle2,
    badgeColor: "bg-emerald-950/70 border-emerald-800 text-emerald-300",
    data: {
      ph: 7.20,
      turbidity: 0.85,
      totalDissolvedSolids: 180,
      temperature: 24.5,
      conductivity: 360
    },
    note: "Nominal municipal water fully compliant with BIS IS 10500:2012 permissible limits."
  },
  {
    id: "acidic_industrial",
    label: "Acidic Effluent Spill",
    category: "Critical Hazard",
    icon: Flame,
    badgeColor: "bg-rose-950/70 border-rose-800 text-rose-300",
    data: {
      ph: 4.80,
      turbidity: 6.20,
      totalDissolvedSolids: 410,
      temperature: 26.0,
      conductivity: 820
    },
    note: "Severe chemical corrosion & leaching hazard. High turbidity and low pH violate BIS."
  },
  {
    id: "borewell_saline",
    label: "Deep Saline Borewell",
    category: "Above Desirable",
    icon: Droplets,
    badgeColor: "bg-amber-950/70 border-amber-800 text-amber-300",
    data: {
      ph: 7.90,
      turbidity: 1.10,
      totalDissolvedSolids: 1150,
      temperature: 25.0,
      conductivity: 2300
    },
    note: "High dissolved mineral salt concentration exceeding 1000 mg/L permissible bound."
  },
  {
    id: "rainwater_pure",
    label: "Rainwater Catchment",
    category: "Soft / Demineralized",
    icon: Waves,
    badgeColor: "bg-cyan-950/70 border-cyan-800 text-cyan-300",
    data: {
      ph: 6.40,
      turbidity: 0.30,
      totalDissolvedSolids: 45,
      temperature: 22.0,
      conductivity: 90
    },
    note: "Soft demineralized atmospheric water with slightly acidic runoff."
  }
];
