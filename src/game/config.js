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

/** Touch controls. */
export const TOUCH = {
  // A finger that lands in this bottom left corner walks; anywhere else it looks around.
  // Keep it small: a thumb that wants to look must not start walking.
  walkZone: { width: 0.42, maxWidth: 230, top: 0.45 }, // parts of the screen; maxWidth in pixels
  stickRadius: 42, // pixels from the centre of the stick to full speed
  deadZone: 0.24, // part of the radius that does nothing, so a tap is never a step
  turnPerSwipe: 1.92, // radians (110 degrees) for a swipe as long as the short side of the screen
  tiltPerSwipe: 1.15, // the same for up and down: slower, because there is less to see
  tapMs: 250, // a longer touch is not a tap
};

/** Aiming: which object E, the round button and a click use. Angles are in degrees. */
export const AIM = {
  reach: 1.5, // metres along the floor, from the player to the edge of the object
  cone: 8, // how far from the screen centre an object may be
  coneTouch: 13, // wider, because aiming with a thumb is harder
  sticky: 1.5, // another object must be this much closer to the centre to take over
  stickyReach: 0.1, // metres
  exact: 6, // bonus for objects right under the crosshair, jokes too
  joke: 6, // penalty for joke objects that are only near the crosshair
  bigPenalty: 5, // for the largest objects: lets the pillow win from the bed around it
  bigSize: 2, // metres from corner to corner that count as large
  behind: 0.3, // metres an object may lie behind the player
};

export const MAX_DELTA = 0.05; // clamp long frames so nobody tunnels through a wall

/** Graphics settings, see quality.js. Phones get fewer pixels and no moving candle shadows. */
export const QUALITY = {
  low: { pixelRatio: 1, minPixelRatio: 0.7, moonShadow: 512, candleShadow: false, antialias: false, dust: false },
  phone: { pixelRatio: 1.5, minPixelRatio: 0.9, moonShadow: 1024, candleShadow: false, antialias: true, dust: true },
  computer: { pixelRatio: 1.75, minPixelRatio: 0.75, moonShadow: 2048, candleShadow: true, antialias: true, dust: true },
};
export const MIN_FRAME_MS = 10; // 120 Hz screens draw every second frame: 60 is smooth and cooler
export const SHADOW_MS = 33; // shadows are redrawn at most 30 times a second
export const SLOW_SHADOW_MS = 100; // and 10 times on a device that is still slow at its lowest resolution
