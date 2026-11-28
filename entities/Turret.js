import { Rectangle } from "./Rectangle.js";
import { Projectile } from "./Projectile.js";

export class Turret extends Rectangle {
  constructor(spawn) {
    super(30, 36, spawn);
  }

  reset(bounds) {
    super.reset(bounds);
    this.cooldown = 1.25;
  }

  update(seconds, bounds, blockers, player) {
    this.cooldown -= seconds;
    if (this.cooldown > 0) return;
    this.cooldown += 1.25;
    return new Projectile(this, player);
  }

  draw(context) {
    const radius = (this.width - context.lineWidth) / 2;
    const cap = 5;
    const top = this.y - this.height / 2 + cap + context.lineWidth / 2;
    const bottom = this.y + this.height / 2 - cap - context.lineWidth / 2;
    context.beginPath();
    context.ellipse(this.x, top, radius, cap, 0, 0, Math.PI * 2);
    context.moveTo(this.x - radius, top);
    context.lineTo(this.x - radius, bottom);
    context.moveTo(this.x + radius, top);
    context.lineTo(this.x + radius, bottom);
    context.ellipse(this.x, bottom, radius, cap, 0, 0, Math.PI);
    context.stroke();
  }
}
