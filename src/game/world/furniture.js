// Large pieces. Each function returns a group whose origin sits on the floor.
import * as THREE from 'three';
import { box, cylinder, group, material, mesh } from '../utils/build.js';
import { gamchaTexture, kanthaTexture } from './textures.js';

export function createBed() {
  const wood = material('#6b3f28');
  const sheet = material('#e8e0cc');
  const cover = new THREE.MeshLambertMaterial({ map: kanthaTexture() });
  const pillow = material('#f5c451');
  const bed = group();

  bed.add(box([1.15, 0.12, 2.1], wood, [0, 0.3, 0]));
  bed.add(box([1.15, 0.85, 0.08], wood, [0, 0.5, -1.05]));
  bed.add(box([1.15, 0.5, 0.08], wood, [0, 0.32, 1.05]));
  for (const x of [-0.5, 0.5]) for (const z of [-0.95, 0.95]) bed.add(box([0.09, 0.3, 0.09], wood, [x, 0.15, z]));
  bed.add(box([1.06, 0.18, 2.0], sheet, [0, 0.44, 0]));
  bed.add(box([1.12, 0.06, 1.28], cover, [0, 0.535, 0.34]));

  const cushion = box([0.74, 0.14, 0.4], pillow, [0, 0.6, -0.72]);
  cushion.rotation.x = 0.16;
  const pillowObject = group(cushion);

  // Tin trunk stored underneath.
  const trunk = group(
    box([0.62, 0.2, 0.5], material('#2b6f8f'), [0.2, 0.11, 0.35], { cast: false }),
    box([0.05, 0.06, 0.02], material('#f0b429'), [0.2, 0.15, 0.605], { cast: false }),
  );
  bed.add(pillowObject, trunk);
  return { object: bed, pillow: pillowObject, trunk };
}

export function createStudyTable() {
  const top = material('#a86d3f');
  const leg = material('#6b3f28');
  const table = group();
  table.add(box([1.5, 0.06, 0.72], top, [0, 0.75, 0]));
  table.add(box([1.36, 0.12, 0.04], leg, [0, 0.66, 0.3]));
  for (const x of [-0.68, 0.68]) for (const z of [-0.29, 0.29]) table.add(box([0.07, 0.72, 0.07], leg, [x, 0.36, z]));
  return table;
}

/** Drawer with a code lock on its front. Goes inside the study table, facing +z. */
export function createDeskDrawer() {
  const wood = material('#8a5630');
  const inside = material('#d9b98a');
  const object = group(
    box([0.5, 0.15, 0.03], wood, [0, 0, 0.015]),
    box([0.46, 0.01, 0.3], inside, [0, -0.06, -0.15], { cast: false }),
    box([0.01, 0.1, 0.3], inside, [-0.225, -0.01, -0.15], { cast: false }),
    box([0.01, 0.1, 0.3], inside, [0.225, -0.01, -0.15], { cast: false }),
    box([0.15, 0.07, 0.025], material('#f0b429'), [0, 0, 0.04], { cast: false }),
  );
  const dial = material('#23283a');
  for (const x of [-0.045, 0, 0.045]) object.add(box([0.034, 0.048, 0.012], dial, [x, 0, 0.052], { cast: false }));

  const SLIDE = 0.2; // metres
  const SPEED = 7;
  let closedAt = null;
  let open = false;
  let amount = 0; // 0 = closed, 1 = open
  let lastTime = 0;

  return {
    object,
    /** `instantly` skips the sliding, for a new round. */
    setOpen(value, instantly = false) {
      open = value;
      if (instantly) amount = open ? 1 : 0;
    },
    update(time) {
      closedAt ??= object.position.z;
      amount += ((open ? 1 : 0) - amount) * (1 - Math.exp(-SPEED * (time - lastTime)));
      lastTime = time;
      object.position.z = closedAt + amount * SLIDE;
    },
  };
}

