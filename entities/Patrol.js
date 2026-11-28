import { Rectangle } from "./Rectangle.js";

export class Patrol extends Rectangle {
  static sprite = new Image();

  static {
    this.sprite.src = "images/barrier.png";
  }

  constructor(spawn, axis) {
    super(axis === "y" ? 50 : 100, axis === "y" ? 100 : 50, spawn);
    this.axis = axis;
  }

  reset(bounds) {
    super.reset(bounds);
    this.origin = this[this.axis];
    this.elapsed = 0;
  }

  update(seconds, bounds, blockers) {
    this.elapsed += seconds;
    const size = this.axis === "x" ? bounds.width : bounds.height;
    const offset = Math.sin(this.elapsed * 1.5) * Math.min(85, size * 0.13);
    const x = this.axis === "x" ? this.origin + offset : this.x;
    const y = this.axis === "y" ? this.origin + offset : this.y;
    this.move(x, y, bounds, blockers);
  }

  draw(context) {
    const sprite = Patrol.sprite;
    if (!sprite.complete || sprite.naturalWidth === 0) {
      super.draw(context);
      return;
    }
    if (this.axis === "y") {
      context.drawImage(sprite, this.x - this.width / 2, this.y - this.height / 2,
        this.width, this.height);
      return;
    }
    context.save();
    context.translate(this.x, this.y);
    context.rotate(Math.PI / 2);
    context.drawImage(sprite, -this.height / 2, -this.width / 2, this.height, this.width);
    context.restore();
  }
}
