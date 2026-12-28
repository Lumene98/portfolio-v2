import * as THREE from 'three';

export const drops = 420;

/** Water thrown off the rail, one glowing bar per drop. */
export class Spray {
  /** x, y, z, heat for each drop. */ data = new Float32Array(drops * 4);
  private speed = Array.from({ length: drops }, () => new THREE.Vector3());
  private life = new Float32Array(drops);
  private next = 0;
  private owed = 0;

  /** `rise` keeps the water low when it would hide the surfer. */
  emit(at: THREE.Vector3, away: THREE.Vector3, strength: number, rise: number, delta: number) {
    this.owed += strength * delta * 330;
    while (this.owed >= 1) {
      this.owed--;
      const i = this.next = (this.next + 1) % drops, spread = () => Math.random() - .5;
      this.data.set([at.x + spread() * .7, at.y + Math.random() * .2, at.z + spread() * .5], i * 4);
      this.speed[i].copy(away).multiplyScalar(1.2 + Math.random() * 3.4 * strength).add(new THREE.Vector3(spread() * 1.6, (2.2 + Math.random() * 5.2 * strength) * rise, spread() * 1.2));
      this.life[i] = 1;
    }
  }
  update(delta: number) {
    for (let i = 0; i < drops; i++) {
      if (this.life[i] <= 0) { this.data[i * 4 + 3] = 0; continue; }
      const speed = this.speed[i]; speed.y -= 11 * delta; this.life[i] -= delta * .95;
      this.data[i * 4] += speed.x * delta; this.data[i * 4 + 1] += speed.y * delta; this.data[i * 4 + 2] += speed.z * delta; this.data[i * 4 + 3] = Math.max(0, this.life[i]);
    }
  }
}
