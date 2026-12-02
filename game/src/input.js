// Nova Harvest — keyboard and mouse, in canvas coordinates. The game reads
// this, never the DOM events directly, so play-tests can drive it the same
// way a player does: keys held, mouse moved, clicks fired.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.mouse = { x: canvas.width / 2, y: canvas.height / 2, inside: false };
    this.clicked = false; // consumed by the game once per click
    this.pressed = new Set(); // keys pressed since the last frame, edge-triggered
    this.onFirstGesture = null;
    this._onKeyDown = (e) => this._keyDown(e);
    this._onKeyUp = (e) => this._keyUp(e);
    this._onMouseMove = (e) => this._mouseMove(e);
    this._onMouseDown = (e) => this._mouseDown(e);
    this._onBlur = () => this.keys.clear();
  }

  attach() {
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    this.canvas.addEventListener('mousemove', this._onMouseMove);
    this.canvas.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('blur', this._onBlur);
  }

  _gesture() {
    if (this.onFirstGesture) this.onFirstGesture();
  }

  _keyDown(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (!e.repeat) this.pressed.add(key);
    this.keys.add(key);
    this._gesture();
  }

  _keyUp(e) {
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    this.keys.delete(key);
  }

  _mouseMove(e) {
    const rect = this.canvas.getBoundingClientRect();
    this.mouse.x = ((e.clientX - rect.left) / rect.width) * this.canvas.width;
    this.mouse.y = ((e.clientY - rect.top) / rect.height) * this.canvas.height;
    this.mouse.inside = true;
  }

  _mouseDown(e) {
    this._mouseMove(e);
    this.clicked = true;
    this._gesture();
  }

  isDown(...names) {
    return names.some((n) => this.keys.has(n));
  }

  // True once for the frame in which the key went down.
  wasPressed(...names) {
    return names.some((n) => this.pressed.has(n));
  }

  // Thrust as a unit vector from the held keys (WASD or arrows).
  thrustVector() {
    let x = 0;
    let y = 0;
    if (this.isDown('a', 'ArrowLeft')) x -= 1;
    if (this.isDown('d', 'ArrowRight')) x += 1;
    if (this.isDown('w', 'ArrowUp')) y -= 1;
    if (this.isDown('s', 'ArrowDown')) y += 1;
    if (x === 0 && y === 0) return { x: 0, y: 0 };
    const len = Math.hypot(x, y);
    return { x: x / len, y: y / len };
  }

  // A dash fires from a click, or from Space: toward the mouse when the
  // mouse has moved, else along the current thrust.
  dashRequested() {
    return this.clicked || this.wasPressed(' ');
  }

  endFrame() {
    this.pressed.clear();
    this.clicked = false;
  }
}
