// Small objects, including the three the player can use.
import * as THREE from 'three';
import { keepSeparate } from '../utils/bake.js';
import { box, cylinder, group, hitArea, material, mesh } from '../utils/build.js';
import { calendarTexture, matTexture, phoneScreenTexture, posterTexture, routineTexture, softDotTexture } from './textures.js';

const NO_CAST = { cast: false };

/** The light is separate from the object, so that hiding the phone does not hide the light:
 *  a change in the number of lights makes three.js rebuild every shader, which stutters. */
export function createPhone() {
  const phone = group(box([0.12, 0.014, 0.23], material('#15181f'), [0, 0.008, 0], NO_CAST));
  const screen = mesh(
    new THREE.PlaneGeometry(0.105, 0.21),
    new THREE.MeshBasicMaterial({ map: phoneScreenTexture(), toneMapped: false }),
    [0, 0.017, 0],
    { cast: false, receive: false },
  );
  screen.rotation.x = -Math.PI / 2;
  phone.add(screen);

  const light = new THREE.PointLight('#6db8ff', 0, 1.6, 2);

  // A dead charger lead, trailing off the back of the table.
  const cable = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.01, -0.12),
    new THREE.Vector3(0.05, 0.01, -0.24),
    new THREE.Vector3(-0.08, 0.01, -0.36),
    new THREE.Vector3(-0.05, 0.01, -0.46),
  ]);
  phone.add(mesh(new THREE.TubeGeometry(cable, 12, 0.006, 4), material('#e8e8e8'), [0, 0, 0], NO_CAST));
  return { object: phone, light };
}

const GLOW_SIZE = 1.15; // metres; large and faint looks softer than small and bright

/** Candle with a flickering warm light. `setLit` turns flame, glow and light on or off. */
export function createCandle() {
  const wax = material('#fff0cf', { emissive: '#ff9a3c', emissiveIntensity: 0.25 });
  const object = group(
    cylinder(0.1, 0.08, 0.02, 12, material('#b9c3c9'), [0, 0.01, 0], NO_CAST),
    cylinder(0.034, 0.038, 0.2, 10, wax, [0, 0.12, 0], NO_CAST),
    cylinder(0.004, 0.004, 0.03, 4, material('#221a1a'), [0, 0.235, 0], NO_CAST),
  );

  const flame = mesh(
    new THREE.SphereGeometry(0.024, 8, 8),
    new THREE.MeshBasicMaterial({ color: '#ffd27a', toneMapped: false }),
    [0, 0.275, 0],
    { cast: false, receive: false },
  );
  flame.scale.y = 1.9;

  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: softDotTexture(),
      color: '#ff9a3c',
      opacity: 0.42,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  glow.position.y = 0.28;
  glow.scale.setScalar(GLOW_SIZE);

  const light = new THREE.PointLight('#ff9d4a', 0, 9, 1.6);
  light.position.set(0.06, 0.42, 0.14); // a little forward so the wall does not burn out
  light.castShadow = true;
  light.shadow.mapSize.set(512, 512);
  light.shadow.camera.near = 0.08;
  light.shadow.camera.far = 9;
  light.shadow.bias = -0.004;
  light.shadow.normalBias = 0.03;
  light.shadow.radius = 4;

  object.add(flame, glow, light);

  const BASE_INTENSITY = 8.5;
  let lit = true;

  return {
    object,
    light,
    get lit() {
      return lit;
    },
    setLit(value) {
      lit = value;
      flame.visible = glow.visible = value;
      wax.emissiveIntensity = value ? 0.25 : 0;
      // Intensity 0 rather than visible=false: hiding a light recompiles every shader.
      if (!value) light.intensity = 0;
    },
    update(time) {
      if (!lit) return;
      const flicker = Math.sin(time * 9.1) * 0.04 + Math.sin(time * 15.7 + 1.3) * 0.03 + Math.sin(time * 3.3) * 0.03;
      light.intensity = BASE_INTENSITY * (1 + flicker);
      flame.scale.set(1 - flicker, 1.9 + flicker * 3, 1 - flicker);
      glow.scale.setScalar(GLOW_SIZE + flicker * 0.6);
    },
  };
}

