export class Entity {
  x = 0;
  y = 0;
  alive = true;
  #age = 0;

  constructor(x, y) {
    this.x = x;
    this.y = y;
  }

  get age() {
    return this.#age;
  }

  update(step) {
    this.#age += step;
  }
}

export class Mover extends Entity {
  velocityX = 1;
  velocityY = 0.5;
  #bounces = 0;

  get bounces() {
    return this.#bounces;
  }

  update(step) {
    super.update(step);
    this.x += this.velocityX * step;
    this.y += this.velocityY * step;
    if (this.x > 100 || this.x < 0) {
      this.velocityX = -this.velocityX;
      this.#bounces++;
    }
  }
}

export class Particle extends Mover {
  static lifetime = 40;
  color = 'red';

  update(step) {
    super.update(step);
    if (this.age > Particle.lifetime) this.alive = false;
  }
}
