// Assembles the bedroom: places every object, and describes to the rest of the
// game what is solid (`colliders`) and where the usable things are (`anchors`).
import * as THREE from 'three';
import { PLAYER, ROOM, WINDOW } from '../config.js';
import { bake } from '../utils/bake.js';
import { disposeObject } from '../utils/dispose.js';
import { createRoomShell, placeOnWall } from './RoomShell.js';
import { createLighting } from './Lighting.js';
import * as furniture from './furniture.js';
import * as props from './props.js';

const BACK = -ROOM.depth / 2;
const LEFT = -ROOM.width / 2;
const TABLE_TOP = 0.78;
const SHELF_TOP = 1.643;
// A tube light blinks before it stays on: seconds after the power returns when it switches.
const TUBE_BLINKS = [0.12, 0.45, 0.58, 0.95];
const PHONE_LIGHT = { hidden: 0.4, visible: 0.5, taken: 0 }; // a little leaks out from under the books

export class Bedroom {
  /** @param {{ moonShadow: number, candleShadow: boolean }} quality */
  constructor(quality) {
    this.object = new THREE.Group();
    this.object.name = 'bedroom';

    /** Solid furniture as floor rectangles: { minX, maxX, minZ, maxZ } */
    this.colliders = [];
    /** World positions of interactable objects. */
    this.anchors = {};
    /** Objects the player can carry away: id -> object. */
    this.items = new Map();
    /** Pictures the player can look at up close: id -> canvas. */
    this.pictures = {};

    /** Things the camera may fade when they hide the player (see OcclusionSystem). */
    this.fadeables = [];

    this.candleLit = false;
    this.power = false;
    this.powerSeconds = 0; // since the power came back
    this.lastTime = 0;

    const shell = createRoomShell();
    this.lighting = createLighting(quality.moonShadow);
    this.object.add(shell.object, this.lighting.object);
    this.window = shell.window;
    this.#interactive(this.window.usable, 'window');
    this.#interactive(shell.door, 'door');
    this.anchors.window = new THREE.Vector3(WINDOW.x, 1.5, BACK);
    for (const [wall, object] of Object.entries(shell.walls)) this.fadeables.push({ object, wall, isWall: true });
    this.#placeFurniture();
    this.#placeDecor();
    this.#placeInteractables();
    this.candle.light.castShadow = quality.candleShadow;
    this.object.updateMatrixWorld(true);
    this.#locateObjects();
    // Every model separately, because each one can fade, glow or disappear on its own.
    for (const model of this.object.children) bake(model);
    this.object.updateMatrixWorld(true);
  }

  update(time) {
    this.candle.update(time);
    this.coil.update(time);
    this.window.update(time);
    this.fan.update(time);
    if (this.power) this.powerSeconds += time - this.lastTime;
    this.lastTime = time;
    this.#updateLight();
    this.drawer.update(time);
    this.books.update(time);
    this.backpack.update(time);
    // Closed, the power bank is hidden inside the bag; open, it sticks out at the top.
    this.powerBank.position.y = THREE.MathUtils.lerp(0.2, 0.44, this.backpack.amount);
  }

  /** The look for the start screen: everything untouched, with the candle on for the mood. */
  reset() {
    this.#setCandle(true);
    this.power = false;
    this.fan.setOn(false, true);
    this.drawer.setOpen(false, true);
    this.books.setMoved(false, true);
    this.backpack.setOpen(false, true);
    this.window.setOpen(false, true);
    this.coil.setLit(false);
    this.phone.light.intensity = PHONE_LIGHT.hidden;
    this.fanSwitch.setOn(true);
  }

  /** Makes the room match the progress flags in the game state. */
  showProgress(flags) {
    this.#setCandle(flags.candleLit);
    if (flags.powerBack && !this.power) this.powerSeconds = 0;
    this.power = flags.powerBack;
    this.fan.setOn(flags.powerBack);
    this.drawer.setOpen(flags.drawerUnlocked);
    this.books.setMoved(flags.booksMoved);
    this.backpack.setOpen(flags.backpackOpen);
    this.window.setOpen(flags.windowOpen);
    this.coil.setLit(flags.coilLit);
    const phone = flags.phoneFound ? 'taken' : flags.booksMoved ? 'visible' : 'hidden';
    this.phone.light.intensity = PHONE_LIGHT[phone];
  }

  /** Writes this round's lock codes on the exam routine. */
  showCodes(codes) {
    this.routine.setCodes(codes);
  }

  /** Hides the items the player has picked up and shows the others. */
  setCollected(ids) {
    for (const [id, object] of this.items) object.visible = !ids.includes(id);
  }

