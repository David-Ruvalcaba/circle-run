import { Entity } from "./Entity.js";

export class Player extends Entity {
  constructor(spawnY = 0.5) {
    super(20, 20, bounds => ({ x: 24, y: bounds.height * spawnY }));
    this.radius = 10;
    this.speed = 240;
  }

  update(seconds, bounds, direction) {
    this.place(this.x + direction.x * this.speed * seconds,
      this.y + direction.y * this.speed * seconds, bounds);
  }

  draw(context) {
    context.beginPath();
    context.arc(this.x, this.y, this.radius - context.lineWidth / 2, 0, Math.PI * 2);
    context.stroke();
  }
}
