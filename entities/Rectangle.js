import { Entity } from "./Entity.js";

export class Rectangle extends Entity {
  hits(player) {
    const dx = Math.max(0, Math.abs(player.x - this.x) - this.width / 2);
    const dy = Math.max(0, Math.abs(player.y - this.y) - this.height / 2);
    return Math.hypot(dx, dy) <= player.radius;
  }

  draw(context) {
    const inset = context.lineWidth / 2;
    context.strokeRect(this.x - this.width / 2 + inset, this.y - this.height / 2 + inset,
      this.width - 2 * inset, this.height - 2 * inset);
  }
}
