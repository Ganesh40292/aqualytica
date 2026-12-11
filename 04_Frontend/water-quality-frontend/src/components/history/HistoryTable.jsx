import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, RefreshCw, ChevronLeft, ChevronRight, ArrowUpDown, Printer, ChevronDown, ChevronUp, Clock, Shield, Lightbulb, SlidersHorizontal, AlertTriangle, GitCompare } from "lucide-react";
import StatusBadge from "../common/StatusBadge";
import SampleComparisonModal from "./SampleComparisonModal";

import ExportButton from "../common/ExportButton";
import {
  exportToCSV,
  exportExactPageToPDF,
  exportWaterQualityMonitoringReport,
  exportComplianceAuditReport
} from "../../utils/exportUtils";

// Helper to generate explanatory reasons matching the ones in PredictionResult.jsx
function getRowExplanation(item) {
  const reasons = [];
  const isPotable = item.prediction?.toLowerCase() === "potable" || item.prediction?.toLowerCase() === "within bis limit";

  const ph = Number(item.ph);
  if (ph < 6.5) {
    reasons.push(`Low pH level (${ph}) indicates acidic water conditions. Acidic water can leach heavy metals like lead and copper from pipes, posing serious health risks.`);
  } else if (ph > 8.5) {
    reasons.push(`Elevated pH level (${ph}) indicates alkaline water. Highly alkaline water can cause a bitter taste and reduce disinfection efficiency.`);
  }

  const turb = Number(item.turbidity);
  if (turb > 5.0) {
    reasons.push(`High turbidity (${turb} NTU) indicates suspended particles that may contain harmful microorganisms, pathogens, and sediment.`);
  }

  const tds = Number(item.totalDissolvedSolids);
  if (tds > 1000) {
    reasons.push(`Extremely high TDS (${tds} mg/L) indicates excessive dissolved minerals, salts, and organic matter.`);
  } else if (tds > 500) {
    reasons.push(`Elevated TDS (${tds} mg/L) exceeds the WHO aesthetic guideline of 500 mg/L.`);
  }

  const cond = Number(item.conductivity);
  if (cond > 1000) {
    reasons.push(`High conductivity (${cond} µS/cm) indicates significant dissolved ionic content, correlating with dissolved impurities and salts.`);
  }

  if (reasons.length === 0 && isPotable) {
    reasons.push("All measured parameters fall within WHO-recommended safe ranges. The Random Forest model found no anomalous patterns across the 5 input features.");
  }

  const recommendation = isPotable
    ? "This water sample complies with BIS IS 10500:2012 guidelines across all measured parameters."
    : "One or more parameters exceed BIS IS 10500:2012 acceptable limits. Appropriate treatment is recommended.";

  return { reasons, recommendation };
}