class SpiralCurve extends THREE.Curve {
  getPoint(t, target = new THREE.Vector3()) {
    const angle = t * Math.PI * 2 * 3.2;
    const radius = 0.02 + t * 0.12;
    return target.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
  }
}

/** Mosquito coil leaning on its stand. `setLit` turns the ember and the smoke on or off. */
export function createMosquitoCoil() {
  const tilted = group(
    cylinder(0.19, 0.15, 0.025, 14, material('#aeb8bd'), [0, 0.013, 0], NO_CAST),
    mesh(new THREE.TubeGeometry(new SpiralCurve(), 72, 0.011, 4), material('#3f8a4d'), [0, 0.055, 0], NO_CAST),
  );
  tilted.position.y = 0.17;
  tilted.rotation.x = 1.05; // face the room, or it would be a thin line on the shelf
  const ember = mesh(
    new THREE.SphereGeometry(0.02, 6, 6),
    new THREE.MeshBasicMaterial({ color: '#ff5a26', toneMapped: false }),
    new SpiralCurve().getPoint(1).setY(0.055).toArray(),
    { cast: false, receive: false },
  );
  tilted.add(ember);
  tilted.updateMatrix();
  const tip = ember.position.clone().applyMatrix4(tilted.matrix); // where the smoke starts
  const object = group(tilted, hitArea([0.42, 0.4, 0.3], [0, 0.18, 0]));

  let lit = false;
  const smokeTexture = softDotTexture();
  const puffs = Array.from({ length: 9 }, (_, index) => {
    const puff = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: smokeTexture, color: '#c9d8e6', transparent: true, opacity: 0, depthWrite: false }),
    );
    puff.userData.offset = index / 9;
    object.add(puff);
    return puff;
  });

  const setLit = (value) => {
    lit = value;
    ember.visible = value;
    for (const puff of puffs) puff.visible = value;
  };
  setLit(false);

  return {
    object,
    setLit,
    update(time) {
      if (!lit) return;
      for (const puff of puffs) {
        const age = (time * 0.16 + puff.userData.offset) % 1;
        const drift = Math.sin(age * 7 + time * 0.6) * 0.07 * age;
        puff.position.set(tip.x + drift, tip.y + age * 1.05, tip.z + drift * 0.6);
        puff.scale.setScalar(0.05 + age * 0.2);
        puff.material.opacity = Math.sin(age * Math.PI) * 0.2;
      }
    },
  };
}

/** Switchboard. The rocker really moves; the electricity really does not come back. */
export function createFanSwitch() {
  const object = group(
    box([0.26, 0.2, 0.03], material('#f3ead6'), [0, 0, 0.015], NO_CAST),
    box([0.05, 0.05, 0.02], material('#3b3340'), [-0.075, 0, 0.035], NO_CAST),
  );
  const rocker = box([0.05, 0.09, 0.03], material('#ffffff'), [0.05, 0, 0.038], NO_CAST);
  object.add(keepSeparate(rocker));

  const setOn = (on) => {
    rocker.rotation.x = on ? 0.35 : -0.35;
  };
  setOn(true);
  return { object, setOn };
}

export function createWaterBottle() {
  return group(
    cylinder(0.05, 0.05, 0.2, 10, material('#6fc3e8', { transparent: true, opacity: 0.6 }), [0, 0.1, 0]),
    cylinder(0.046, 0.046, 0.1, 10, material('#2f8fc9'), [0, 0.052, 0], NO_CAST),
    cylinder(0.022, 0.05, 0.05, 10, material('#6fc3e8', { transparent: true, opacity: 0.6 }), [0, 0.225, 0], NO_CAST),
    cylinder(0.026, 0.026, 0.035, 8, material('#2456a6'), [0, 0.262, 0], NO_CAST),
  );
}

/** Screwdriver standing in the trophy on the shelf; only the handle shows. */
export function createScrewdriver() {
  const orange = material('#ff7a2f', { emissive: '#ff7a2f', emissiveIntensity: 0.15 });
  const handle = group(
    cylinder(0.026, 0.022, 0.13, 6, orange, [0, 0.1, 0], NO_CAST),
    cylinder(0.008, 0.008, 0.06, 5, material('#c9d2dc'), [0, 0.01, 0], NO_CAST),
  );
  handle.rotation.z = -0.25;
  return group(handle, hitArea([0.2, 0.42, 0.2], [0, -0.03, 0]));
}

