// Floor, ceiling, four walls, window and door: everything that belongs to the building.
// Each wall is its own group, so the camera system can fade one without the others.
import * as THREE from 'three';
import { ROOM, WINDOW } from '../config.js';
import { keepSeparate } from '../utils/bake.js';
import { box, cylinder, group, hitArea, material, mesh } from '../utils/build.js';
import { floorTexture, nightViewTexture, wallTexture } from './textures.js';

const HALF_W = ROOM.width / 2;
const HALF_D = ROOM.depth / 2;
const T = ROOM.wallThickness;

// Surfaces run on past the corners. It cannot be seen from inside, but when the camera
// backs through a faded wall it still sees plaster beside it instead of empty space.
const OVERRUN = 1.3;
const OVERRUN_BACK = 0.5; // shorter, to stay out of the window's view
const LONG_X = ROOM.width + OVERRUN * 2;
const LONG_Z = ROOM.depth + OVERRUN + OVERRUN_BACK;
const MID_Z = (OVERRUN - OVERRUN_BACK) / 2;

/** @returns {{ object: THREE.Group, walls: Record<'back'|'left'|'right'|'front', THREE.Group>, window: object, door: THREE.Group, floorTexture: THREE.Texture }} */
export function createRoomShell() {
  const plaster = wallTexture();
  const floor = createFloor();
  const window = createWindow();
  const door = createDoor();
  const walls = {
    back: group(createBackWall(plaster), createWallTrim('back', plaster), window.object),
    left: group(createSideWall('left', plaster), createWallTrim('left', plaster), door),
    right: group(createSideWall('right', plaster), createWallTrim('right', plaster)),
    front: group(createSideWall('front', plaster), createWallTrim('front', plaster)),
  };
  Object.values(walls).forEach(keepSeparate); // they fade one by one
  for (const [side, wall] of Object.entries(walls)) spreadPlaster(wall, side, plaster);
  const object = group(floor.object, createCeiling(), createNightView(), createMoonBlind(), ...Object.values(walls));
  object.name = 'room-shell';
  return { object, walls, window, door, floorTexture: floor.texture };
}

function createFloor() {
  const slab = box([LONG_X, 0.24, LONG_Z], material('#5a3030'), [0, -0.13, MID_Z], { cast: false });
  const texture = floorTexture();
  const surface = mesh(
    new THREE.PlaneGeometry(ROOM.width, ROOM.depth),
    new THREE.MeshLambertMaterial({ map: texture }),
    [0, 0, 0],
    { cast: false },
  );
  surface.rotation.x = -Math.PI / 2;
  return { object: group(slab, surface), texture };
}

/**
 * Stretches the plaster picture once over each wall, from corner to corner and from floor to
 * ceiling. Parts beyond the corners repeat its dark edge.
 */
function spreadPlaster(wall, side, plaster) {
  const point = new THREE.Vector3();
  const alongX = side === 'back' || side === 'front';
  wall.updateMatrixWorld(true);
  wall.traverse((part) => {
    if (part.material?.map !== plaster) return;
    const { position, uv } = part.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(part.matrixWorld);
      uv.setXY(i, alongX ? point.x / ROOM.width + 0.5 : point.z / ROOM.depth + 0.5, point.y / ROOM.height);
    }
  });
}

const WALL_PAINT = '#8fc4b4';

// Back wall: a real opening for the window so moonlight can pass through it.
function createBackWall(plaster) {
  const outline = new THREE.Shape();
  rectangle(outline, -LONG_X / 2, 0, LONG_X / 2, ROOM.height);
  const opening = new THREE.Path();
  rectangle(opening, WINDOW.x - WINDOW.width / 2, WINDOW.bottom, WINDOW.x + WINDOW.width / 2, WINDOW.top);
  outline.holes.push(opening);
  const geometry = new THREE.ExtrudeGeometry(outline, { depth: T, bevelEnabled: false });
  return mesh(geometry, material(WALL_PAINT, { map: plaster }), [0, 0, -HALF_D - T]);
}

function createSideWall(side, plaster) {
  const paint = material(WALL_PAINT, { map: plaster });
  const y = ROOM.height / 2;
  if (side === 'left') return box([T, ROOM.height, LONG_Z], paint, [-HALF_W - T / 2, y, MID_Z]);
  if (side === 'right') return box([T, ROOM.height, LONG_Z], paint, [HALF_W + T / 2, y, MID_Z]);
  return box([LONG_X, ROOM.height, T], paint, [0, y, HALF_D + T / 2]);
}

