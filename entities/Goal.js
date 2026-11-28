import { Rectangle } from "./Rectangle.js";

export class Goal extends Rectangle {
  constructor(spawnY = 0.5) {
    super(64, 48, bounds => ({ x: bounds.width - 46, y: bounds.height * spawnY }));
  }

  draw(context) {
    super.draw(context);
    context.font = "bold 15px system-ui";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("GOAL", this.x, this.y);
  }
}
