export const OFFLINE_QUEUE_KEY = "aqualytica-offline-queue";

/**
 * Helper to queue an analysis when offline
 */
export const queueOfflineSample = (sample) => {
  try {
    const queue = JSON.parse(localStorage.getItem(OFFLINE_QUEUE_KEY) || "[]");
    queue.push({ ...sample, queuedAt: new Date().toISOString() });
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue.slice(-50)));
  } catch (err) {
    console.warn("Failed to queue offline sample:", err);
  }
};
