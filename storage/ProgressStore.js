import { Obstacle } from "../entities/Obstacle.js";

export class ProgressStore {
  static key = "circle-run-v1";

  constructor() {
    this.stores = [];
    for (const name of ["localStorage", "sessionStorage"]) {
      try {
        this.stores.push(window[name]);
      } catch {
        // A browser may disable either storage area.
      }
    }
  }

  load() {
    for (const store of this.stores) {
      try {
        const progress = JSON.parse(store.getItem(ProgressStore.key));
        if (progress && Array.isArray(progress.obstacles) &&
            progress.obstacles.every(Obstacle.isValidSpawn)) return progress;
      } catch {
        // Try the other storage area if this save is unavailable.
      }
    }
    return { obstacles: [] };
  }

  save(progress) {
    for (const store of this.stores) {
      try {
        store.setItem(ProgressStore.key, JSON.stringify(progress));
      } catch {
        // The current run remains playable without storage.
      }
    }
  }
}
