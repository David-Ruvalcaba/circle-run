import { clamp } from "../math.js";

export class Entity {
  constructor(width, height, spawn) {
    this.width = width;
    this.height = height;
    this.spawn = spawn;
  }

  reset(bounds) {
    const start = this.spawn(bounds);
    this.place(start.x, start.y, bounds);
  }

  place(x, y, bounds) {
    const halfWidth = Math.min(this.width, bounds.width) / 2;
    const halfHeight = Math.min(this.height, bounds.height) / 2;
    this.x = clamp(x, halfWidth, bounds.width - halfWidth);
    this.y = clamp(y, halfHeight, bounds.height - halfHeight);
  }

  clearance(other) {
    return {
      x: (this.width + other.width) / 2,
      y: (this.height + other.height) / 2
    };
  }

  // Sweep the bounding box along a segment so fast obstacles cannot cross a blocker.
  crosses(other, x, y, start = this) {
    const clearance = this.clearance(other);
    let enter = 0;
    let exit = 1;
    for (const [axis, target] of [["x", x], ["y", y]]) {
      const offset = start[axis] - other[axis];
      const travel = target - start[axis];
      const half = clearance[axis];
      if (!travel) {
        if (Math.abs(offset) >= half) return false;
        continue;
      }
      const a = (-half - offset) / travel;
      const b = (half - offset) / travel;
      enter = Math.max(enter, Math.min(a, b));
      exit = Math.min(exit, Math.max(a, b));
    }
    return enter < exit;
  }

  move(x, y, bounds, blockers) {
    const previous = { x: this.x, y: this.y };
    this.place(x, y, bounds);
    const target = { x: this.x, y: this.y };
    Object.assign(this, previous);
    if (blockers.some(other => other !== this && this.crosses(other, target.x, target.y))) {
      return false;
    }
    Object.assign(this, target);
    return target.x !== previous.x || target.y !== previous.y;
  }
}
