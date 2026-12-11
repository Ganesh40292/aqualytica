import { useState, useRef } from "react";
import {
  Upload,
  FileSpreadsheet,
  Download,
  Play,
  CheckCircle2,
  AlertTriangle,
  Database,
  Printer,
  Trash2,
  FileText
} from "lucide-react";
import { screenSingleSample, saveBatchTelemetry } from "../../services/predictionService";
import { evaluateWaterSuitability } from "../../utils/waterSuitabilityUtils";
import {
  exportToCSV,
  exportComplianceAuditReport,
  exportWaterQualityMonitoringReport
} from "../../utils/exportUtils";
import { useToast } from "../../context/ToastContext";
import StatusBadge from "../common/StatusBadge";

const SAMPLE_CSV_CONTENT = [
  "sample_id,ph,temperature,turbidity,tds,conductivity",
  "Tap_Water_Main,7.25,22.5,0.45,185,370",
  "RO_Outlet_Lab,7.05,21.0,0.20,92,184",
  "Borewell_North,7.90,26.8,2.40,780,1560",
  "Monsoon_Runoff,6.85,27.5,8.60,410,820",
  "Acidic_Effluent,4.60,31.2,9.80,1350,2700",
  "Campus_Sump_02,7.40,24.0,0.85,310,620"
].join("\n");

/**
 * Parses CSV text cleanly into normalized sample objects.
 */
