import { ArrowInput } from "./input/ArrowInput.js";
import { MobileControls } from "./input/MobileControls.js";
import { ProgressStore } from "./storage/ProgressStore.js";
import { Player } from "./entities/Player.js";
import { Goal } from "./entities/Goal.js";
import { Obstacle } from "./entities/Obstacle.js";
import { Patrol } from "./entities/Patrol.js";
import { clamp } from "./math.js";

class CircleRun {
  constructor(canvas, score, level, retries, dashCounter, pauseStatus, scoreLoss, mobile = false) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d");
    this.score = score;
    this.level = level;
    this.retries = retries;
    this.dashCounter = dashCounter;
    this.pauseStatus = pauseStatus;
    this.scoreLoss = scoreLoss;
    this.paused = false;
    this.input = new ArrowInput(() => this.dash(), () => this.togglePause());
    if (mobile) this.mobileControls = new MobileControls(this);
    this.store = new ProgressStore();
    this.progress = this.store.load();
    this.loadLayout();
    this.activeObstacles = [];
    this.resize();
    new ResizeObserver(() => this.resize()).observe(canvas);
    requestAnimationFrame(this.frame);
  }

  loadLayout() {
    this.player = new Player(this.progress.playerY);
    this.goal = new Goal(this.progress.goalY);
    this.obstacles = this.progress.obstacles.map(Obstacle.create);
  }

  resize() {
    if (this.bounds && this.mobileControls?.portrait.matches) return;
    const { width, height } = this.canvas.getBoundingClientRect();
    const scale = window.devicePixelRatio || 1;
    if (this.bounds?.width === width && this.bounds?.height === height && this.scale === scale) return;
    this.bounds = { width, height };
    this.scale = scale;
    this.canvas.width = Math.round(width * scale);
    this.canvas.height = Math.round(height * scale);
    this.context.setTransform(scale, 0, 0, scale, 0, 0);
    this.context.imageSmoothingEnabled = false;
    this.reset();
  }

  reset() {
    this.started = false;
    this.attemptPoints = 0;
    this.activeDash = null;
    this.projectiles = [];
    this.dashes = this.obstacles.length >= 4 ? 2 : 0;
    this.player.reset(this.bounds);
    this.goal.reset(this.bounds);
    this.activeObstacles = [];
    for (const obstacle of this.obstacles) {
      obstacle.reset(this.bounds);
      if (this.findSpawn(obstacle)) {
        if (obstacle instanceof Patrol) obstacle.origin = obstacle[obstacle.axis];
        this.activeObstacles.push(obstacle);
      }
    }
    this.updateHud();
  }

  findSpawn(obstacle) {
    const { width, height } = this.bounds;
    const minX = obstacle.width / 2 + 4;
    const minY = obstacle.height / 2 + 4;
    if (width < 2 * minX || height < 2 * minY) return false;
    const safeDistance = clamp(Math.min(width, height) * 0.35, 72, 160);
    const canSpawn = () => {
      const dx = Math.max(0, Math.abs(obstacle.x - this.player.x) - obstacle.width / 2);
      const dy = Math.max(0, Math.abs(obstacle.y - this.player.y) - obstacle.height / 2);
      if (Math.hypot(dx, dy) < safeDistance + this.player.radius) return false;
      return [this.goal, ...this.activeObstacles].every(other => {
        const gap = obstacle.clearance(other);
        return Math.abs(obstacle.x - other.x) >= gap.x + 24 ||
          Math.abs(obstacle.y - other.y) >= gap.y + 24;
      });
    };

    const preferred = { x: obstacle.x / width, y: obstacle.y / height };
    // Probe the full field in a repeatable order, starting at the saved random position.
    for (let i = 0; i < 160; i++) {
      const u = (preferred.x + i * 0.754877666) % 1;
      const v = (preferred.y + i * 0.569840291) % 1;
      obstacle.place(minX + u * (width - 2 * minX), minY + v * (height - 2 * minY), this.bounds);
      if (canSpawn()) return true;
    }
    return false;
  }

  updateHud() {
    this.score.textContent = this.obstacles.length + (this.progress.dashPoints ?? 0) + this.attemptPoints;
    this.level.textContent = this.obstacles.length + 1;
    this.retries.textContent = this.progress.retries ?? 0;
    this.dashCounter.textContent = ">".repeat(this.dashes);
    this.dashCounter.setAttribute("aria-label", `${this.dashes} dashes available`);
    this.mobileControls?.update(this.paused, this.dashes);
  }

  togglePause() {
    this.paused = !this.paused;
    this.pauseStatus.hidden = !this.paused;
    this.input.clearTouch();
    this.mobileControls?.update(this.paused, this.dashes);
  }

  resetGame() {
    clearTimeout(this.scoreLossTimeout);
    this.scoreLoss.textContent = "";
    this.progress = { obstacles: [] };
    this.store.save(this.progress);
    this.loadLayout();
    this.input.pressed.clear();
    if (this.paused) this.togglePause();
    this.reset();
  }

  dash() {
    if (this.paused || this.mobileControls?.portrait.matches || this.activeDash || !this.dashes) return;
    const direction = this.input.direction();
    if (!direction.x && !direction.y) return;
    const { x, y } = this.player;
    this.player.place(x + direction.x, y + direction.y, this.bounds);
    const canMove = this.player.x !== x || this.player.y !== y;
    this.player.place(x, y, this.bounds);
    if (!canMove) return;

    this.activeDash = { direction, remaining: 150 };
    this.started = true;
    this.dashes--;
    this.updateHud();
  }

  retryLevel() {
    if (this.attemptPoints > 0) {
      clearTimeout(this.scoreLossTimeout);
      this.scoreLoss.textContent = `−${this.attemptPoints}`;
      this.scoreLossTimeout = setTimeout(() => { this.scoreLoss.textContent = ""; }, 1400);
    }
    this.progress.retries = (this.progress.retries ?? 0) + 1;
    this.store.save(this.progress);
    this.reset();
    return true;
  }

  destroyDashObstacles() {
    const count = this.activeObstacles.length;
    this.activeObstacles = this.activeObstacles.filter(obstacle => !obstacle.hits(this.player));
    const destroyed = count - this.activeObstacles.length;
    if (!destroyed) return;
    this.attemptPoints += destroyed;
    this.updateHud();
  }

  advanceDash(seconds) {
    const dash = this.activeDash;
    let travel = Math.min(dash.remaining, 550 * seconds);
    while (travel > 0) {
      const step = Math.min(travel, 2);
      this.player.place(this.player.x + dash.direction.x * step,
        this.player.y + dash.direction.y * step, this.bounds);
      travel -= step;
      dash.remaining -= step;
      this.destroyDashObstacles();
      this.projectiles = this.projectiles.filter(shot => !shot.hits(this.player));
      if (this.goal.hits(this.player)) {
        this.clearLevel();
        return true;
      }
      this.advanceObstacles(step / 550, true);
    }
    if (dash.remaining < 1e-6) {
      this.activeDash = null;
      return true;
    }
    return false;
  }

  clearLevel() {
    const obstacles = Array.from({ length: this.progress.obstacles.length + 1 },
      Obstacle.randomSpawn);
    this.progress = {
      obstacles,
      dashPoints: (this.progress.dashPoints ?? 0) + this.attemptPoints,
      retries: 0,
      playerY: 0.15 + Math.random() * 0.7,
      goalY: 0.15 + Math.random() * 0.7
    };
    this.loadLayout();
    this.store.save(this.progress);
    this.reset();
  }

  update(seconds) {
    if (this.paused || this.mobileControls?.portrait.matches) return;
    const steps = Math.max(1, Math.ceil(seconds * this.player.speed / 2));
    for (let step = 0; step < steps; step++) {
      if (this.advance(seconds / steps)) break;
    }
  }

  advance(seconds) {
    if (this.activeDash) return this.advanceDash(seconds);
    const previousX = this.player.x;
    const previousY = this.player.y;
    this.player.update(seconds, this.bounds, this.input.direction());
    this.started ||= this.player.x !== previousX || this.player.y !== previousY;
    if (!this.started) return false;
    if ([...this.activeObstacles, ...this.projectiles].some(shape => shape.hits(this.player))) {
      return this.retryLevel();
    }
    if (this.goal.hits(this.player)) {
      this.clearLevel();
      return true;
    }
    return this.advanceObstacles(seconds);
  }

  advanceObstacles(seconds, dashing = false) {
    const blockers = [this.goal, ...this.activeObstacles];
    const shots = [];
    for (const obstacle of this.activeObstacles) {
      const shot = obstacle.update(seconds, this.bounds, blockers, this.player, this.obstacles.length);
      if (shot) shots.push(shot);
      if (!dashing && obstacle.hits(this.player)) {
        return this.retryLevel();
      }
    }
    if (dashing) {
      this.destroyDashObstacles();
    }
    const solids = [this.goal, ...this.activeObstacles];
    const projectileBlockers = [...solids, ...this.projectiles];
    const survivors = [];
    for (const shot of this.projectiles) {
      const result = shot.advance(seconds, this.bounds, projectileBlockers, this.player);
      if (result === "player" && !dashing) {
        return this.retryLevel();
      }
      if (result === "flying") survivors.push(shot);
      else projectileBlockers.splice(projectileBlockers.indexOf(shot), 1);
    }
    for (const shot of shots) {
      if (projectileBlockers.some(shape => shot.crosses(shape, shot.x, shot.y)) ||
          shot.x < shot.width / 2 || shot.x > this.bounds.width - shot.width / 2 ||
          shot.y < shot.height / 2 || shot.y > this.bounds.height - shot.height / 2) continue;
      if (shot.hits(this.player)) {
        if (dashing) continue;
        return this.retryLevel();
      }
      projectileBlockers.push(shot);
      survivors.push(shot);
    }
    this.projectiles = survivors;
    return false;
  }

  frame = now => {
    const seconds = Math.min((now - (this.previousFrame ?? now)) / 1000, 1 / 30);
    this.previousFrame = now;
    this.update(seconds);
    const { width, height } = this.bounds;
    this.context.clearRect(0, 0, width, height);
    this.context.lineWidth = 2;
    this.context.lineJoin = "round";
    for (const entity of [this.goal, ...this.activeObstacles, ...this.projectiles, this.player]) {
      entity.draw(this.context);
    }
    requestAnimationFrame(this.frame);
  };
}

const mobile = MobileControls.enabled(navigator,
  window.matchMedia("(pointer: coarse) and (hover: none)").matches);
document.body.classList.toggle("mobile-game", mobile);
if (mobile) {
  for (const element of document.querySelectorAll(".mobile-only")) element.hidden = false;
}
new CircleRun(document.querySelector("canvas"), document.querySelector("#score"),
  document.querySelector("#level"), document.querySelector("#retries"), document.querySelector("#dash"),
  document.querySelector("#pause"), document.querySelector("#score-loss"), mobile);
