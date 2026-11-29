/**
 * FitTogether — Offline Workout & Nutrition Mutation Queue Manager
 * Provides resilient gym-mode offline caching, idempotency, and automatic synchronization
 * when network connection is weak or restored.
 */

const OFFLINE_QUEUE_KEY = "ft_offline_mutation_queue_v2";

class OfflineSyncManager {
  constructor() {
    this.isOnline = typeof navigator !== "undefined" ? navigator.onLine : true;
    this.listeners = new Set();
    this.isSyncing = false;

    if (typeof window !== "undefined") {
      window.addEventListener("online", () => this.handleOnline());
      window.addEventListener("offline", () => this.handleOffline());
    }
  }

  handleOnline() {
    this.isOnline = true;
    this.notify();
    this.drainQueue();
  }

  handleOffline() {
    this.isOnline = false;
    this.notify();
  }

  getQueue() {
    try {
      const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.warn("[OfflineSync] Error reading queue:", e);
      return [];
    }
  }

  saveQueue(queue) {
    try {
      localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
    } catch (e) {
      console.warn("[OfflineSync] Error saving queue:", e);
    }
    this.notify();
  }

  /**
   * Enqueue a mutation to be replayed if offline or on network failure
   * @param {Object} mutation
   * @param {string} mutation.type - e.g. "WORKOUT_UPDATE_SET", "WORKOUT_FINISH", "WATER_LOG", "MEAL_STATUS"
   * @param {Object} mutation.payload - payload data
   * @param {string} [mutation.idempotencyKey] - unique key preventing duplicates
   */
  enqueue({ type, payload, idempotencyKey = `${Date.now()}_${Math.random().toString(36).substring(2, 9)}` }) {
    const queue = this.getQueue();
    // Prevent duplicate operations
    const exists = queue.some((item) => item.idempotencyKey === idempotencyKey);
    if (!exists) {
      queue.push({
        id: idempotencyKey,
        idempotencyKey,
        type,
        payload,
        timestamp: Date.now(),
        retryCount: 0,
        status: "pending",
      });
      this.saveQueue(queue);
    }
    return idempotencyKey;
  }

  /**
   * Drains the queue sequentially when back online
   */
  async drainQueue(executors = {}) {
    if (this.isSyncing || !this.isOnline) return;
    const queue = this.getQueue();
    if (queue.length === 0) return;

    this.isSyncing = true;
    this.notify();

    const remaining = [];

    for (const item of queue) {
      try {
        const executor = executors[item.type];
        if (typeof executor === "function") {
          await executor(item.payload, item.idempotencyKey);
        }
      } catch (err) {
        console.warn(`[OfflineSync] Failed to sync item ${item.id}:`, err);
        item.retryCount += 1;
        // Keep in queue if retryCount < 3 and error is network-related
        if (item.retryCount < 3) {
          remaining.push(item);
        }
      }
    }

    this.saveQueue(remaining);
    this.isSyncing = false;
    this.notify();
  }

  getPendingCount() {
    return this.getQueue().length;
  }

  clear() {
    try {
      localStorage.removeItem(OFFLINE_QUEUE_KEY);
    } catch (_) {}
    this.notify();
  }

  subscribe(listener) {
    this.listeners.add(listener);
    // Initial call
    listener({
      isOnline: this.isOnline,
      isSyncing: this.isSyncing,
      pendingCount: this.getPendingCount(),
    });

    return () => {
      this.listeners.delete(listener);
    };
  }

  notify() {
    const state = {
      isOnline: this.isOnline,
      isSyncing: this.isSyncing,
      pendingCount: this.getPendingCount(),
    };
    this.listeners.forEach((fn) => {
      try {
        fn(state);
      } catch (e) {
        console.warn("[OfflineSync] Listener error:", e);
      }
    });
  }
}

export const offlineSyncManager = new OfflineSyncManager();
export default offlineSyncManager;
