import type { IResearchRun, IStreamEvent } from "@/types";

/**
 * In-memory key-value store for active research runs.
 * Maps slug → IResearchRun.
 *
 * In production, this would be replaced with Upstash Redis or Vercel KV.
 * For demo/assignment scale, a Map is zero-dependency and instant.
 */
const globalForResearch = globalThis as unknown as {
  store: Map<string, IResearchRun>;
  listeners: Map<string, Array<(event: IStreamEvent) => void>>;
};

const store = globalForResearch.store || new Map<string, IResearchRun>();
const listeners = globalForResearch.listeners || new Map<string, Array<(event: IStreamEvent) => void>>();

if (process.env.NODE_ENV !== "production") {
  globalForResearch.store = store;
  globalForResearch.listeners = listeners;
}

/**
 * Retrieves a research run by slug. Returns undefined if not found.
 */
export function getResearchRun(slug: string): IResearchRun | undefined {
  return store.get(slug);
}

/**
 * Creates or updates a research run in the store.
 */
export function setResearchRun(slug: string, run: IResearchRun): void {
  store.set(slug, run);
}

/**
 * Updates a research run by applying a partial update.
 * Returns the updated run, or undefined if the slug doesn't exist.
 */
export function updateResearchRun(
  slug: string,
  update: Partial<IResearchRun>
): IResearchRun | undefined {
  const existing = store.get(slug);
  if (!existing) return undefined;

  const updated: IResearchRun = { ...existing, ...update };
  store.set(slug, updated);
  return updated;
}

/**
 * Registers a listener for stream events on a research run.
 * Returns an unsubscribe function.
 */
export function addStreamListener(
  slug: string,
  callback: (event: IStreamEvent) => void
): () => void {
  const existing = listeners.get(slug);
  if (existing) {
    existing.push(callback);
  } else {
    listeners.set(slug, [callback]);
  }

  return () => {
    const current = listeners.get(slug);
    if (!current) return;
    const index = current.indexOf(callback);
    if (index !== -1) {
      current.splice(index, 1);
    }
    if (current.length === 0) {
      listeners.delete(slug);
    }
  };
}

/**
 * Emits a stream event to all registered listeners for a slug.
 * Also appends the event to the research run's streamEvents array.
 */
export function emitStreamEvent(slug: string, event: IStreamEvent): void {
  const run = store.get(slug);
  if (run) {
    run.state.streamEvents = [...run.state.streamEvents, event];
    store.set(slug, run);
  }

  const slugListeners = listeners.get(slug);
  if (slugListeners) {
    for (const callback of slugListeners) {
      callback(event);
    }
  }
}

/**
 * Removes a research run from the store (cleanup).
 */
export function deleteResearchRun(slug: string): boolean {
  listeners.delete(slug);
  return store.delete(slug);
}

/**
 * Returns the count of active (running) research runs.
 * Used for basic capacity monitoring.
 */
export function getActiveRunCount(): number {
  let count = 0;
  for (const run of store.values()) {
    if (run.status === "running") {
      count++;
    }
  }
  return count;
}