  dispose() {
    disposeObject(this.object);
  }

  /** Where each interactive object is, by id, for the E key. */
  #locateObjects() {
    this.positions = {};
    this.object.traverse((object) => {
      if (!object.userData.interactive) return;
      this.positions[object.userData.id] = new THREE.Box3().setFromObject(object).getCenter(new THREE.Vector3());
    });
  }

  #setCandle(lit) {
    this.candleLit = lit;
    this.candle.setLit(lit);
  }

  #updateLight() {
    // Passing an odd number of blink times means the tube is in one of its dark moments.
    const switches = TUBE_BLINKS.filter((moment) => this.powerSeconds >= moment).length;
    const tubeOn = this.power && switches % 2 === 0;
    this.tube.setOn(tubeOn);
    this.lighting.setLevel(tubeOn ? 'power' : this.candleLit ? 'candle' : 'dark');
  }

  #place(object, x, y, z, rotationY = 0) {
    object.position.set(x, y, z);
    object.rotation.y = rotationY;
    this.object.add(object);
    return object;
  }

  /** Like #place, for large pieces that can block the camera's view. */
  #placeFadeable(object, x, y, z, rotationY = 0) {
    this.fadeables.push({ object });
    return this.#place(object, x, y, z, rotationY);
  }

  #hang(object, wall, along, y) {
    this.fadeables.push({ object, wall });
    this.object.add(placeOnWall(object, wall, along, y));
    return object;
  }

  /** Marks an object so PointerPicker can highlight it. Names are in data/puzzles.js. */
  #interactive(object, id) {
    object.userData.interactive = true;
    object.userData.id = id;
    return object;
  }

  #solid(x, z, width, depth) {
    const rect = { minX: x - width / 2, maxX: x + width / 2, minZ: z - depth / 2, maxZ: z + depth / 2 };

    // Close any gap to a wall that the player is too wide for, so nobody gets wedged in it.
    const gap = PLAYER.radius * 2;
    if (rect.minX - LEFT < gap) rect.minX = LEFT;
    if (-LEFT - rect.maxX < gap) rect.maxX = -LEFT;
    if (rect.minZ - BACK < gap) rect.minZ = BACK;
    if (-BACK - rect.maxZ < gap) rect.maxZ = -BACK;
    this.colliders.push(rect);
  }

  #placeFurniture() {
    const bed = furniture.createBed();
    this.#interactive(this.#placeFadeable(bed.object, LEFT + 0.62, 0, BACK + 1.13), 'bed');
    this.#interactive(bed.pillow, 'pillow');
    this.#interactive(bed.trunk, 'trunk');
    this.#solid(LEFT + 0.62, BACK + 1.13, 1.17, 2.2);

    const table = this.#placeFadeable(furniture.createStudyTable(), 1.95, 0, BACK + 0.4);
    this.drawer = furniture.createDeskDrawer();
    this.drawer.object.position.set(0.08, 0.64, 0.325); // on the table's front edge
    table.add(this.#interactive(this.drawer.object, 'desk-drawer')); // so it fades with the table
    this.#solid(1.95, BACK + 0.4, 1.5, 0.74);

    this.#interactive(this.#placeFadeable(furniture.createChair(), 2.35, 0, -1.2, 0.35), 'chair');
    this.#solid(2.35, -1.2, 0.46, 0.46);

    this.#placeFadeable(furniture.createStool('#2f8f88'), -1.33, 0, BACK + 0.32);
    this.#solid(-1.33, BACK + 0.32, 0.36, 0.36);

    this.#placeFadeable(furniture.createStool('#f0a52e'), 2.4, 0, 0.75);
    this.#solid(2.4, 0.75, 0.36, 0.36);

    this.fan = furniture.createCeilingFan();
    this.#interactive(this.#placeFadeable(this.fan.object, 0, ROOM.height - 0.5, 0), 'ceiling-fan');
  }

  #placeDecor() {
    this.#interactive(this.#hang(furniture.createWallShelf(), 'back', 1.95, 1.62), 'wall-shelf');
    this.#interactive(this.#hang(furniture.createWallHook(), 'left', 0.35, 1.75), 'gamcha');

    this.#place(props.createFloorMat(), 0.55, 0, 0.45);
    this.books = props.createDeskBooks();
    this.#interactive(this.#place(this.books.object, 2.33, TABLE_TOP, BACK + 0.3), 'desk-books');
    this.#interactive(this.#place(props.createOpenNotebook(), 1.98, TABLE_TOP, BACK + 0.48, -0.12), 'notebook');
    this.#interactive(this.#place(props.createTeaCup(), 1.58, TABLE_TOP, BACK + 0.5, 0.6), 'tea-cup');
    this.#interactive(this.#place(props.createRadio(), -0.48, 1.005, BACK + 0.13, 0.15), 'radio');
    this.#interactive(this.#place(props.createMuriTin(), LEFT + 0.3, 0, 0.12), 'muri-tin');
    this.#solid(LEFT + 0.3, 0.12, 0.28, 0.28);
    this.#interactive(this.#place(props.createWaterBottle(), 1.36, TABLE_TOP, BACK + 0.22), 'water-bottle');
    this.#interactive(this.#place(props.createHandFan(), 2.4, 0.47, 0.75, 2.5), 'hand-fan');
    this.#interactive(this.#place(props.createPottedPlant(), 0.52, 1.0, BACK + 0.1), 'plant');

    const bat = this.#place(props.createCricketBat(), 2.86, 0.02, BACK + 0.24);
    bat.rotation.x = -0.18;
    this.#interactive(bat, 'cricket-bat');

    this.#interactive(this.#place(props.createFootball(), 2.55, 0, 2.05, 0.5), 'football');
    this.#solid(2.55, 2.05, 0.2, 0.2);

    this.#interactive(this.#hang(props.createPoster(), 'left', -0.75, 1.75), 'cricket-poster');
    this.#interactive(this.#hang(props.createCalendar(), 'left', -1.7, 1.82), 'calendar');
    this.#interactive(this.#hang(props.createWallClock(), 'back', -1.45, 2.1), 'wall-clock');
    this.tube = props.createTubeLight();
    this.#interactive(this.#hang(this.tube.object, 'right', 0.2, 2.35), 'tube-light');
    this.routine = props.createExamRoutine();
    this.#interactive(this.#hang(this.routine.object, 'right', -1.1, 1.6), 'exam-routine');
    this.anchors.examRoutine = this.routine.object.position.clone();
    this.pictures['exam-routine'] = this.routine.picture;

    this.coil = props.createMosquitoCoil();
    this.coil.object.scale.setScalar(0.62);
    this.#interactive(this.#place(this.coil.object, 2.08, SHELF_TOP, BACK + 0.12), 'mosquito-coil');
    this.anchors.coil = this.coil.object.position.clone();
  }

  #placeInteractables() {
    // Under the books, turned sideways so that only the charger cable sticks out.
    this.phone = props.createPhone();
    this.#carryable(this.#place(this.phone.object, 2.33, TABLE_TOP, BACK + 0.3, Math.PI / 2), 'phone');
    this.#place(this.phone.light, 2.33, TABLE_TOP + 0.25, BACK + 0.3);
    this.phone.light.intensity = PHONE_LIGHT.hidden;

    // Against the right wall, between the chair and the stool.
    this.backpack = props.createBackpack();
    this.#interactive(this.#place(this.backpack.object, 2.7, 0, 0.1, -1.2), 'backpack');
    this.#solid(2.7, 0.1, 0.32, 0.38);
    this.powerBank = props.createPowerBank();
    this.#carryable(this.#place(this.powerBank, 2.7, 0.2, 0.1, -1.2), 'power-bank');
    this.anchors.backpack = new THREE.Vector3(2.7, 0.5, 0.1);

    // In the trophy at the right end of the shelf.
    this.#carryable(this.#place(props.createScrewdriver(), 2.31, SHELF_TOP + 0.24, BACK + 0.12), 'screwdriver');
    this.anchors.screwdriver = new THREE.Vector3(2.25, 1.95, BACK + 0.35);

    this.candle = props.createCandle();
    this.#interactive(this.#place(this.candle.object, -1.33, 0.465, BACK + 0.32), 'candle');

    this.fanSwitch = props.createFanSwitch();
    this.#interactive(this.#hang(this.fanSwitch.object, 'left', 0.85, 1.3), 'fan-switch');

    this.anchors.phone = this.phone.object.position.clone();
    this.anchors.books = this.books.object.position.clone();
    this.anchors.candle = this.candle.object.position.clone().add(new THREE.Vector3(0, 0.3, 0));
    this.anchors.fanSwitch = this.fanSwitch.object.position.clone();
    this.anchors.drawer = new THREE.Vector3(2.03, 0.7, BACK + 0.75);
  }

  /**
   * An interactive object lying in the room that can go into the inventory. Its id must be
   * in ITEMS.
   */
  #carryable(object, id) {
    this.items.set(id, this.#interactive(object, id));
  }
}