/** মুড়ির টিন: every home has one. */
export function createMuriTin() {
  return group(
    cylinder(0.13, 0.13, 0.26, 12, material('#c9d2dc'), [0, 0.13, 0]),
    cylinder(0.132, 0.132, 0.09, 12, material('#d8344a'), [0, 0.13, 0], NO_CAST), // paper label
    cylinder(0.136, 0.136, 0.04, 12, material('#f0a52e'), [0, 0.28, 0]),
    cylinder(0.025, 0.025, 0.025, 6, material('#7a4a2e'), [0, 0.31, 0], NO_CAST),
  );
}

export function createTeaCup() {
  const cup = group(
    cylinder(0.065, 0.05, 0.012, 10, material('#f7efda'), [0, 0.006, 0], NO_CAST), // saucer
    cylinder(0.04, 0.028, 0.06, 10, material('#f7efda'), [0, 0.042, 0], NO_CAST),
    cylinder(0.034, 0.034, 0.003, 10, material('#7a3b1a'), [0, 0.072, 0], NO_CAST), // cold tea
  );
  const handle = mesh(new THREE.TorusGeometry(0.018, 0.005, 5, 8), material('#f7efda'), [0.045, 0.045, 0], NO_CAST);
  return group(cup, handle, hitArea([0.16, 0.13, 0.16], [0, 0.05, 0]));
}

/** Grandfather's radio. Works on batteries nobody sells any more. */
export function createRadio() {
  const radio = group(
    box([0.26, 0.15, 0.08], material('#8a3b2a'), [0, 0.075, 0], NO_CAST),
    box([0.12, 0.1, 0.006], material('#d9b98a'), [-0.055, 0.07, 0.042], NO_CAST), // speaker
    box([0.09, 0.03, 0.006], material('#f7efda'), [0.065, 0.105, 0.042], NO_CAST), // scale
  );
  for (const x of [0.04, 0.09]) radio.add(box([0.026, 0.026, 0.012], material('#23283a'), [x, 0.045, 0.045], NO_CAST));
  const aerial = cylinder(0.004, 0.004, 0.24, 4, material('#c9d2dc'), [0.06, 0.25, 0], NO_CAST);
  aerial.rotation.z = -0.5;
  radio.add(aerial);
  return radio;
}

export function createPowerBank() {
  const mark = material('#fff3d6', { emissive: '#fff3d6', emissiveIntensity: 0.3 });
  return group(
    box([0.12, 0.22, 0.05], material('#35c4b0'), [0, 0, 0], NO_CAST),
    box([0.05, 0.012, 0.02], material('#0a1226'), [0, 0.111, 0], NO_CAST), // socket
    box([0.02, 0.07, 0.006], mark, [0, 0.05, 0.026], NO_CAST),
  );
}

/** School bag with a stuck zip. The origin is on the floor and the front faces +z. */
export function createBackpack() {
  const cloth = material('#3d63ae');
  const dark = material('#26407a');
  const zip = material('#f0b429');
  const object = group(
    box([0.36, 0.38, 0.2], cloth, [0, 0.19, 0]),
    box([0.31, 0.006, 0.15], material('#10182e'), [0, 0.381, 0], NO_CAST), // seen when open
    box([0.27, 0.18, 0.07], dark, [0, 0.12, 0.13]), // front pocket
    box([0.23, 0.012, 0.006], zip, [0, 0.185, 0.167], NO_CAST),
  );
  for (const x of [-0.11, 0.11]) object.add(box([0.05, 0.32, 0.03], dark, [x, 0.2, -0.11], NO_CAST)); // straps

  // Half a cylinder lying on its side makes the rounded top.
  const dome = new THREE.CylinderGeometry(0.1, 0.1, 0.36, 10, 1, false, 0, Math.PI);
  dome.scale(1.4, 1, 1).rotateZ(Math.PI / 2);

  // The lid turns around its back edge, so it hangs from a pivot there.
  const lid = group(
    mesh(dome, cloth, [0, 0, 0.1]),
    box([0.37, 0.014, 0.21], zip, [0, 0.004, 0.1], NO_CAST),
    box([0.022, 0.05, 0.012], zip, [0.09, -0.02, 0.207], NO_CAST), // the stuck puller
    box([0.1, 0.03, 0.025], dark, [0, 0.145, 0.09], NO_CAST), // handle
  );
  lid.position.set(0, 0.38, -0.1);
  object.add(keepSeparate(lid));

  const SPEED = 6;
  let open = false;
  let lastTime = 0;
  const backpack = {
    object,
    amount: 0, // 0 = closed, 1 = open
    /** `instantly` skips the animation, for a new round. */
    setOpen(value, instantly = false) {
      open = value;
      if (instantly) backpack.amount = open ? 1 : 0;
    },
    update(time) {
      backpack.amount += ((open ? 1 : 0) - backpack.amount) * (1 - Math.exp(-SPEED * (time - lastTime)));
      lastTime = time;
      lid.rotation.x = -1.4 * backpack.amount;
    },
  };
  return backpack;
}

