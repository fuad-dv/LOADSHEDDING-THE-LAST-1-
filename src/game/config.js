// Tunable numbers shared between modules. Units are metres and seconds.
export const ROOM = {
  width: 6, // x axis
  depth: 5, // z axis
  height: 2.8,
  wallThickness: 0.14,
};

export const WINDOW = { x: 0, width: 1.5, bottom: 1.0, top: 2.2 };

export const PLAYER = {
  radius: 0.27,
  speed: 2.5,
  acceleration: 11, // higher = snappier start and stop
  turnSpeed: 12,
  scale: 1.13,
  spawn: { x: 0.2, z: 0.45, yaw: 2.75 }, // facing the window and the study table
};

export const CAMERA = {
  fov: 56,
  distance: 2.05, // behind the shoulder
  minDistance: 1, // closer than this and the wall fades instead
  height: 1.42,
  shoulder: 0.5, // sideways, so the player does not block the view
  startPitch: 0.24, // radians; positive looks down
  minPitch: -0.38,
  maxPitch: 0.85,
  sensitivity: 0.0024, // radians per pixel of mouse movement
  turnSmoothing: 22,
  followSmoothing: 11,
  extendSmoothing: 4,
  recenterDelay: 1.6, // seconds without mouse input before drifting behind the player
  recenterSpeed: 1.1,
  wallMargin: 0.2,
  lowest: 0.3,
  highest: 2.3,
};

export const MAX_DELTA = 0.05; // clamp long frames so nobody tunnels through a wall

/** Graphics settings. Phones get fewer pixels and no moving candle shadows. */
export const QUALITY = {
  phone: { pixelRatio: 1.5, minPixelRatio: 0.9, moonShadow: 1024, candleShadow: false },
  computer: { pixelRatio: 1.75, minPixelRatio: 0.75, moonShadow: 2048, candleShadow: true },
};
export const MIN_FRAME_MS = 10; // 120 Hz screens draw every second frame: 60 is smooth and cooler
export const SHADOW_MS = 33; // shadows are redrawn at most 30 times a second
