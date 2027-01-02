// Makes one object at a time glow.
import * as THREE from 'three';

export class Highlighter {
  constructor() {
    this.object = null;
    this.overlays = new Map(); // object -> its overlay meshes

    // One shared material: adding light on top works for any object, and leaves the
    // object's own material alone (the candle and the fading walls change theirs).
    this.glow = new THREE.MeshBasicMaterial({
      color: '#ffb629',
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true, // pull it slightly forward so it does not flicker
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
  }

  /** @param {THREE.Object3D | null} object */
  show(object) {
    if (object === this.object) return;
    this.#setVisible(this.object, false);
    this.object = object;
    this.#setVisible(object, true);
  }

  dispose() {
    this.show(null);
    this.glow.dispose();
  }

  #setVisible(object, visible) {
    if (!object) return;
    if (!this.overlays.has(object)) this.overlays.set(object, this.#createOverlays(object));
    for (const overlay of this.overlays.get(object)) overlay.visible = visible;
  }

  // Lays a glowing copy over every mesh of the object. Geometry is shared, not duplicated.
  #createOverlays(object) {
    const meshes = [];
    object.traverse((child) => child.isMesh && !child.userData.hitArea && meshes.push(child));
    return meshes.map((mesh) => {
      const overlay = new THREE.Mesh(mesh.geometry, this.glow);
      overlay.raycast = () => {}; // a ray must only hit the real object
      mesh.add(overlay);
      return overlay;
    });
  }
}