function parseCsvSamples(csvText) {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    throw new Error("CSV file must include a header row and at least one data row.");
  }

  const rawHeaders = lines[0].split(",").map((h) => h.trim().toLowerCase().replace(/["']/g, ""));

  const findCol = (aliases) => rawHeaders.findIndex((h) => aliases.some((a) => h === a || h.includes(a)));

  const idxSample = findCol(["sample_id", "sample", "source", "location", "name", "id"]);
  const idxPh = findCol(["ph"]);
  const idxTemp = findCol(["temperature", "temp"]);
  const idxTurb = findCol(["turbidity", "turb"]);
  const idxTds = findCol(["totaldissolvedsolids", "total_dissolved_solids", "tds"]);
  const idxEc = findCol(["conductivity", "ec"]);

  if (idxPh === -1 || idxTemp === -1 || idxTurb === -1 || idxTds === -1) {
    throw new Error("Missing required columns. CSV must contain: ph, temperature, turbidity, tds (conductivity optional).");
  }

  const rows = [];
  const errors = [];

  for (let i = 1; i < lines.length; i++) {
    const cells = lines[i].split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
    const ph = Number(cells[idxPh]);
    const temperature = Number(cells[idxTemp]);
    const turbidity = Number(cells[idxTurb]);
    const totalDissolvedSolids = Number(cells[idxTds]);
    const conductivity = idxEc !== -1 && cells[idxEc] !== "" ? Number(cells[idxEc]) : Number((totalDissolvedSolids * 2.0).toFixed(1));

    if ([ph, temperature, turbidity, totalDissolvedSolids, conductivity].some((n) => Number.isNaN(n))) {
      errors.push(`Row ${i + 1}: Non-numeric sensor value`);
      continue;
    }
    if (ph < 0 || ph > 14 || turbidity < 0 || totalDissolvedSolids < 0 || conductivity < 0) {
      errors.push(`Row ${i + 1}: Sensor value out of physical range`);
      continue;
    }

    rows.push({
      rowNumber: i,
      sampleName: idxSample !== -1 && cells[idxSample] ? cells[idxSample] : `Sample #${i}`,
      ph,
      temperature,
      turbidity,
      totalDissolvedSolids,
      conductivity
    });
  }

  return { rows, errors };
}

export default function BatchCsvScreeningPanel() {
  const toast = useToast();
  const fileInputRef = useRef(null);

  const [fileName, setFileName] = useState("");
  const [parsedRows, setParsedRows] = useState([]);
  const [parseErrors, setParseErrors] = useState([]);
  const [screenedResults, setScreenedResults] = useState([]);
  const [screening, setScreening] = useState(false);
  const [savingLedger, setSavingLedger] = useState(false);
  const [savedToLedger, setSavedToLedger] = useState(false);

  const handleDownloadTemplate = () => {
    const blob = new Blob([SAMPLE_CSV_CONTENT], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "Aqualytica_Sample_Batch.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.showInfo("Downloaded sample batch CSV template");
  };

  const handleLoadBuiltInSample = () => {
    try {
      const { rows, errors } = parseCsvSamples(SAMPLE_CSV_CONTENT);
      setFileName("Aqualytica_Sample_Batch.csv");
      setParsedRows(rows);
      setParseErrors(errors);
      setScreenedResults([]);
      setSavedToLedger(false);
      toast.showSuccess(`Loaded ${rows.length} built-in sample rows ready to screen`);
    } catch (err) {
      toast.showError(err.message || "Failed to load built-in CSV sample");
    }
  };

  const processFile = (file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) {
      toast.showError("Please upload a valid .csv file");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const cleanText = String(e.target?.result || "").replace(/^\uFEFF/, "");
        const { rows, errors } = parseCsvSamples(cleanText);
        if (rows.length === 0) {
          toast.showError("No valid water sample rows found in CSV");
          setParseErrors(errors);
          return;
        }
        setFileName(file.name);
        setParsedRows(rows);
        setParseErrors(errors);
        setScreenedResults([]);
        setSavedToLedger(false);
        toast.showSuccess(`Loaded ${rows.length} samples from ${file.name}`);
      } catch (err) {
        toast.showError(err.message || "Failed to parse CSV file");
      }
    };
    reader.readAsText(file);
  };

  const handleRunScreening = async () => {
    if (parsedRows.length === 0 || screening) return;
    setScreening(true);
    setSavedToLedger(false);

    try {
      const evaluated = [];
      const chunkSize = 5;
      for (let i = 0; i < parsedRows.length; i += chunkSize) {
        const chunk = parsedRows.slice(i, i + chunkSize);
        const chunkResults = await Promise.all(
          chunk.map(async (row) => {
            const mlRes = await screenSingleSample(row);
            const suitability = evaluateWaterSuitability(row);
            return {
              ...row,
              prediction: mlRes.prediction,
              confidence: mlRes.confidence,
              bestSuitability: suitability.bestSuitability
            };
          })
        );
        evaluated.push(...chunkResults);
      }
      setScreenedResults(evaluated);
      toast.showSuccess(`Screened ${evaluated.length} water samples successfully`);
    } catch (err) {
      toast.showError(
        err.response?.data?.error ||
          "Batch screening failed. Verify Python ML service (Port 5000) is running."
      );
    } finally {
      setScreening(false);
    }
  };

  const handleSaveBatchToLedger = async () => {
    if (screenedResults.length === 0 || savingLedger || savedToLedger) return;
    setSavingLedger(true);
    try {
      const payload = screenedResults.map((r) => ({
        ph: r.ph,
        temperature: r.temperature,
        turbidity: r.turbidity,
        totalDissolvedSolids: r.totalDissolvedSolids,
        conductivity: r.conductivity
      }));
      await saveBatchTelemetry(payload);
      setSavedToLedger(true);
      toast.showSuccess(`Saved ${payload.length} screened samples to Record Ledger`);
    } catch (err) {
      toast.showError(err.response?.data?.message || "Failed to persist batch to Record Ledger");
    } finally {
      setSavingLedger(false);
    }
  };

  const handleExportResultsCSV = () => {
    if (screenedResults.length === 0) return;
    const headers = [
      "Sample", "pH", "Temp (°C)", "Turbidity (NTU)", "TDS (mg/L)",
      "Conductivity (µS/cm)", "BIS Verdict", "Confidence (%)", "Recommended Usage"
    ];
    const rows = screenedResults.map((r) => [
      r.sampleName,
      r.ph.toFixed(2),
      r.temperature.toFixed(1),
      r.turbidity.toFixed(2),
      r.totalDissolvedSolids,
      r.conductivity,
      r.prediction,
      r.confidence,
      r.bestSuitability
    ]);
    exportToCSV(headers, rows, `Aqualytica_Batch_Screening_${new Date().toISOString().split("T")[0]}.csv`);
  };

  const handleExportResultsPDF = () => {
    if (screenedResults.length === 0) return;
    exportComplianceAuditReport(screenedResults, {
      title: "Batch CSV Screening Compliance Audit",
      scopeLabel: fileName ? `Source CSV: ${fileName} (${screenedResults.length} samples)` : `CSV Batch (${screenedResults.length} samples)`
    });
  };

  const handleReset = () => {
    setFileName("");
    setParsedRows([]);
    setParseErrors([]);
    setScreenedResults([]);
    setSavedToLedger(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const safeCount = screenedResults.filter((r) => {
    const p = String(r.prediction || "").toLowerCase();
    return p === "potable" || p === "within bis limit";
  }).length;
  const unsafeCount = screenedResults.length - safeCount;
  const compliancePct = screenedResults.length > 0 ? Math.round((safeCount / screenedResults.length) * 100) : 0;

  return (
    <div className="bg-slate-900/50 backdrop-blur-2xl border border-slate-800 rounded-none p-6 sm:p-8 shadow-xl space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-cyan-400" />
            <h3 className="text-lg sm:text-xl font-bold text-white">
              Bulk Water Sample CSV Screening
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Upload a CSV spreadsheet of field samples to evaluate BIS IS 10500:2012 potability and secondary usage suitability at once.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadTemplate}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-none bg-slate-950 hover:bg-slate-800 border border-slate-700 text-cyan-300 text-xs font-bold uppercase tracking-wider cursor-pointer shrink-0 self-start sm:self-auto"
        >
          <Download size={14} />
          <span>Download Sample CSV</span>
        </button>
      </div>

      {/* Upload Dropzone */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const dropped = e.dataTransfer.files?.[0];
          processFile(dropped);
        }}
        className="border-2 border-dashed border-slate-700 hover:border-cyan-500/60 bg-slate-950/50 p-6 sm:p-8 text-center transition-colors space-y-3"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          onChange={(e) => processFile(e.target.files?.[0])}
          className="hidden"
          id="batch-csv-upload"
        />
        <Upload className="w-8 h-8 text-cyan-400 mx-auto" />
        <div className="space-y-1">
          <p className="text-sm font-bold text-white">
            {fileName ? `Selected File: ${fileName} (${parsedRows.length} rows ready)` : "Drop your water quality CSV file here"}
          </p>
          <p className="text-xs text-slate-400">
            Required columns: <span className="font-mono text-cyan-300">ph, temperature, turbidity, tds</span> (optional: <span className="font-mono text-slate-300">sample_id, conductivity</span>)
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <label
            htmlFor="batch-csv-upload"
            className="px-4 py-2 rounded-none bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
          >
            Choose CSV File
          </label>
          <button
            type="button"
            onClick={handleLoadBuiltInSample}
            className="px-4 py-2 rounded-none bg-slate-900 hover:bg-slate-800 border border-cyan-500/40 text-cyan-300 text-xs font-bold uppercase tracking-wider cursor-pointer"
          >
            Load Demo Samples
          </button>
          {parsedRows.length > 0 && (
            <>
              <button
                type="button"
                onClick={handleRunScreening}
                disabled={screening}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-none bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
              >
                <Play size={13} />
                <span>{screening ? "Screening..." : `Screen ${parsedRows.length} Samples`}</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-none border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-bold cursor-pointer"
              >
                <Trash2 size={13} />
                <span>Clear</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Parse warnings */}
      {parseErrors.length > 0 && (
        <div className="p-4 bg-amber-950/30 border border-amber-800/60 text-amber-300 text-xs space-y-1">
          <div className="font-bold flex items-center gap-1.5">
            <AlertTriangle size={14} /> Skipped {parseErrors.length} malformed row(s):
          </div>
          {parseErrors.slice(0, 3).map((err, i) => (
            <div key={i} className="font-mono text-[11px]">{err}</div>
          ))}
        </div>
      )}

      {/* Screened Results Section */}
      {screenedResults.length > 0 && (
        <div className="space-y-5 pt-2">
          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 bg-slate-950/60 border border-slate-800">
              <span className="text-[11px] font-bold uppercase text-slate-400 block">Total Screened</span>
              <span className="text-2xl font-black text-cyan-400 font-mono">{screenedResults.length}</span>
            </div>
            <div className="p-4 bg-slate-950/60 border border-slate-800">
              <span className="text-[11px] font-bold uppercase text-slate-400 block">Within BIS Limit</span>
              <span className="text-2xl font-black text-emerald-400 font-mono">{safeCount}</span>
            </div>
            <div className="p-4 bg-slate-950/60 border border-slate-800">
              <span className="text-[11px] font-bold uppercase text-slate-400 block">Above BIS Limit</span>
              <span className="text-2xl font-black text-rose-400 font-mono">{unsafeCount}</span>
            </div>
            <div className="p-4 bg-slate-950/60 border border-slate-800">
              <span className="text-[11px] font-bold uppercase text-slate-400 block">BIS Compliance</span>
              <span className="text-2xl font-black text-white font-mono">{compliancePct}%</span>
            </div>
          </div>

          {/* Export & Save Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleExportResultsCSV}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
              >
                <Download size={13} />
                <span>Export CSV</span>
              </button>
              <button
                type="button"
                onClick={handleExportResultsPDF}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
              >
                <FileText size={13} />
                <span>Export PDF Summary</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleSaveBatchToLedger}
              disabled={savingLedger || savedToLedger}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-bold uppercase tracking-wider border cursor-pointer disabled:opacity-60 ${
                savedToLedger
                  ? "bg-emerald-950/60 border-emerald-600 text-emerald-300"
                  : "bg-cyan-600 hover:bg-cyan-500 border-cyan-400 text-white"
              }`}
            >
              {savedToLedger ? <CheckCircle2 size={14} /> : <Database size={14} />}
              <span>
                {savedToLedger
                  ? "Saved to Record Ledger"
                  : savingLedger
                  ? "Saving..."
                  : "Save Batch to Record Ledger"}
              </span>
            </button>
          </div>

          {/* Results Table */}
          <div className="overflow-x-auto border border-slate-800 bg-slate-950/40">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/60 text-slate-400 text-[11px] font-bold uppercase tracking-wider">
                  <th className="px-3 py-3">Sample</th>
                  <th className="px-3 py-3">pH</th>
                  <th className="px-3 py-3">Temp</th>
                  <th className="px-3 py-3">Turbidity</th>
                  <th className="px-3 py-3">TDS</th>
                  <th className="px-3 py-3">EC</th>
                  <th className="px-3 py-3">BIS Verdict</th>
                  <th className="px-3 py-3">Conf.</th>
                  <th className="px-3 py-3">Recommended Usage</th>
                  <th className="px-3 py-3 text-center">Cert</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-200">
                {screenedResults.map((row) => (
                  <tr key={row.rowNumber} className="hover:bg-slate-800/30">
                    <td className="px-3 py-3 font-bold text-white whitespace-nowrap">{row.sampleName}</td>
                    <td className={`px-3 py-3 font-mono whitespace-nowrap ${row.ph < 6.5 || row.ph > 8.5 ? "text-rose-400 font-bold" : ""}`}>{row.ph.toFixed(2)}</td>
                    <td className="px-3 py-3 font-mono whitespace-nowrap">{row.temperature.toFixed(1)} °C</td>
                    <td className={`px-3 py-3 font-mono whitespace-nowrap ${row.turbidity > 5.0 ? "text-rose-400 font-bold" : row.turbidity > 1.0 ? "text-amber-300" : ""}`}>{row.turbidity.toFixed(2)} NTU</td>
                    <td className={`px-3 py-3 font-mono whitespace-nowrap ${row.totalDissolvedSolids > 2000 ? "text-rose-400 font-bold" : row.totalDissolvedSolids > 500 ? "text-amber-300" : ""}`}>{row.totalDissolvedSolids} mg/L</td>
                    <td className={`px-3 py-3 font-mono whitespace-nowrap ${row.conductivity > 1500 ? "text-rose-400 font-bold" : row.conductivity > 1000 ? "text-amber-300" : ""}`}>{row.conductivity} µS/cm</td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <StatusBadge prediction={row.prediction} />
                    </td>
                    <td className="px-3 py-3 font-mono font-bold text-cyan-400 whitespace-nowrap">
                      {row.confidence}%
                    </td>
                    <td className="px-3 py-3 text-slate-300 whitespace-nowrap font-medium">
                      {row.bestSuitability}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <button
                        type="button"
                        onClick={() =>
                          exportWaterQualityMonitoringReport({
                            ...row,
                            source: "Batch CSV Screening"
                          })
                        }
                        className="p-1.5 bg-slate-900 border border-slate-700 text-slate-300 hover:text-cyan-400 hover:border-cyan-500/40 cursor-pointer"
                        title="Print BIS Lab Certificate"
                      >
                        <Printer size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
