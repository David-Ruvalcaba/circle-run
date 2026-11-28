import { Patrol } from "./Patrol.js";
import { Triangle } from "./Triangle.js";
import { Turret } from "./Turret.js";

export class Obstacle {
  static types = ["triangle", "vertical", "horizontal", "cylinder"];

  static randomSpawn() {
    return {
      type: Obstacle.types[Math.floor(Math.random() * Obstacle.types.length)],
      x: Math.random(),
      y: Math.random()
    };
  }

  static isValidSpawn(spawn) {
    return spawn && Obstacle.types.includes(spawn.type) &&
      [spawn.x, spawn.y].every(value => Number.isFinite(value) && value >= 0 && value <= 1);
  }

  static create(data) {
    const spawn = bounds => ({ x: bounds.width * data.x, y: bounds.height * data.y });
    if (data.type === "cylinder") return new Turret(spawn);
    return data.type === "triangle"
      ? new Triangle(spawn)
      : new Patrol(spawn, data.type === "vertical" ? "y" : "x");
  }
}
