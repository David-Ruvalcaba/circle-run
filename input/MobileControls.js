export class MobileControls {
  static enabled(navigator, touchInput) {
    if (!touchInput) return false;
    return navigator.userAgentData?.mobile === true ||
      /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  }

  constructor(game) {
    this.input = game.input;
    this.portrait = window.matchMedia("(orientation: portrait)");
    this.menu = document.querySelector("#menu");
    this.dashButton = document.querySelector("#touch-dash");
    const pad = document.querySelector("#direction-pad");
    const buttonAt = element => {
      const button = element?.closest("button[data-direction]");
      return pad.contains(button) ? button : null;
    };

    pad.addEventListener("pointerdown", event => {
      const button = buttonAt(event.target);
      if (!button || game.paused || this.portrait.matches) return;
      event.preventDefault();
      pad.setPointerCapture(event.pointerId);
      this.input.setTouchDirection(event.pointerId, button);
    });
    pad.addEventListener("pointermove", event => {
      if (!this.input.touchDirections.has(event.pointerId) && !pad.hasPointerCapture(event.pointerId)) return;
      if (game.paused || this.portrait.matches) return;
      const target = document.elementFromPoint(event.clientX, event.clientY);
      this.input.setTouchDirection(event.pointerId, buttonAt(target));
    });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
      pad.addEventListener(type, event => this.input.setTouchDirection(event.pointerId, null));
    }
    this.dashButton.addEventListener("pointerdown", event => {
      if (this.dashButton.disabled) return;
      event.preventDefault();
      game.dash();
    });
    this.dashButton.addEventListener("click", event => {
      if (event.detail === 0) game.dash();
    });
    this.menu.addEventListener("click", () => game.togglePause());
    document.querySelector("#resume").addEventListener("click", () => {
      game.togglePause();
      this.menu.focus();
    });
    document.querySelector("#reset-game").addEventListener("click", () => {
      game.resetGame();
      this.menu.focus();
    });
    this.portrait.addEventListener("change", () => {
      this.input.clearTouch();
      game.resize();
    });
  }

  update(paused, dashes) {
    this.menu.setAttribute("aria-expanded", String(paused));
    this.menu.setAttribute("aria-label", paused ? "Resume game" : "Pause and show instructions");
    this.dashButton.disabled = paused || dashes === 0;
  }
}
