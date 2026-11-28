export class ArrowInput {
  static keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
  pressed = new Set();
  touchDirections = new Map();

  constructor(onDash, onPause) {
    for (const type of ["keydown", "keyup"]) {
      window.addEventListener(type, event => {
        if (!ArrowInput.keys.includes(event.key)) {
          if (type === "keydown" && !event.repeat) {
            const key = event.key.toLowerCase();
            if (key === "d") onDash();
            if (key === "p") onPause();
          }
          return;
        }
        event.preventDefault();
        if (type === "keydown") this.pressed.add(event.key);
        else this.pressed.delete(event.key);
      });
    }
    window.addEventListener("blur", () => {
      this.pressed.clear();
      this.clearTouch();
    });
  }

  clearTouch() {
    for (const button of this.touchDirections.values()) button.removeAttribute("data-held");
    this.touchDirections.clear();
  }

  setTouchDirection(id, button) {
    const previous = this.touchDirections.get(id);
    this.touchDirections.delete(id);
    if (previous && ![...this.touchDirections.values()].includes(previous)) {
      previous.removeAttribute("data-held");
    }
    if (button) {
      this.touchDirections.set(id, button);
      button.setAttribute("data-held", "");
    }
  }

  direction() {
    let x = Number(this.pressed.has("ArrowRight")) - Number(this.pressed.has("ArrowLeft"));
    let y = Number(this.pressed.has("ArrowDown")) - Number(this.pressed.has("ArrowUp"));
    for (const button of new Set(this.touchDirections.values())) {
      const [dx, dy] = button.dataset.direction.split(",").map(Number);
      x += dx;
      y += dy;
    }
    x = Math.sign(x);
    y = Math.sign(y);
    const length = Math.hypot(x, y) || 1;
    return { x: x / length, y: y / length };
  }
}
