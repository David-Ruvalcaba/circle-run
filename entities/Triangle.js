import { Entity } from "./Entity.js";
import { clamp } from "../math.js";

export class Triangle extends Entity {
  static sprite = new Image();

  static {
    this.sprite.src = "images/chasers.png";
  }

  constructor(spawn) {
    super(32, 32, spawn);
  }

  static speed(score) {
    // Increase every level while keeping pursuit below the player's top speed.
    return 52 + 128 * score / (score + 12);
  }

  vertices() {
    return [
      { x: this.x, y: this.y - 15 },
      { x: this.x + 15, y: this.y + 15 },
      { x: this.x - 15, y: this.y + 15 }
    ];
  }

  update(seconds, bounds, blockers, player, score) {
    const target = this.pursuitTarget(player, bounds, blockers);
    const x = target.x - this.x;
    const y = target.y - this.y;
    const distance = Math.hypot(x, y);
    if (distance === 0) return;
    const step = Math.min(Triangle.speed(score) * seconds, distance) / distance;
    const nextX = this.x + x * step;
    const nextY = this.y + y * step;
    if (!this.move(nextX, nextY, bounds, blockers)) {
      this.move(nextX, this.y, bounds, blockers);
      this.move(this.x, nextY, bounds, blockers);
    }
  }

  pursuitTarget(player, bounds, blockers) {
    const blocker = blockers.find(other => other !== this && this.crosses(other, player.x, player.y));
    if (!blocker) {
      this.detour = null;
      return player;
    }
    if (this.detour?.blocker === blocker) {
      const point = this.detour.point;
      if (Math.hypot(this.x - point.x, this.y - point.y) > 1 &&
          !blockers.some(other => other !== this && this.crosses(other, point.x, point.y))) {
        return point;
      }
    }

    const gap = this.clearance(blocker);
    const left = blocker.x - gap.x - 3;
    const right = blocker.x + gap.x + 3;
    const top = blocker.y - gap.y - 3;
    const bottom = blocker.y + gap.y + 3;
    const corners = [{x: left, y: top}, {x: right, y: top},
      {x: right, y: bottom}, {x: left, y: bottom}];
    const usable = point => point.x >= this.width / 2 && point.x <= bounds.width - this.width / 2 &&
      point.y >= this.height / 2 && point.y <= bounds.height - this.height / 2;
    const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    let best = null;
    let cost = Infinity;
    for (const [index, corner] of corners.entries()) {
      if (!usable(corner) || distance(this, corner) <= 1 ||
          blockers.some(other => other !== this && this.crosses(other, corner.x, corner.y))) continue;
      for (const end of [corner, corners[(index + 1) % 4], corners[(index + 3) % 4]]) {
        if (!usable(end)) continue;
        if (this.crosses(blocker, player.x, player.y, end)) continue;
        const length = distance(this, corner) + distance(corner, end) + distance(end, player);
        if (length < cost) {
          cost = length;
          best = corner;
        }
      }
    }
    this.detour = best ? { blocker, point: best } : null;
    return best || player;
  }

  reset(bounds) {
    super.reset(bounds);
    this.detour = null;
  }

  hits(player) {
    const vertices = this.vertices();
    let inside = true;
    for (let i = 0; i < vertices.length; i++) {
      const a = vertices[i];
      const b = vertices[(i + 1) % vertices.length];
      const x = b.x - a.x;
      const y = b.y - a.y;
      const dx = player.x - a.x;
      const dy = player.y - a.y;
      if (x * dy - y * dx < 0) inside = false;
      const t = clamp((dx * x + dy * y) / (x * x + y * y), 0, 1);
      if (Math.hypot(dx - t * x, dy - t * y) <= player.radius + 1) return true;
    }
    return inside;
  }

  draw(context) {
    const sprite = Triangle.sprite;
    if (sprite.complete && sprite.naturalWidth > 0) {
      context.drawImage(sprite, this.x - this.width / 2, this.y - this.height / 2,
        this.width, this.height);
      return;
    }
    const [first, second, third] = this.vertices();
    context.beginPath();
    context.moveTo(first.x, first.y);
    context.lineTo(second.x, second.y);
    context.lineTo(third.x, third.y);
    context.closePath();
    context.stroke();
  }
}
