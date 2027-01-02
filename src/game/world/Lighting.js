// Night lighting: cool moon through the window plus dim fill so nothing goes black.
// The warm candle light belongs to the candle prop itself (see props.js).
import * as THREE from 'three';
import { ROOM, WINDOW } from '../config.js';

const MOON_DIRECTION = new THREE.Vector3(0.75, -1.6, 2.6);

// Only brightness and colour change, never the number of lights: that would make three.js
// rebuild every shader in the middle of the game.
const LEVELS = {
  dark: { ambient: 0.7, fill: 0.45, sky: '#7f9ee8', ground: '#5a3c48' },
  // The candle lights little by itself; this adds the glow that bounces around the room.
  candle: { ambient: 1.4, fill: 1.1, sky: '#7f9ee8', ground: '#5a3c48' },
  power: { ambient: 3, fill: 2.1, sky: '#f2f6ff', ground: '#9a8478' },
};

/** @param {number} moonShadow size of the shadow picture in pixels */
export function createLighting(moonShadow) {
  const lighting = new THREE.Group();
  lighting.name = 'lighting';

  const ambient = new THREE.HemisphereLight('#7f9ee8', '#5a3c48', 1.4);
  lighting.add(ambient);

  // Weak light from the camera side, so faces turned to the player stay readable.
  const fill = new THREE.DirectionalLight('#a9b8ea', 1.1);
  fill.position.set(5, 5, 6);
  lighting.add(fill, fill.target);

  const moon = new THREE.DirectionalLight('#9cc4ff', 4.2);
  moon.target.position.set(0.7, 0, 0);
  moon.position.copy(moon.target.position).addScaledVector(MOON_DIRECTION, -2.6);
  moon.castShadow = true;
  moon.shadow.mapSize.set(moonShadow, moonShadow);
  Object.assign(moon.shadow.camera, { left: -4.5, right: 6.5, top: 4.5, bottom: -4.5, near: 0.5, far: 16 });
  moon.shadow.bias = -0.0006;
  moon.shadow.normalBias = 0.02;
  moon.shadow.radius = 2;
  lighting.add(moon, moon.target);

  lighting.add(createMoonShaft());

  return {
    object: lighting,
    pointInBeam,
    /** @param {'dark' | 'candle' | 'power'} name */
    setLevel(name) {
      const level = LEVELS[name];
      ambient.intensity = level.ambient;
      ambient.color.set(level.sky);
      ambient.groundColor.set(level.ground);
      fill.intensity = level.fill;
    },
  };
}

/** A point inside the beam of moonlight. All three numbers go from 0 to 1; `along` from window to floor. */
function pointInBeam(across, up, along) {
  const { x, width, bottom, top } = WINDOW;
  const y = bottom + (top - bottom) * up;
  const start = new THREE.Vector3(x + (across - 0.5) * width, y, -ROOM.depth / 2);
  return start.addScaledVector(MOON_DIRECTION, (along * y) / -MOON_DIRECTION.y);
}

/** Faint visible beam from the window to the patch of moonlight on the floor. */
function createMoonShaft() {
  const { x, width, bottom, top } = WINDOW;
  const z = -ROOM.depth / 2 + 0.02;
  const corners = [
    [x - width / 2, bottom],
    [x + width / 2, bottom],
    [x + width / 2, top],
    [x - width / 2, top],
  ];

  const positions = [];
  const colours = [];
  for (const [cx, cy] of corners) {
    const distance = cy / -MOON_DIRECTION.y;
    positions.push(cx, cy, z);
    positions.push(cx + MOON_DIRECTION.x * distance, 0.02, z + MOON_DIRECTION.z * distance);
    // Additive blending: black is invisible, so the beam fades out toward the floor.
    colours.push(0.006, 0.01, 0.018, 0.0008, 0.0012, 0.0025);
  }
  const indices = [];
  for (let i = 0; i < 4; i++) {
    const a = i * 2;
    const b = ((i + 1) % 4) * 2;
    indices.push(a, a + 1, b, b, a + 1, b + 1);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  geometry.setIndex(indices);
  return new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
}