// Two-tone paint with a dividing strip, as in most rented rooms.
function createWallTrim(side, map) {
  const alongX = side === 'back' || side === 'front';
  const length = alongX ? LONG_X : LONG_Z;
  const flat = { cast: false };
  const trim = group(
    box([length, 0.86, 0.02], material('#2f7d78', { map }), [0, 0.43, 0.01], flat),
    box([length, 0.035, 0.035], material('#f0dfb8', { map }), [0, 0.875, 0.015], flat),
    box([length, 0.05, 0.03], material('#5b3a2b', { map }), [0, 0.025, 0.025], flat), // skirting
  );
  placeOnWall(trim, side, alongX ? 0 : MID_Z);
  return trim;
}

/** Stands `object` against a wall with its local +z facing into the room. */
export function placeOnWall(object, side, along = 0, y = 0) {
  if (side === 'back') object.position.set(along, y, -HALF_D);
  if (side === 'front') object.position.set(along, y, HALF_D);
  if (side === 'left') object.position.set(-HALF_W, y, along);
  if (side === 'right') object.position.set(HALF_W, y, along);
  object.rotation.y = { back: 0, front: Math.PI, left: Math.PI / 2, right: -Math.PI / 2 }[side];
  return object;
}

/** Window with two glass panels that swing outward, and curtains that move in the wind. */
function createWindow() {
  const wood = material('#5b3a2b');
  const iron = material('#26323f');
  const cloth = material('#f0a52e', { side: THREE.DoubleSide });
  const { width, bottom, top } = WINDOW;
  const height = top - bottom;
  const middle = (top + bottom) / 2;
  const result = group();
  result.position.set(WINDOW.x, 0, -HALF_D);

  result.add(box([width + 0.2, 0.09, 0.2], wood, [0, top + 0.03, 0]));
  result.add(box([width + 0.3, 0.07, 0.3], wood, [0, bottom - 0.03, 0.05]));
  for (const side of [-1, 1]) result.add(box([0.09, height, 0.2], wood, [side * (width / 2 + 0.03), middle, 0]));

  // Iron security grille. It throws the barred shadow on the floor.
  for (let i = 1; i < 6; i++) {
    result.add(box([0.022, height, 0.022], iron, [-width / 2 + (i * width) / 6, middle, -0.05]));
  }
  for (const y of [bottom + 0.36, top - 0.36]) result.add(box([width, 0.022, 0.022], iron, [0, y, -0.05]));

  // The part the player can use: panels, latch, and an area to tap (the gaps let taps through).
  const panels = [-1, 1].map((side) => createPanel(side, width / 2, height, wood));
  for (const panel of panels) keepSeparate(panel).position.y = middle;
  const latch = box([0.1, 0.2, 0.03], material('#e0b04a'), [width / 2 - 0.03, 0, 0.03], { cast: false });
  panels[0].add(latch); // so it swings away with the left panel
  const usable = group(...panels, hitArea([width, height, 0.02], [0, middle, 0]));
  result.add(usable);

  // Curtains, pushed aside in the hope of a breeze.
  const rod = cylinder(0.018, 0.018, width + 0.8, 6, iron, [0, top + 0.16, 0.12]);
  rod.rotation.z = Math.PI / 2;
  result.add(rod);
  const curtains = [-1, 1].map((side) =>
    mesh(pleatedCloth(0.32, height + 0.42), cloth, [side * (width / 2 + 0.17), middle - 0.05, 0.12]),
  );
  result.add(...curtains.map(keepSeparate));

  const SPEED = 2.5;
  let open = false;
  let amount = 0; // 0 = closed, 1 = open
  let lastTime = 0;
  let wasOpen = null; // amount in the last frame that moved anything
  return {
    object: result,
    usable,
    /** `instantly` skips the animation, for a new round. */
    setOpen(value, instantly = false) {
      open = value;
      if (instantly) amount = open ? 1 : 0;
    },
    update(time) {
      amount += ((open ? 1 : 0) - amount) * (1 - Math.exp(-SPEED * (time - lastTime)));
      lastTime = time;
      if (amount < 0.001 && wasOpen === 0) return; // closed and still: nothing to do
      wasOpen = amount < 0.001 ? 0 : amount;
      panels.forEach((panel, index) => (panel.rotation.y = (index ? -1 : 1) * 1.5 * wasOpen));
      curtains.forEach((curtain, index) => blowCurtain(curtain.geometry, time + index * 0.7, wasOpen));
    },
  };
}