export function createChair() {
  const plastic = material('#c8323f');
  const chair = group();
  chair.add(box([0.42, 0.05, 0.42], plastic, [0, 0.44, 0]));
  for (const x of [-0.17, 0.17]) {
    for (const z of [-0.17, 0.17]) chair.add(box([0.05, 0.44, 0.05], plastic, [x, 0.22, z]));
    chair.add(box([0.05, 0.46, 0.04], plastic, [x, 0.69, 0.19]));
  }
  for (const y of [0.64, 0.76, 0.88]) chair.add(box([0.38, 0.07, 0.03], plastic, [0, y, 0.19]));
  return chair;
}

export function createStool(color) {
  const plastic = material(color);
  const stool = group(cylinder(0.17, 0.19, 0.05, 10, plastic, [0, 0.44, 0]));
  for (let i = 0; i < 4; i++) {
    const angle = Math.PI / 4 + (i * Math.PI) / 2;
    const leg = box([0.05, 0.44, 0.05], plastic, [Math.cos(angle) * 0.16, 0.21, Math.sin(angle) * 0.16]);
    leg.rotation.y = -angle;
    stool.add(leg);
  }
  return stool;
}

export function createCeilingFan() {
  const metal = material('#d9dfe2');
  const blade = material('#b98a5a');
  const fan = group();
  fan.add(cylinder(0.025, 0.025, 0.42, 6, metal, [0, 0.27, 0]));
  fan.add(cylinder(0.05, 0.09, 0.08, 8, metal, [0, 0.46, 0]));
  fan.add(cylinder(0.15, 0.12, 0.12, 12, metal, [0, 0, 0]));
  for (let i = 0; i < 3; i++) {
    const arm = group(
      box([0.16, 0.015, 0.05], metal, [0.2, 0, 0]),
      box([0.56, 0.015, 0.14], blade, [0.54, 0, 0]),
    );
    arm.children[1].rotation.x = 0.18;
    arm.rotation.y = 0.35 + (i * Math.PI * 2) / 3;
    fan.add(arm);
  }

  const FULL_SPEED = 9; // radians per second
  let on = false;
  let speed = 0;
  let lastTime = 0;
  return {
    object: fan,
    /** `instantly` skips slowing down, for a new round. */
    setOn(value, instantly = false) {
      on = value;
      if (instantly) speed = on ? FULL_SPEED : 0;
    },
    update(time) {
      const delta = time - lastTime;
      lastTime = time;
      speed += ((on ? FULL_SPEED : 0) - speed) * (1 - Math.exp(-0.8 * delta)); // heavy, so slow to start
      fan.rotation.y += speed * delta;
    },
  };
}

export function createWallShelf() {
  const wood = material('#6b3f28');
  const shelf = group(box([1.1, 0.045, 0.24], wood, [0, 0, 0.12]));
  for (const x of [-0.42, 0.42]) shelf.add(box([0.04, 0.16, 0.18], wood, [x, -0.09, 0.09]));

  const colours = ['#d8344a', '#f0a52e', '#2f8f88', '#3d63ae', '#e9dfc4', '#8d3b72', '#4c9a55'];
  let x = -0.48;
  for (let i = 0; i < 7; i++) {
    const width = 0.045 + (i % 3) * 0.013;
    const height = 0.22 + ((i * 5) % 4) * 0.025;
    shelf.add(box([width, height, 0.17], material(colours[i % colours.length]), [x + width / 2, height / 2 + 0.022, 0.12]));
    x += width + 0.006;
  }

  const trophy = material('#f0b429');
  shelf.add(cylinder(0.05, 0.06, 0.05, 8, material('#33231f'), [0.36, 0.047, 0.12]));
  shelf.add(cylinder(0.02, 0.02, 0.08, 6, trophy, [0.36, 0.11, 0.12]));
  shelf.add(cylinder(0.075, 0.03, 0.12, 8, trophy, [0.36, 0.2, 0.12]));
  return shelf;
}

export function createWallHook() {
  const cloth = new THREE.MeshLambertMaterial({ map: gamchaTexture() });
  const wood = material('#4b2d20');
  const result = group(box([0.6, 0.07, 0.03], wood, [0, 0, 0.015]));
  for (const x of [-0.2, 0.02, 0.22]) result.add(box([0.02, 0.05, 0.08], wood, [x, 0, 0.05]));
  result.add(mesh(new THREE.BoxGeometry(0.24, 0.72, 0.05), cloth, [-0.18, -0.36, 0.06]));
  return result;
}