/** Pile of books that hops aside, one book after the other. */
export function createDeskBooks() {
  const stack = group();
  const colours = ['#3d63ae', '#d8344a', '#f0a52e', '#2f8f88'];
  let y = 0;
  colours.forEach((colour, index) => {
    const height = 0.035 + (index % 2) * 0.015;
    const book = group(
      box([0.3 - index * 0.015, height, 0.22], material(colour), [0, 0, 0]),
      box([0.29 - index * 0.015, height * 0.7, 0.21], material('#f3ead6'), [0.008, 0, 0.008], NO_CAST),
    );
    book.position.y = y + height / 2;
    book.rotation.y = [0.1, -0.12, 0.2, -0.05][index];
    y += height;
    stack.add(keepSeparate(book));
  });

  const SECONDS = 0.45; // per book
  const DELAY = 0.12; // between books, top one first
  const ASIDE = 0.27; // metres to the right
  const LIFT = 0.016; // the pile lies on the phone until it is moved
  const restY = stack.children.map((book) => book.position.y);
  let moved = false;
  let progress = 0; // seconds into the animation
  let lastTime = 0;

  return {
    object: stack,
    /** `instantly` skips the animation, for a new round. */
    setMoved(value, instantly = false) {
      if (value !== moved || instantly) progress = value && instantly ? Infinity : 0;
      moved = value;
    },
    update(time) {
      if (moved) progress += time - lastTime;
      lastTime = time;
      stack.children.forEach((book, index) => {
        const start = (stack.children.length - 1 - index) * DELAY;
        const amount = THREE.MathUtils.smoothstep(progress, start, start + SECONDS);
        book.position.x = amount * ASIDE;
        book.position.y = restY[index] + LIFT * (1 - amount) + Math.sin(amount * Math.PI) * 0.12;
      });
    },
  };
}

export function createOpenNotebook() {
  const paper = material('#f7efda');
  const ink = material('#6d7fae');
  const notebook = group(box([0.38, 0.012, 0.26], material('#8d3b72'), [0, 0.006, 0], NO_CAST));
  for (const side of [-1, 1]) {
    const page = box([0.17, 0.012, 0.23], paper, [side * 0.088, 0.018, 0], NO_CAST);
    page.rotation.z = side * 0.06;
    notebook.add(page);
  }
  for (let i = 0; i < 5; i++) notebook.add(box([0.12, 0.002, 0.005], ink, [-0.088, 0.027, -0.08 + i * 0.035], NO_CAST));
  return notebook;
}

/** হাতপাখা: the original battery-free fan. */
export function createHandFan() {
  const fan = group(
    cylinder(0.15, 0.15, 0.012, 14, material('#e8c36c'), [0, 0.01, 0], NO_CAST),
    cylinder(0.09, 0.09, 0.014, 14, material('#d8344a'), [0, 0.012, 0], NO_CAST),
    cylinder(0.04, 0.04, 0.016, 10, material('#2f8f88'), [0, 0.014, 0], NO_CAST),
  );
  const handle = cylinder(0.012, 0.014, 0.34, 6, material('#7a4a2e'), [0.2, 0.01, 0], NO_CAST);
  handle.rotation.z = Math.PI / 2;
  fan.add(handle);
  return fan;
}

export function createFloorMat() {
  const mat = mesh(
    new THREE.BoxGeometry(2.1, 0.015, 1.5),
    new THREE.MeshLambertMaterial({ map: matTexture() }),
    [0, 0.008, 0],
    NO_CAST,
  );
  return mat;
}

