import { Rectangle } from "./Rectangle.js";

export class Projectile extends Rectangle {
  constructor(turret, player) {
    super(8, 8);
    const dx = player.x - turret.x;
    const dy = player.y - turret.y;
    const distance = Math.hypot(dx, dy) || 1;
    this.direction = { x: dx / distance, y: dy / distance };
    const gap = this.clearance(turret);
    const muzzle = Math.min(gap.x / Math.abs(this.direction.x),
      gap.y / Math.abs(this.direction.y)) + 0.01;
    this.x = turret.x + this.direction.x * muzzle;
    this.y = turret.y + this.direction.y * muzzle;
    this.speed = player.speed * 3;
  }

  advance(seconds, bounds, blockers, player) {
    const distance = this.speed * seconds;
    const steps = Math.max(1, Math.ceil(distance / 2));
    for (let i = 0; i < steps; i++) {
      if (this.hits(player)) return "player";
      const x = this.x + this.direction.x * distance / steps;
      const y = this.y + this.direction.y * distance / steps;
      if (x < this.width / 2 || x > bounds.width - this.width / 2 ||
          y < this.height / 2 || y > bounds.height - this.height / 2 ||
          blockers.some(other => other !== this && this.crosses(other, x, y))) return "blocked";
      this.x = x;
      this.y = y;
    }
    return this.hits(player) ? "player" : "flying";
  }
}
