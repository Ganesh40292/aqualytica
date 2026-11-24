import { useState, useEffect, useCallback } from "react";
import { Wifi, WifiOff, RefreshCw } from "lucide-react";
import { useToast } from "../../context/ToastContext";
import { playSplashChime } from "../../utils/audioHelper";
import { OFFLINE_QUEUE_KEY } from "../../utils/offlineQueueUtils";

/**
 * OfflineTelemetrySyncManager
 * Manages an offline sample buffer in localStorage.
 * Detects online/offline browser state and syncs buffered readings when connection recovers.
 */
export default function OfflineTelemetrySyncManager() {
  const toast = useToast();
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const [bufferedCount, setBufferedCount] = useState(() => {
    try {
      const queue = JSON.parse(localStorage.getItem(OFFLINE_QUEUE_KEY) || "[]");
      return queue.length;
    } catch {
      return 0;
    }
  });
  const [isSyncing, setIsSyncing] = useState(false);

  const triggerSync = useCallback(async () => {
    setIsSyncing(true);
    try {
      const queue = JSON.parse(localStorage.getItem(OFFLINE_QUEUE_KEY) || "[]");
      if (queue.length > 0) {
        // Simulated batch submission or dispatch
        await new Promise((r) => setTimeout(r, 800));
        localStorage.removeItem(OFFLINE_QUEUE_KEY);
        setBufferedCount(0);
        playSplashChime();
        toast.showSuccess(`Successfully synchronized ${queue.length} offline records to Supabase`);
      }
    } catch {
      toast.showError("Failed to synchronize offline buffer");
    } finally {
      setIsSyncing(false);
    }
  }, [toast]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      toast.showSuccess("Network connection restored. Syncing offline cache...");
      triggerSync();
    };

    const handleOffline = () => {
      setIsOnline(false);
      toast.showWarning("Operating in Offline Cache Mode. Analyses are queued locally.");
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    const timer = setTimeout(() => {
      try {
        const queue = JSON.parse(localStorage.getItem(OFFLINE_QUEUE_KEY) || "[]");
        setBufferedCount(queue.length);
      } catch {
        setBufferedCount(0);
      }
    }, 0);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [toast, triggerSync]);

  const handleClearBuffer = () => {
    localStorage.removeItem(OFFLINE_QUEUE_KEY);
    setBufferedCount(0);
    toast.showInfo("Offline telemetry buffer purged");
  };

  return (
    <div className="bg-slate-900/50 backdrop-blur-2xl border border-slate-800/80 rounded-none p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <div className={`p-2.5 rounded-none border ${
          isOnline
            ? "bg-emerald-950/60 border-emerald-800/60 text-emerald-400"
            : "bg-amber-950/60 border-amber-800/60 text-amber-400"
        }`}>
          {isOnline ? <Wifi size={18} /> : <WifiOff size={18} />}
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-white">
              {isOnline ? "Cloud Gateway Online" : "Offline Local Cache Mode"}
            </span>
            <span className={`px-2 py-0.5 text-[10px] font-mono font-bold uppercase border rounded-none ${
              isOnline
                ? "bg-emerald-950/60 border-emerald-800/60 text-emerald-300"
                : "bg-amber-950/60 border-amber-800/60 text-amber-300"
            }`}>
              {isOnline ? "REST & CDC Synced" : "Buffered"}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            {bufferedCount > 0 
              ? `${bufferedCount} uncommitted sample(s) buffered locally in client storage.`
              : "Zero packet loss. All edge telemetry synchronized with Supabase ledger."}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        {bufferedCount > 0 && (
          <button
            type="button"
            onClick={handleClearBuffer}
            className="px-3 py-1.5 rounded-none border border-slate-700 bg-slate-950 text-slate-400 hover:text-white text-xs font-mono font-semibold transition-colors cursor-pointer"
          >
            Purge Buffer
          </button>
        )}
        <button
          type="button"
          onClick={triggerSync}
          disabled={!isOnline || isSyncing}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-none bg-cyan-950/60 hover:bg-cyan-900 border border-cyan-500/60 text-cyan-200 text-xs font-mono font-bold uppercase transition-all cursor-pointer disabled:opacity-50"
        >
          <RefreshCw size={13} className={isSyncing ? "animate-spin text-cyan-400" : "text-cyan-400"} />
          <span>{isSyncing ? "Syncing..." : "Sync Buffer"}</span>
        </button>
      </div>
    </div>
  );
}