export function createCricketBat() {
  const willow = material('#e2bd84');
  return group(
    box([0.12, 0.58, 0.05], willow, [0, 0.29, 0]),
    cylinder(0.02, 0.02, 0.3, 6, material('#d8344a'), [0, 0.72, 0]),
  );
}

export function createFootball() {
  const ball = mesh(new THREE.IcosahedronGeometry(0.13, 1), material('#f1f1ea'), [0, 0.13, 0]);
  const patch = material('#23283a');
  const icosahedron = new THREE.IcosahedronGeometry(0.13, 0).attributes.position;
  const seen = new Set();
  const direction = new THREE.Vector3();
  const forward = new THREE.Vector3(0, 0, 1);
  const patchGeometry = new THREE.CircleGeometry(0.045, 5);
  for (let i = 0; i < icosahedron.count; i++) {
    direction.fromBufferAttribute(icosahedron, i);
    const key = direction.toArray().map((n) => n.toFixed(2)).join();
    if (seen.has(key)) continue;
    seen.add(key);
    const spot = mesh(patchGeometry, patch, direction.clone().multiplyScalar(0.99).toArray(), NO_CAST);
    spot.quaternion.setFromUnitVectors(forward, direction.normalize());
    ball.add(spot);
  }
  return group(ball);
}

export function createPottedPlant() {
  const plant = group(cylinder(0.075, 0.055, 0.12, 8, material('#c4623d'), [0, 0.06, 0]));
  const leaf = material('#4fae5b', { side: THREE.DoubleSide });
  const geometry = new THREE.ConeGeometry(0.03, 0.2, 4);
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2;
    const blade = mesh(geometry, leaf, [Math.cos(angle) * 0.05, 0.19, Math.sin(angle) * 0.05]);
    blade.rotation.set(Math.sin(angle) * 0.55, 0, -Math.cos(angle) * 0.55);
    plant.add(blade);
  }
  return plant;
}

export function createPoster() {
  return framedPicture(0.62, 0.82, posterTexture());
}

export function createCalendar() {
  return framedPicture(0.36, 0.47, calendarTexture());
}

/** `setCodes` redraws the poster, because the drawer code is different in every round. */
export function createExamRoutine() {
  const texture = routineTexture();
  return { object: framedPicture(0.5, 0.66, texture), picture: texture.image, setCodes: texture.userData.setCodes };
}

/** Tube light: installed, wired, and useless until the current comes back. */
export function createTubeLight() {
  const glass = material('#e6edf2', { emissive: '#f4faff', emissiveIntensity: 0 });
  const tube = cylinder(0.018, 0.018, 1.1, 8, glass, [0, 0, 0.075], NO_CAST);
  tube.rotation.z = Math.PI / 2;
  const cap = material('#b9c3c9');
  const object = group(
    box([1.22, 0.07, 0.045], material('#f3ead6'), [0, 0, 0.022], NO_CAST),
    box([0.04, 0.06, 0.06], cap, [-0.56, 0, 0.065], NO_CAST),
    box([0.04, 0.06, 0.06], cap, [0.56, 0, 0.065], NO_CAST),
    tube,
  );
  return { object, setOn: (on) => (glass.emissiveIntensity = on ? 3 : 0) };
}

function framedPicture(width, height, texture) {
  return mesh(
    new THREE.BoxGeometry(width, height, 0.015),
    new THREE.MeshLambertMaterial({ map: texture }),
    [0, 0, 0.012],
    NO_CAST,
  );
}

/** Stopped wall clock. */
export function createWallClock() {
  const face = cylinder(0.15, 0.15, 0.03, 18, material('#f7efda'), [0, 0, 0.02], NO_CAST);
  face.rotation.x = Math.PI / 2;
  const rim = mesh(new THREE.TorusGeometry(0.15, 0.018, 6, 20), material('#c42c48'), [0, 0, 0.035], NO_CAST);
  const dark = material('#23283a');
  const hour = box([0.014, 0.08, 0.008], dark, [0.026, 0.022, 0.04], NO_CAST);
  hour.rotation.z = -0.9;
  const minute = box([0.01, 0.115, 0.008], dark, [0, 0.055, 0.042], NO_CAST);
  return group(face, rim, hour, minute);
}