/** Half of the window, hinged at the outer edge. side -1 is left, 1 is right. */
function createPanel(side, width, height, wood) {
  const glass = material('#9cc4ff', { transparent: true, opacity: 0.22, depthWrite: false });
  glass.userData.opacity = 0.22;
  const flat = { cast: false, receive: false };
  const centre = -side * (width / 2); // from the hinge toward the middle of the window
  const panel = group(box([width - 0.06, height - 0.06, 0.008], glass, [centre, 0, 0], flat));
  for (const y of [-1, 1]) panel.add(box([width, 0.05, 0.035], wood, [centre, y * (height / 2 - 0.025), 0], flat));
  for (const x of [0.025, width - 0.025]) panel.add(box([0.05, height, 0.035], wood, [-side * x, 0, 0], flat));
  panel.position.set(side * width, 0, -0.1); // outside the grille, so it can swing out
  return panel;
}

// Pushes the cloth into the room: nothing at the rod, most at the hem.
function blowCurtain(geometry, time, wind) {
  const { position } = geometry.attributes;
  const { restZ, height } = geometry.userData;
  for (let i = 0; i < position.count; i++) {
    const down = 0.5 - position.getY(i) / height; // 0 at the top, 1 at the bottom
    const gust = 0.16 + Math.sin(time * 1.3) * 0.07 + Math.sin(time * 3.4 - down * 4 + (i % 9) * 0.3) * 0.05;
    position.setZ(i, restZ[i] + wind * down * down * gust * 1.6);
  }
  position.needsUpdate = true;
}

function createDoor() {
  const wood = material('#7a4a2e');
  const panel = material('#8f5a37');
  const frame = material('#4b2d20');
  const brass = material('#e0b04a');
  const result = group();
  result.position.set(-HALF_W, 0, 1.55);
  result.rotation.y = Math.PI / 2; // local +z faces into the room

  result.add(box([1.06, 2.16, 0.06], frame, [0, 1.08, 0.03]));
  result.add(box([0.9, 2.06, 0.06], wood, [0, 1.03, 0.06]));
  for (const [y, height] of [[1.55, 0.7], [0.55, 0.75]]) {
    for (const x of [-0.21, 0.21]) result.add(box([0.32, height, 0.03], panel, [x, y, 0.1]));
  }
  result.add(mesh(new THREE.SphereGeometry(0.04, 8, 6), brass, [0.38, 1.02, 0.13]));
  result.add(box([0.05, 0.16, 0.03], brass, [0.38, 1.78, 0.1])); // tower bolt
  return result;
}

function createCeiling() {
  // Also keeps the moon out: its light may only enter through the window.
  return box([LONG_X, 0.12, LONG_Z], material('#cfd6cf'), [0, ROOM.height + 0.06, MID_Z]);
}

// Invisible, but casts a shadow: stops the moon from lighting the wall overrun
// outside the left wall, which shows when the camera looks through that wall.
function createMoonBlind() {
  const invisible = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  return box([0.1, ROOM.height, LONG_Z], invisible, [-LONG_X / 2, ROOM.height / 2, MID_Z], { receive: false });
}

// Neighbourhood well outside the window, so it shifts naturally as the camera moves.
function createNightView() {
  return mesh(
    new THREE.PlaneGeometry(22, 11),
    new THREE.MeshBasicMaterial({ map: nightViewTexture() }),
    [0, 1.2, -HALF_D - 5.5],
    { cast: false, receive: false },
  );
}

function rectangle(path, x1, y1, x2, y2) {
  path.moveTo(x1, y1);
  path.lineTo(x2, y1);
  path.lineTo(x2, y2);
  path.lineTo(x1, y2);
  path.closePath();
}

function pleatedCloth(width, height) {
  const geometry = new THREE.PlaneGeometry(width, height, 8, 5);
  const positions = geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) positions.setZ(i, (i % 9) % 2 ? 0.035 : -0.035);
  geometry.computeVertexNormals();
  geometry.userData.restZ = Array.from({ length: positions.count }, (_, i) => positions.getZ(i));
  geometry.userData.height = height;
  return geometry;
}
