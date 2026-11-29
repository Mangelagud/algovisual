/**
 * engine.js — Motor de reproducción de animaciones paso a paso.
 *
 * Idea central: un algoritmo no se ejecuta "de golpe". En su lugar genera una
 * lista de "pasos" (steps). Cada paso es un objeto que describe qué resaltar y
 * qué mensaje mostrar. El StepPlayer reproduce esos pasos hacia adelante y hacia
 * atrás, con play/pausa y control de velocidad. Esto permite reutilizar el mismo
 * reproductor para búsqueda secuencial, binaria, y más adelante para grafos.
 */

export class StepPlayer {
  /**
   * @param {object} opts
   * @param {(step:object, index:number, total:number) => void} opts.onRender
   *        Se llama cada vez que hay que pintar un paso.
   * @param {() => void} [opts.onFinish] Se llama al llegar al último paso.
   */
  constructor({ onRender, onFinish } = {}) {
    this.steps = [];
    this.current = -1;
    this.timer = null;
    this.speed = 700; // ms entre pasos
    this.onRender = onRender || (() => {});
    this.onFinish = onFinish || (() => {});
  }

  load(steps) {
    this.pause();
    this.steps = steps || [];
    this.current = -1;
    this.next(); // mostrar el primer paso
  }

  setSpeed(ms) {
    this.speed = ms;
    if (this.isPlaying()) {
      this.pause();
      this.play();
    }
  }

  isPlaying() {
    return this.timer !== null;
  }

  isAtEnd() {
    return this.current >= this.steps.length - 1;
  }

  _render() {
    const step = this.steps[this.current];
    if (step) this.onRender(step, this.current, this.steps.length);
  }

  next() {
    if (this.current < this.steps.length - 1) {
      this.current++;
      this._render();
    }
    if (this.isAtEnd()) {
      this.pause();
      this.onFinish();
    }
  }

  prev() {
    if (this.current > 0) {
      this.current--;
      this._render();
    }
  }

  play() {
    if (this.isAtEnd()) this.reset();
    if (this.timer) return;
    this.timer = setInterval(() => {
      if (this.isAtEnd()) {
        this.pause();
        return;
      }
      this.next();
    }, this.speed);
  }

  pause() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  reset() {
    this.pause();
    this.current = -1;
    this.next();
  }
}