const HistoryTable = ({ history = [], onRefresh, loading }) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [sortField, setSortField] = useState("predictedAt");
  const [sortDirection, setSortDirection] = useState("desc");
  const [expandedRow, setExpandedRow] = useState(null);
  const rowsPerPage = 10;

  // Advanced filter states
  const [verdictFilter, setVerdictFilter] = useState("all");
  const [minConfidence, setMinConfidence] = useState(0);
  const [datePreset, setDatePreset] = useState("all"); // all, 24h, 7d, 30d, custom
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [anomaliesOnly, setAnomaliesOnly] = useState(false);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [compareIds, setCompareIds] = useState([]);
  const [showCompareModal, setShowCompareModal] = useState(false);

  const toggleCompareId = (id) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const compareSamples = useMemo(() => {
    return compareIds.map((cid) => history.find((h) => h.id === cid)).filter(Boolean);
  }, [compareIds, history]);

  // Quick Date Preset handler
  const handleDatePreset = (preset) => {
    setDatePreset(preset);
    if (preset === "all") {
      setStartDate("");
      setEndDate("");
    } else {
      const now = new Date();
      let start = new Date();
      if (preset === "24h") start.setTime(now.getTime() - 24 * 60 * 60 * 1000);
      else if (preset === "7d") start.setDate(now.getDate() - 7);
      else if (preset === "30d") start.setDate(now.getDate() - 30);
      
      setStartDate(start.toISOString().split("T")[0]);
      setEndDate(now.toISOString().split("T")[0]);
    }
    setCurrentPage(1);
    setExpandedRow(null);
  };

  // Search & Advanced Filters
  const filteredHistory = useMemo(() => {
    return history.filter((item) => {
      // 1. Search text filter
      const matchSearch = (val) => String(val || "").toLowerCase().includes(searchTerm.toLowerCase());
      const passSearch = searchTerm === "" || 
        matchSearch(item.prediction) ||
        matchSearch(item.ph) ||
        matchSearch(item.temperature) ||
        matchSearch(item.totalDissolvedSolids) ||
        matchSearch(item.conductivity) ||
        matchSearch(item.anomalyReason) ||
        matchSearch(item.confidence);

      // 2. Verdict filter
      let passVerdict = true;
      if (verdictFilter === "potable" || verdictFilter === "within_bis") {
        const pred = (item.prediction || "").toLowerCase();
        passVerdict = pred.includes("potable") || pred.includes("within");
      } else if (verdictFilter === "not_potable" || verdictFilter === "above_bis" || verdictFilter === "contaminated") {
        const pred = (item.prediction || "").toLowerCase();
        passVerdict = pred.includes("not") || pred.includes("above") || pred.includes("contam");
      }

      // 3. Min Confidence filter
      const passConfidence = (item.confidence || 0) >= minConfidence;

      // 4. Anomaly Only filter
      const passAnomaly = !anomaliesOnly || item.isAnomaly === true;

      // 5. Date filter
      let passDate = true;
      if (item.predictedAt) {
        const itemDateStr = item.predictedAt.split("T")[0]; // YYYY-MM-DD
        if (startDate && itemDateStr < startDate) passDate = false;
        if (endDate && itemDateStr > endDate) passDate = false;
      }

      return passSearch && passVerdict && passConfidence && passAnomaly && passDate;
    });
  }, [history, searchTerm, verdictFilter, minConfidence, anomaliesOnly, startDate, endDate]);

  // Sort Filter
  const sortedHistory = useMemo(() => {
    const sorted = [...filteredHistory];
    if (!sortField) return sorted;

    sorted.sort((a, b) => {
      let aVal = a[sortField];
      let bVal = b[sortField];

      if (aVal === undefined || aVal === null) return 1;
      if (bVal === undefined || bVal === null) return -1;

      if (typeof aVal === "string") {
        return sortDirection === "asc"
          ? aVal.localeCompare(bVal)
          : bVal.localeCompare(aVal);
      } else {
        return sortDirection === "asc"
          ? aVal - bVal
          : bVal - aVal;
      }
    });
    return sorted;
  }, [filteredHistory, sortField, sortDirection]);

  // Pagination Math
  const paginatedHistory = useMemo(() => {
    const startIndex = (currentPage - 1) * rowsPerPage;
    return sortedHistory.slice(startIndex, startIndex + rowsPerPage);
  }, [sortedHistory, currentPage]);

  const totalPages = Math.ceil(sortedHistory.length / rowsPerPage);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
    setCurrentPage(1);
    setExpandedRow(null);
  };

  const toggleExpandRow = (id) => {
    setExpandedRow(expandedRow === id ? null : id);
  };

  // CSV Export - Updated to export filtered history
  const handleExportCSV = () => {
    if (filteredHistory.length === 0) return;
    const headers = [
      "ID", "pH", "Temp (°C)", "Turbidity (NTU)", "TDS (mg/L)", 
      "Est. Conductivity (µS/cm)", "Verdict", "Confidence (%)", "Is Anomaly", "Anomaly Reason", "Timestamp"
    ];
    const rows = filteredHistory.map((item) => [
      item.id,
      item.ph?.toFixed(2),
      item.temperature?.toFixed(1),
      item.turbidity?.toFixed(2),
      item.totalDissolvedSolids?.toFixed(0),
      item.conductivity?.toFixed(0),
      item.prediction,
      item.confidence,
      item.isAnomaly ? "YES" : "NO",
      item.anomalyReason || "None",
      item.predictedAt ? new Date(item.predictedAt).toLocaleString() : "N/A"
    ]);
    exportToCSV(headers, rows, `Aqualytica_Record_Ledger_${new Date().toISOString().split("T")[0]}.csv`);
  };

  // PDF Export (Exports the exact page in full color)
  const handleExportPDF = () => {
    exportExactPageToPDF();
  };

  // Print official BIS IS 10500:2012 laboratory certificate
  const handlePrintReport = (item) => {
    exportWaterQualityMonitoringReport(item);
  };

  // Print multi-sample compliance audit digest across active filtered rows
  const handlePrintAuditSummary = () => {
    if (sortedHistory.length === 0) return;
    const scopeParts = [];
    if (datePreset !== "all") scopeParts.push(`Window: ${datePreset.toUpperCase()}`);
    if (verdictFilter !== "all") scopeParts.push(`Verdict: ${verdictFilter}`);
    if (anomaliesOnly) scopeParts.push("Anomalies Only");
    if (minConfidence > 0) scopeParts.push(`Conf ≥ ${minConfidence}%`);
    if (searchTerm.trim()) scopeParts.push(`Search: "${searchTerm.trim()}"`);

    exportComplianceAuditReport(sortedHistory, {
      title: "Record Ledger Compliance Audit Summary",
      scopeLabel:
        scopeParts.length > 0
          ? `${sortedHistory.length} filtered samples (${scopeParts.join(" • ")})`
          : `All Ledger Records (${sortedHistory.length} samples)`
    });
  };

  return (
    <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800/80 rounded-none p-6 shadow-2xl relative overflow-hidden">
      {/* Top Controls Toolbar */}
      <div className="flex flex-col gap-4 mb-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Search Field */}
          <div className="relative max-w-md w-full">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search by verdict, pH, temperature, anomaly reason..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
                setExpandedRow(null);
              }}
              className="w-full h-10 bg-slate-950/60 border border-slate-800 rounded-none pl-10 pr-4 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 transition-colors"
            />
          </div>

          {/* Quick Filter Presets & Toolbar Buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center h-10 bg-slate-950/60 border border-slate-800/80 rounded-none p-1 text-xs">
              {[
                { label: "All", id: "all" },
                { label: "24h", id: "24h" },
                { label: "7d", id: "7d" },
                { label: "30d", id: "30d" }
              ].map((p) => (
                <button
                  key={p.id}
                  onClick={() => handleDatePreset(p.id)}
                  className={`h-full px-3 rounded-none font-semibold transition-all cursor-pointer flex items-center ${
                    datePreset === p.id
                      ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/40"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <button
              onClick={() => {
                setAnomaliesOnly(!anomaliesOnly);
                setCurrentPage(1);
                setExpandedRow(null);
              }}
              className={`h-10 px-3 rounded-none border text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                anomaliesOnly
                  ? "bg-amber-500/20 border-amber-500/50 text-amber-300"
                  : "border-slate-800/80 hover:border-slate-700/50 hover:bg-slate-800/50 text-slate-400 hover:text-slate-200"
              }`}
              title="Filter to show only anomalous sensor readings"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Anomalies Only</span>
            </button>

            <button
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className={`h-10 px-3 rounded-none border text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                showAdvancedFilters || verdictFilter !== "all" || minConfidence > 0 || (startDate && datePreset === "custom")
                  ? "bg-cyan-500/10 border-cyan-500 text-cyan-400"
                  : "border-slate-800/80 hover:border-slate-700/50 hover:bg-slate-800/50 text-slate-400 hover:text-slate-200"
              }`}
              title="Advanced Filters"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span className="hidden sm:inline">Filters</span>
            </button>

            <button
              onClick={onRefresh}
              disabled={loading}
              className="h-10 w-10 flex items-center justify-center rounded-none border border-slate-800/80 hover:border-slate-700/50 hover:bg-slate-800/50 text-slate-400 hover:text-slate-200 transition-all cursor-pointer disabled:opacity-50"
              title="Refresh database records"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-cyan-400" : ""}`} />
            </button>
            
            <button
              type="button"
              onClick={handlePrintAuditSummary}
              disabled={sortedHistory.length === 0}
              className="h-10 px-3 rounded-none border border-cyan-500/40 bg-cyan-950/30 hover:bg-cyan-500/20 text-cyan-300 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
              title="Print multi-sample BIS compliance audit summary for filtered records"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Audit</span>
            </button>

            <ExportButton
              onExportCSV={handleExportCSV}
              onExportPDF={handleExportPDF}
              label="Export Ledger"
            />
          </div>
        </div>

        {/* Comparison Selection Bar */}
        {compareIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-cyan-950/30 border border-cyan-500/40 text-xs">
            <div className="flex items-center gap-2 text-cyan-200 font-semibold">
              <GitCompare size={14} className="text-cyan-400" />
              <span>
                {compareIds.length === 1
                  ? `1 sample selected (#${compareIds[0]}). Select 1 more row to compare side-by-side.`
                  : `2 samples selected (#${compareIds[0]} & #${compareIds[1]}) ready for comparison.`}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={compareSamples.length !== 2}
                onClick={() => setShowCompareModal(true)}
                className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 text-white font-bold uppercase text-[11px] tracking-wider cursor-pointer disabled:cursor-not-allowed"
              >
                Compare Selected
              </button>
              <button
                type="button"
                onClick={() => {
                  setCompareIds([]);
                  setShowCompareModal(false);
                }}
                className="px-2.5 py-1.5 bg-slate-900 border border-slate-700 text-slate-300 hover:text-white text-[11px] font-bold cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Slide-down Advanced Filters Panel */}
      <AnimatePresence>
        {showAdvancedFilters && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 p-5 rounded-none bg-slate-950/60 border border-slate-800 mb-6">
              {/* Verdict Filter */}
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Verdict Classification</label>
                <select
                  value={verdictFilter}
                  onChange={(e) => {
                    setVerdictFilter(e.target.value);
                    setCurrentPage(1);
                    setExpandedRow(null);
                  }}
                  className="w-full bg-slate-950/80 border border-slate-800 rounded-none px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500/40"
                >
                  <option value="all">All Verdicts</option>
                  <option value="potable">Within BIS Limit</option>
                  <option value="not_potable">Above BIS Limit</option>
                </select>
              </div>

              {/* Min Confidence */}
              <div className="space-y-2">
                <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-slate-500">
                  <span>Min ML Confidence</span>
                  <span className="text-cyan-400">{minConfidence}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={minConfidence}
                  onChange={(e) => {
                    setMinConfidence(Number(e.target.value));
                    setCurrentPage(1);
                    setExpandedRow(null);
                  }}
                  className="w-full h-1 bg-slate-950 rounded-none appearance-none cursor-pointer accent-cyan-500 mt-3"
                />
              </div>

              {/* Start Date */}
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    setDatePreset("custom");
                    setCurrentPage(1);
                    setExpandedRow(null);
                  }}
                  className="w-full bg-slate-950/80 border border-slate-800 rounded-none px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500/40"
                />
              </div>

              {/* End Date */}
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">End Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    setDatePreset("custom");
                    setCurrentPage(1);
                    setExpandedRow(null);
                  }}
                  className="w-full bg-slate-950/80 border border-slate-800 rounded-none px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500/40"
                />
              </div>

              {/* Clear Button */}
              <div className="sm:col-span-2 md:col-span-4 flex justify-end">
                <button
                  onClick={() => {
                    setVerdictFilter("all");
                    setMinConfidence(0);
                    setDatePreset("all");
                    setStartDate("");
                    setEndDate("");
                    setAnomaliesOnly(false);
                    setCurrentPage(1);
                    setExpandedRow(null);
                  }}
                  className="px-4 py-2 bg-slate-950/60 border border-slate-800 hover:border-slate-700 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-slate-200 rounded-none transition-all cursor-pointer"
                >
                  Clear Filters
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Table wrapper */}
      <div className="overflow-x-auto border border-slate-800/60 rounded-none bg-slate-950/20">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-900/30 text-slate-400 text-[11px] font-bold uppercase tracking-wider">
              <th className="px-3 py-3 text-center whitespace-nowrap" title="Select up to 2 samples to compare">Cmp</th>
              <th className="px-3 py-3 whitespace-nowrap">#</th>
              <th className="px-3 py-3 whitespace-nowrap cursor-pointer hover:text-slate-200" onClick={() => handleSort("ph")}>
                pH <ArrowUpDown className="w-3 h-3 inline ml-0.5" />
              </th>
              <th className="px-3 py-3 whitespace-nowrap cursor-pointer hover:text-slate-200" onClick={() => handleSort("temperature")}>
                Temp (&deg;C) <ArrowUpDown className="w-3 h-3 inline ml-0.5" />
              </th>
              <th className="px-3 py-3 whitespace-nowrap cursor-pointer hover:text-slate-200" onClick={() => handleSort("turbidity")}>
                Turbidity <ArrowUpDown className="w-3 h-3 inline ml-0.5" />
              </th>
              <th className="px-3 py-3 whitespace-nowrap cursor-pointer hover:text-slate-200" onClick={() => handleSort("totalDissolvedSolids")}>
                TDS <ArrowUpDown className="w-3 h-3 inline ml-0.5" />
              </th>
              <th className="px-3 py-3 whitespace-nowrap cursor-pointer hover:text-slate-200" onClick={() => handleSort("conductivity")} title="Estimated Electrical Conductivity: EC = TDS × 2.0 µS/cm">
                Est. Cond <span className="normal-case text-slate-400">(&mu;S/cm)*</span> <ArrowUpDown className="w-3 h-3 inline ml-0.5" />
              </th>
              <th className="px-3 py-3 whitespace-nowrap cursor-pointer hover:text-slate-200" onClick={() => handleSort("prediction")}>
                Verdict <ArrowUpDown className="w-3 h-3 inline ml-0.5" />
              </th>
              <th className="px-3 py-3 whitespace-nowrap cursor-pointer hover:text-slate-200" onClick={() => handleSort("confidence")}>
                Conf. <ArrowUpDown className="w-3 h-3 inline ml-0.5" />
              </th>
              <th className="px-3 py-3 whitespace-nowrap cursor-pointer hover:text-slate-200" onClick={() => handleSort("predictedAt")}>
                Generated <ArrowUpDown className="w-3 h-3 inline ml-0.5" />
              </th>
              <th className="px-3 py-3 text-center whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/40 text-sm font-medium text-slate-300">
            {paginatedHistory.length === 0 ? (
              <tr>
                <td colSpan={11} className="p-8 text-center text-slate-500 font-semibold">
                  No evaluation records match the filter query
                </td>
              </tr>
            ) : (
              paginatedHistory.map((item, index) => {
                const globalIndex = (currentPage - 1) * rowsPerPage + index + 1;
                const formattedTime = item.predictedAt
                  ? new Date(item.predictedAt).toLocaleString("en-US", {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit"
                    })
                  : "N/A";
                
                const isExpanded = expandedRow === item.id;
                const { reasons, recommendation } = getRowExplanation(item);

                return (
                  <React.Fragment key={item.id}>
                    <tr 
                      className={`hover:bg-slate-800/30 transition-colors cursor-pointer text-xs ${isExpanded ? "bg-slate-800/40" : ""}`}
                      onClick={() => toggleExpandRow(item.id)}
                    >
                      <td className="px-3 py-3 text-center" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={compareIds.includes(item.id)}
                          onChange={() => toggleCompareId(item.id)}
                          aria-label={`Select record ${item.id} for comparison`}
                          className="w-3.5 h-3.5 accent-cyan-500 cursor-pointer"
                        />
                      </td>
                      <td className="px-3 py-3 text-xs font-bold text-slate-400 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          {isExpanded ? <ChevronUp size={12} className="text-cyan-400" /> : <ChevronDown size={12} />}
                          {globalIndex}
                        </span>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">{item.ph != null ? Number(item.ph).toFixed(2) : "—"}</td>
                      <td className="px-3 py-3 whitespace-nowrap">{item.temperature != null ? Number(item.temperature).toFixed(1) : "—"}</td>
                      <td className="px-3 py-3 whitespace-nowrap">{item.turbidity != null ? Number(item.turbidity).toFixed(2) : "—"}</td>
                      <td className="px-3 py-3 whitespace-nowrap">{item.totalDissolvedSolids != null ? Number(item.totalDissolvedSolids).toLocaleString() : "—"}</td>
                      <td className="px-3 py-3 whitespace-nowrap">{item.conductivity != null ? Number(item.conductivity).toLocaleString() : "—"}</td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <StatusBadge prediction={item.prediction} />
                          {item.isAnomaly && (
                            <span 
                              className="px-1.5 py-0.5 rounded-none text-[9px] font-black uppercase tracking-wider bg-amber-950/60 text-amber-400 border border-amber-800/60 cursor-help"
                              title={item.anomalyReason || "Outlier sensor reading detected"}
                            >
                              Anomaly
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-cyan-400 font-bold whitespace-nowrap">{item.confidence != null ? `${item.confidence}%` : "—"}</td>
                      <td className="px-3 py-3 text-slate-400 text-xs whitespace-nowrap">{formattedTime}</td>
                      <td className="px-3 py-3 text-center" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => handlePrintReport(item)}
                          className="p-2 rounded-none bg-slate-900 border border-slate-800 text-slate-400 hover:text-cyan-400 hover:border-cyan-500/30 transition-colors cursor-pointer"
                          title="Print Lab Certificate PDF"
                        >
                          <Printer size={14} />
                        </button>
                      </td>
                    </tr>

                    {/* Expandable row content */}
                    <AnimatePresence>
                      {isExpanded && (
                        <tr>
                          <td colSpan={11} className="p-0 bg-slate-950/45 border-t border-b border-slate-900">
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.25 }}
                              className="overflow-hidden"
                            >
                              <div className="p-6 space-y-6">
                                {/* Header */}
                                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-900 pb-3">
                                  <h4 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                                    <Clock size={14} className="text-cyan-400" />
                                    Detailed Transaction Analysis Ledger
                                  </h4>
                                  <div className="flex gap-4 text-xs font-bold text-slate-500">
                                    <span>Prediction Date: <strong className="text-slate-300">{item.predictedAt ? new Date(item.predictedAt).toLocaleString() : "N/A"}</strong></span>
                                    <span>Classification Confidence: <strong className="text-cyan-400">{item.confidence ?? "—"}%</strong></span>
                                  </div>
                                </div>

                                {/* Hardware Anomaly Alert Card if flagged */}
                                {item.isAnomaly && (
                                  <div className="p-3 rounded-none bg-amber-950/40 border border-amber-800/60 text-amber-300 text-xs flex items-center gap-2.5">
                                    <AlertTriangle size={15} className="text-amber-400 shrink-0" />
                                    <span><strong className="font-bold">Hardware Alert:</strong> {item.anomalyReason || "Sensor reading exceeded physical limits"}</span>
                                  </div>
                                )}


                                {/* Sensor Values Grid */}
                                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                                  {[
                                    { label: "pH Level", val: item.ph != null ? Number(item.ph).toFixed(2) : "N/A", unit: "pH", min: 6.5, max: 8.5 },
                                    { label: "Temperature", val: item.temperature != null ? `${Number(item.temperature).toFixed(1)}°` : "N/A", unit: "C", min: 20, max: 30 },
                                    { label: "Turbidity", val: item.turbidity != null ? Number(item.turbidity).toFixed(2) : "N/A", unit: "NTU", min: 0, max: 1 },
                                    { label: "TDS", val: item.totalDissolvedSolids != null ? Number(item.totalDissolvedSolids).toLocaleString() : "N/A", unit: "mg/L", min: 0, max: 500 },
                                    { label: "Conductivity", val: item.conductivity != null ? Number(item.conductivity).toLocaleString() : "N/A", unit: "µS/cm", min: 200, max: 800 }
                                  ].map((s) => {
                                    // simple boundary check
                                    const numVal = parseFloat(String(s.val || "").replace(/[^0-9.]/g, ""));
                                    const isOutside = !isNaN(numVal) && (numVal < s.min || numVal > s.max);
                                    return (
                                      <div key={s.label} className="p-3.5 rounded-none bg-slate-950/40 border border-slate-800/60 flex flex-col justify-between min-h-[75px]">
                                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">{s.label}</span>
                                        <div className="flex items-baseline justify-between mt-1">
                                          <span className="text-xs font-bold text-slate-200">{s.val} <span className="text-[8px] text-slate-500">{s.unit}</span></span>
                                          <span className={`text-[8px] font-black uppercase px-1 rounded-none ${isOutside ? "text-red-400 bg-red-950/20" : "text-green-400 bg-green-950/20"}`}>
                                            {isOutside ? "Out" : "Safe"}
                                          </span>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>

                                {/* Explanation Panel */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                  <div className="p-5 rounded-none border border-slate-900 bg-slate-950/30 space-y-3">
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                                      <Lightbulb size={11} className="text-cyan-400" /> Scientific Context & Explanation
                                    </span>
                                    <ul className="space-y-2 text-xs text-slate-400 leading-relaxed font-semibold">
                                      {reasons.map((r, i) => (
                                        <li key={i} className="flex gap-2.5 items-start">
                                          <span className={`w-1.5 h-1.5 rounded-none shrink-0 mt-1.5 ${(item.prediction?.toLowerCase() === "potable" || item.prediction?.toLowerCase() === "within bis limit") ? "bg-green-500" : "bg-red-500"}`} />
                                          <span>{r}</span>
                                        </li>
                                      ))}
                                    </ul>
                                  </div>

                                  <div className={`p-5 rounded-none border flex flex-col justify-between ${(item.prediction?.toLowerCase() === "potable" || item.prediction?.toLowerCase() === "within bis limit") ? "bg-green-950/10 border-green-900/30" : "bg-red-950/10 border-red-900/30"}`}>
                                    <div className="space-y-1.5">
                                      <span className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${(item.prediction?.toLowerCase() === "potable" || item.prediction?.toLowerCase() === "within bis limit") ? "text-green-400" : "text-red-400"}`}>
                                        <Shield size={11} /> Corrective Recommendation
                                      </span>
                                      <p className="text-xs text-slate-300 leading-relaxed font-semibold">
                                        {recommendation}
                                      </p>
                                    </div>
                                    <div className="flex justify-end mt-4 pt-3 border-t border-slate-900">
                                      <button
                                        onClick={() => handlePrintReport(item)}
                                        className="flex items-center gap-2 px-4 py-2 rounded-none bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-bold text-slate-300 hover:text-cyan-400 transition-colors cursor-pointer"
                                      >
                                        <Printer size={12} />
                                        Print PDF Report
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </motion.div>
                          </td>
                        </tr>
                      )}
                    </AnimatePresence>
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 mt-3 px-1 text-[11px] text-slate-500">
        <span>* Electrical Conductivity is an estimated parameter derived via formula: <span className="text-cyan-400 font-mono">EC = TDS × 2.0 µS/cm</span></span>
        <span>Showing {paginatedHistory.length} of {sortedHistory.length} filtered records ({history.length} total in database)</span>
      </div>

      {/* Pagination Controls Footer */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-6 pt-6 border-t border-slate-800/50">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">
            Page {currentPage} of {totalPages}
          </span>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setCurrentPage((p) => Math.max(p - 1, 1));
                setExpandedRow(null);
              }}
              disabled={currentPage === 1}
              className="p-2 rounded-none border border-slate-800 hover:border-slate-700 hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none text-slate-400 transition-colors cursor-pointer"
            >
              <ChevronLeft size={16} />
            </button>
            
            <button
              onClick={() => {
                setCurrentPage((p) => Math.min(p + 1, totalPages));
                setExpandedRow(null);
              }}
              disabled={currentPage === totalPages}
              className="p-2 rounded-none border border-slate-800 hover:border-slate-700 hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none text-slate-400 transition-colors cursor-pointer"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}

      {showCompareModal && compareSamples.length === 2 && (
        <SampleComparisonModal
          sampleA={compareSamples[0]}
          sampleB={compareSamples[1]}
          onClose={() => setShowCompareModal(false)}
        />
      )}
    </div>
  );
};

export default HistoryTable;

