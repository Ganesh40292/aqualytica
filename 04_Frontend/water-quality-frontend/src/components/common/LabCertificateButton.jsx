import { FileCheck, Printer } from "lucide-react";
import { exportWaterQualityMonitoringReport } from "../../utils/exportUtils";

/**
 * LabCertificateButton
 * Generates an official, laboratory-grade testing certificate PDF report
 * conforming to BIS IS 10500:2012 formatting with operator sign-offs.
 */
export default function LabCertificateButton({ telemetry, className = "" }) {
  const handlePrintCertificate = () => {
    exportWaterQualityMonitoringReport(telemetry);
  };

  return (
    <button
      type="button"
      onClick={handlePrintCertificate}
      className={`inline-flex items-center gap-2 px-4 py-2 rounded-none bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-500 hover:to-teal-500 text-white font-mono text-xs font-bold uppercase tracking-wider transition-all shadow-[0_0_15px_rgba(6,182,212,0.25)] border border-cyan-400/50 cursor-pointer ${className}`}
      title="Generate Official Laboratory Quality Testing Certificate (PDF)"
    >
      <FileCheck size={15} className="text-white" />
      <span>Lab Quality Certificate (PDF)</span>
    </button>
  );
}
