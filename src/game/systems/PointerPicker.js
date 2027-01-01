// Finds the interactive object under the mouse or finger and highlights it.
// An object takes part when its `userData` has `interactive: true` and an `id`.
import * as THREE from 'three';

const HOVER_MS = 60; // looking for the object under the mouse is slow; 16 times a second is plenty
const TAP_DISTANCE = 12; // pixels; a press that travels further is a drag, not a tap
const FADED_OPACITY = 0.5; // OcclusionSystem fades things below this: look through them

// A fingertip is far less precise than a mouse. If the exact point misses, a touch
// also tries this ring of points around it.
const FINGER_RADIUS = 16; // pixels
const EXACT = [[0, 0]];
const FINGER = [...EXACT];
for (let i = 0; i < 8; i++) {
  const angle = (i / 8) * Math.PI * 2;
  FINGER.push([Math.cos(angle) * FINGER_RADIUS, Math.sin(angle) * FINGER_RADIUS]);
}

export class PointerPicker {
  /**
   * @param {HTMLElement} surface the canvas
   * @param {THREE.Camera} camera
   * @param {THREE.Object3D} root everything that can be hit or can block the view
   * @param {{ onHover: (id: string | null) => void, onTap: (id: string) => void }} handlers
   */
  constructor(surface, camera, root, { onHover, onTap }) {
    this.surface = surface;
    this.camera = camera;
    this.root = root;
    this.onHover = onHover;
    this.onTap = onTap;

    this.enabled = false; // only pick while playing
    this.hovered = null;
    this.lastHover = 0;
    this.pointer = null; // { x, y, touch } in pixels; null = nothing to follow
    this.press = null; // where the current press began
    this.raycaster = new THREE.Raycaster();
    this.ndc = new THREE.Vector2();
    this.highlights = new Map(); // object -> its overlay meshes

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

    // Pointer events cover mouse, touch and pen with the same code.
    this.listeners = new AbortController();
    const { signal } = this.listeners;
    surface.addEventListener('pointermove', (event) => this.#onMove(event), { signal });
    surface.addEventListener('pointerdown', (event) => this.#onDown(event), { signal });
    surface.addEventListener('pointerup', (event) => this.#onUp(event), { signal });
    // After a touch the browser also sends a mouse click to the same spot. If the tap just
    // opened a window, that click would press a button in it, so cancel it.
    surface.addEventListener('touchend', (event) => event.preventDefault(), { signal, passive: false });
    surface.addEventListener('pointercancel', () => this.#forget(), { signal });
    surface.addEventListener('pointerleave', (event) => event.pointerType === 'mouse' && this.#forget(), { signal });
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    this.#forget();
    if (!enabled) this.#hover(null);
  }

  /** Call once per frame: the camera can move while the pointer stays still. */
  update() {
    const now = performance.now();
    if (!this.enabled || now - this.lastHover < HOVER_MS) return;
    this.lastHover = now;
    if (this.#mouseCaptured && !this.pointer?.touch) this.#hover(this.#pick(this.#centre()));
    else if (this.pointer) this.#hover(this.#pick(this.pointer));
    // After a finger lifts there is no pointer, so the tapped object stays highlighted.
  }

  dispose() {
    this.listeners.abort();
    this.#hover(null);
    this.glow.dispose();
  }

  get #mouseCaptured() {
    return document.pointerLockElement === this.surface;
  }

  // A captured mouse has no visible cursor; the player aims with the screen centre.
  #centre() {
    return { x: this.surface.clientWidth / 2, y: this.surface.clientHeight / 2, touch: false };
  }

  #read(event) {
    const touch = event.pointerType === 'touch';
    if (this.#mouseCaptured && !touch) return this.#centre();
    return { x: event.clientX, y: event.clientY, touch };
  }

  #onMove(event) {
    // A finger only counts while it is the one that pressed; a mouse always does.
    if (!this.enabled || (event.pointerType === 'touch' && event.pointerId !== this.press?.id)) return;
    this.pointer = this.#read(event);
  }

  #onDown(event) {
    // Not `isPrimary`: with a thumb on the joystick, the tapping finger is the second one.
    if (!this.enabled || event.button !== 0) return;
    this.pointer = this.#read(event);
    this.press = { ...this.pointer, id: event.pointerId };
  }

  #onUp(event) {
    if (!this.enabled || event.pointerId !== this.press?.id) return;
    const { press } = this;
    // The first click also captures the mouse, so only compare positions if it was free.
    const moved = this.#mouseCaptured ? 0 : Math.hypot(event.clientX - press.x, event.clientY - press.y);
    this.press = null;
    if (event.pointerType === 'touch') this.pointer = null;
    if (moved > TAP_DISTANCE) return;

    const object = this.#pick(press);
    this.#hover(object);
    if (object) this.onTap(object.userData.id);
  }

  #forget() {
    this.pointer = null;
    this.press = null;
    if (!this.#mouseCaptured) this.#hover(null);
  }

  #pick({ x, y, touch }) {
    for (const [dx, dy] of touch ? FINGER : EXACT) {
      // Pixels -> the -1..1 coordinates that three.js expects, with y pointing up.
      this.ndc.set(((x + dx) / this.surface.clientWidth) * 2 - 1, 1 - ((y + dy) / this.surface.clientHeight) * 2);
      const object = this.#castRay();
      if (object) return object;
    }
    return null;
  }

  #castRay() {
    this.raycaster.setFromCamera(this.ndc, this.camera);
    // Hits come sorted, nearest first.
    for (const { object } of this.raycaster.intersectObject(this.root, true)) {
      if (!isShown(object) || object.isSprite || object.material.opacity < FADED_OPACITY) continue; // smoke, glow, faded walls
      const target = findInteractive(object);
      if (target) return target;
      if (!object.material.transparent) return null; // something solid is in the way
    }
    return null;
  }

  #hover(object) {
    if (object === this.hovered) return;
    this.#setHighlight(this.hovered, false);
    this.hovered = object;
    this.#setHighlight(object, true);
    this.onHover(object ? object.userData.id : null);
  }

  #setHighlight(object, visible) {
    if (!object) return;
    if (!this.highlights.has(object)) this.highlights.set(object, this.#createHighlight(object));
    for (const overlay of this.highlights.get(object)) overlay.visible = visible;
  }

  // Lays a glowing copy over every mesh of the object. Geometry is shared, not duplicated.
  #createHighlight(object) {
    const meshes = [];
    object.traverse((child) => child.isMesh && !child.userData.hitArea && meshes.push(child));
    return meshes.map((mesh) => {
      const overlay = new THREE.Mesh(mesh.geometry, this.glow);
      overlay.raycast = () => {}; // the ray must only hit the real object
      mesh.add(overlay);
      return overlay;
    });
  }
}

// The raycaster also reports hidden objects, such as an item that was already picked up.
function isShown(object) {
  for (let node = object; node; node = node.parent) {
    if (!node.visible) return false;
  }
  return true;
}

// The ray hits a single mesh, such as a book cover; the mark sits on the group above it.
function findInteractive(object) {
  for (let node = object; node; node = node.parent) {
    if (node.userData.interactive) return node;
  }
  return null;
}
