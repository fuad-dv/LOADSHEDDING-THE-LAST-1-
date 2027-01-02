// Textures drawn on a canvas at load time, so the game ships no image files.
import * as THREE from 'three';
import { EXAM_ROUTINE } from '../../data/puzzles.js';
import { ROOM } from '../config.js';

function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Red-oxide cement floor scored into squares, common in older Bangladeshi homes. */
export function floorTexture() {
  const random = seededRandom(7);
  return canvasTexture(768, 640, (ctx, w, h) => {
    ctx.fillStyle = '#a4553f';
    ctx.fillRect(0, 0, w, h);
    const size = 64;
    for (let y = 0; y < h; y += size) {
      for (let x = 0; x < w; x += size) {
        const shade = ((x * 7 + y * 13) / size) % 5;
        ctx.fillStyle = `rgba(40, 12, 14, ${0.03 + shade * 0.022})`;
        ctx.fillRect(x, y, size, size);
        // Some tiles are redder or paler than their neighbours.
        ctx.fillStyle = random() < 0.5 ? `rgba(196, 92, 58, ${random() * 0.16})` : `rgba(226, 170, 138, ${random() * 0.09})`;
        ctx.fillRect(x, y, size, size);
      }
    }
    speckle(ctx, w, h, 2600, ['rgba(45, 14, 14, 0.16)', 'rgba(255, 205, 175, 0.11)'], random);
    // Worn by years of walking between the door, the bed and the desk.
    for (const [x, y, radius] of [[250, 470, 150], [430, 330, 170], [560, 230, 120]]) softSpot(ctx, x, y, radius, '235, 180, 150', 0.11);
    ctx.strokeStyle = 'rgba(50, 18, 18, 0.5)';
    ctx.lineWidth = 2;
    for (let x = size; x < w; x += size) line(ctx, x, 0, x, h);
    for (let y = size; y < h; y += size) line(ctx, 0, y, w, y);
    ctx.strokeStyle = '#6d2f2b';
    ctx.lineWidth = 36;
    ctx.strokeRect(0, 0, w, h);
  });
}

/**
 * Paints soft shadows into the floor texture, under furniture and along the walls. They never
 * change, so this looks like expensive lighting but costs nothing while playing.
 * @param {{ minX: number, maxX: number, minZ: number, maxZ: number }[]} furniture in metres
 */
export function shadeFloor(texture, furniture) {
  const { width: w, height: h } = texture.image;
  const ctx = texture.image.getContext('2d');
  const scale = w / ROOM.width; // pixels per metre
  const x = (metres) => (metres + ROOM.width / 2) * scale;
  const y = (metres) => (metres + ROOM.depth / 2) * scale;

  ctx.save();
  ctx.shadowColor = 'rgba(18, 6, 14, 0.62)';
  ctx.shadowBlur = 0.3 * scale;
  ctx.shadowOffsetX = w * 2; // the shapes lie outside the picture, only their blurred shadow is in it
  for (const { minX, maxX, minZ, maxZ } of furniture) {
    ctx.fillRect(x(minX) - w * 2, y(minZ), (maxX - minX) * scale, (maxZ - minZ) * scale);
  }
  ctx.restore();

  const edge = 0.55 * scale;
  for (const [x1, y1, x2, y2] of [[0, 0, edge, 0], [w, 0, w - edge, 0], [0, 0, 0, edge], [0, h, 0, h - edge]]) {
    const gradient = ctx.createLinearGradient(x1, y1, x2, y2);
    gradient.addColorStop(0, 'rgba(18, 6, 14, 0.4)');
    gradient.addColorStop(0.4, 'rgba(18, 6, 14, 0.14)');
    gradient.addColorStop(1, 'rgba(18, 6, 14, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
  }
  texture.needsUpdate = true;
}

/**
 * Uneven plaster that gets darker toward the corners, the ceiling and the floor. Nearly white,
 * because it is multiplied with the colour of the paint. One picture covers a whole wall.
 */
export function wallTexture() {
  const random = seededRandom(3);
  const texture = canvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) softSpot(ctx, random() * w, random() * h, 25 + random() * 60, '70, 80, 90', 0.05);
    speckle(ctx, w, h, 900, ['rgba(40, 50, 60, 0.03)'], random);
    const shade = (x1, y1, x2, y2, strength) => {
      const gradient = ctx.createLinearGradient(x1, y1, x2, y2);
      gradient.addColorStop(0, `rgba(16, 20, 40, ${strength})`);
      gradient.addColorStop(0.35, `rgba(16, 20, 40, ${strength * 0.4})`);
      gradient.addColorStop(1, 'rgba(16, 20, 40, 0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);
    };
    shade(0, 0, 62, 0, 0.34); // corners
    shade(w, 0, w - 62, 0, 0.34);
    shade(0, 0, 0, 62, 0.28); // below the ceiling
    shade(0, h, 0, h - 40, 0.34); // above the floor
  });
  texture.userData.shared = true; // bake.js may merge parts that use it
  return texture;
}

/** Woven floor mat (শীতল পাটি) with a coloured border. */
export function matTexture() {
  return canvasTexture(512, 384, (ctx, w, h) => {
    ctx.fillStyle = '#d9b877';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(133, 88, 38, 0.32)';
    for (let y = 0; y < h; y += 8) {
      for (let x = (y / 8) % 2 ? 0 : 8; x < w; x += 16) ctx.fillRect(x, y, 8, 8);
    }
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#b3243f';
    ctx.strokeRect(20, 20, w - 40, h - 40);
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#1f7f78';
    ctx.strokeRect(40, 40, w - 80, h - 80);
    ctx.fillStyle = '#b3243f';
    for (let x = 96; x < w - 60; x += 64) {
      for (let y = 96; y < h - 60; y += 64) diamond(ctx, x, y, 12);
    }
  });
}

/** Bed cover inspired by running-stitch nakshi kantha embroidery. */
export function kanthaTexture() {
  return canvasTexture(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#d63f5c';
    ctx.fillRect(0, 0, w, h);
    ctx.lineWidth = 3;
    ctx.setLineDash([9, 6]);
    ctx.strokeStyle = '#ffd98a';
    for (let inset = 12; inset <= 28; inset += 16) ctx.strokeRect(inset, inset, w - inset * 2, h - inset * 2);
    for (let y = 84; y < h - 40; y += 86) {
      for (let x = 74; x < w - 40; x += 108) flower(ctx, x, y);
    }
  });
}

/** Checked cotton lungi. */
export function lungiTexture() {
  return checked('#2c5fa8', 'rgba(255, 255, 255, 0.55)', 'rgba(12, 24, 66, 0.55)', 6, 2);
}

/** Red checked gamcha towel. */
export function gamchaTexture() {
  return checked('#d8344a', 'rgba(255, 232, 190, 0.75)', 'rgba(110, 10, 40, 0.5)', 1, 2);
}

function checked(base, light, dark, repeatX, repeatY) {
  const texture = canvasTexture(64, 64, (ctx, w, h) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = dark;
    ctx.fillRect(0, 0, 24, h);
    ctx.fillRect(0, 0, w, 24);
    ctx.fillStyle = light;
    ctx.fillRect(42, 0, 5, h);
    ctx.fillRect(0, 42, w, 5);
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  return texture;
}

/** A blacked-out neighbourhood under the moon, seen through the window. */
export function nightViewTexture() {
  return canvasTexture(1536, 768, (ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#16305f');
    sky.addColorStop(0.6, '#4a78ad');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#dcebff';
    for (let i = 0; i < 130; i++) ctx.fillRect((i * 397) % w, (i * 151) % 380, 2, 2);
    ctx.fillStyle = 'rgba(214, 232, 255, 0.2)';
    circle(ctx, 690, 296, 38);
    ctx.fillStyle = '#f2f7ff';
    circle(ctx, 690, 296, 25);

    // Two rows of flats, the far one paler, each with a rooftop water tank.
    for (const [colour, baseTop, seed] of [['#20396a', 400, 3], ['#0d1a36', 455, 8]]) {
      ctx.fillStyle = colour;
      for (let x = 0, i = seed; x < w; i++) {
        const width = 62 + ((i * 37) % 48);
        const top = baseTop + ((i * 53) % 75) - 30;
        ctx.fillRect(x, top, width, h - top);
        ctx.fillRect(x + width * 0.3, top - 14, 17, 14);
        x += width + 5;
      }
    }
    ctx.fillStyle = '#ffc861'; // the one neighbour with an IPS
    ctx.fillRect(846, 516, 11, 14);
  });
}

export function posterTexture() {
  return canvasTexture(256, 340, (ctx, w, h) => {
    ctx.fillStyle = '#0e6b4f';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f0b429';
    circle(ctx, w / 2, 140, 74);
    ctx.fillStyle = '#fff3d6';
    ctx.save();
    ctx.translate(w / 2, 140);
    ctx.rotate(0.6);
    ctx.fillRect(-13, -34, 26, 92);
    ctx.fillRect(-6, -76, 12, 44);
    ctx.restore();
    ctx.fillStyle = '#d8344a';
    circle(ctx, 178, 96, 15);
    ctx.fillStyle = '#fff3d6';
    ctx.textAlign = 'center';
    ctx.font = '800 38px "Baloo Da 2", sans-serif';
    ctx.fillText('CRICKET', w / 2, 270);
    ctx.fillRect(48, 288, w - 96, 6);
  });
}

export function calendarTexture() {
  return canvasTexture(200, 260, (ctx, w, h) => {
    ctx.fillStyle = '#fbf3df';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#c42c48';
    ctx.fillRect(0, 0, w, 84);
    ctx.fillStyle = '#ffd98a';
    circle(ctx, 100, 42, 22);
    ctx.fillStyle = '#3b3340';
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 7; col++) {
        const examWeek = row === 3 && col > 1; // circled in red, naturally
        ctx.fillStyle = examWeek ? '#d8344a' : '#4c4652';
        ctx.fillRect(18 + col * 24, 106 + row * 28, 13, 13);
      }
    }
  });
}

/** Hand-ruled exam routine. Large, because the player also reads it close up. */
export function routineTexture() {
  const { title, columns, rows, note } = EXAM_ROUTINE;
  let codes = {};
  const draw = (ctx, w, h) => {
    const font = (size) => `800 ${size}px "Baloo Da 2", sans-serif`;
    const top = 104;
    const headHeight = 52;
    const rowHeight = 80;
    const bottom = top + headHeight + rows.length * rowHeight;
    const edges = [24, 128, 372, w - 24]; // column borders
    const centre = (column) => (edges[column] + edges[column + 1]) / 2;

    ctx.fillStyle = '#fbf3df';
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#c42c48';
    ctx.font = font(56);
    ctx.fillText(title, w / 2, 76);

    ctx.strokeStyle = '#4c5b86';
    ctx.lineWidth = 4;
    line(ctx, edges[0], top, edges[3], top);
    for (let i = 0; i <= rows.length; i++) {
      const y = top + headHeight + i * rowHeight;
      line(ctx, edges[0], y, edges[3], y);
    }
    for (const x of edges) line(ctx, x, top, x, bottom);

    ctx.fillStyle = '#4c5b86';
    ctx.font = font(21);
    columns.forEach((name, column) => ctx.fillText(name, centre(column), top + 34, edges[column + 1] - edges[column] - 10));

    rows.forEach((row, index) => {
      const y = top + headHeight + index * rowHeight;
      ctx.fillStyle = '#2b3350';
      ctx.font = font(36);
      ctx.fillText(row.date, centre(0), y + 53);
      ctx.fillText(row.room ?? codes[row.lock] ?? '', centre(2), y + 53);
      ctx.font = font(30);
      ctx.fillText(`${row.subject} ${row.english}`, centre(1), y + 51, 230);
      if (!row.circled) return;
      ctx.strokeStyle = '#d8344a';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(w / 2, y + rowHeight / 2, w / 2 - 12, rowHeight / 2 + 4, -0.02, 0, Math.PI * 2);
      ctx.stroke();
    });

    ctx.fillStyle = '#d8344a';
    ctx.font = font(44);
    ctx.save();
    ctx.translate(w / 2, h - 38);
    ctx.rotate(-0.04);
    ctx.fillText(note, 0, 0);
    ctx.restore();
  };
  const texture = canvasTexture(512, 680, draw);
  texture.userData.setCodes = (newCodes) => {
    codes = newCodes;
    const canvas = texture.image;
    draw(canvas.getContext('2d'), canvas.width, canvas.height);
    texture.needsUpdate = true; // send the new picture to the graphics card
  };
  return texture;
}

/** 1% battery on the phone's lock screen. */
export function phoneScreenTexture() {
  return canvasTexture(128, 256, (ctx, w, h) => {
    ctx.fillStyle = '#123a63';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.strokeRect(28, 62, 66, 36);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(97, 72, 8, 16);
    ctx.fillStyle = '#ff4d5e';
    ctx.fillRect(35, 69, 10, 22);
    ctx.font = '800 58px "Baloo Da 2", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('1%', w / 2, 172);
  });
}

/** Mosquito seen from a distance: dark body, pale wings, so it shows on any background. */
export function mosquitoTexture() {
  return canvasTexture(32, 32, (ctx) => {
    ctx.fillStyle = '#dfe6f2';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(16 + side * 7, 12, 8, 3.5, side * -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#14121c';
    ctx.beginPath();
    ctx.ellipse(16, 17, 3.5, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  });
}

/** Soft round blob used for smoke and candle glow. */
export function softDotTexture() {
  return canvasTexture(64, 64, (ctx, w, h) => {
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gradient.addColorStop(0.2, 'rgba(255, 255, 255, 0.62)');
    gradient.addColorStop(0.45, 'rgba(255, 255, 255, 0.24)');
    gradient.addColorStop(0.75, 'rgba(255, 255, 255, 0.05)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
  });
}

/** The same "random" numbers every time, so the room always looks the same. */
function seededRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

function speckle(ctx, w, h, count, colours, random) {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = colours[i % colours.length];
    const size = 1 + random() * 2;
    ctx.fillRect(random() * w, random() * h, size, size);
  }
}

/** @param {string} rgb such as '255, 200, 150' */
function softSpot(ctx, x, y, radius, rgb, strength) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, `rgba(${rgb}, ${strength})`);
  gradient.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function circle(ctx, x, y, radius) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function diamond(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r, y);
  ctx.fill();
}

function flower(ctx, x, y) {
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    ctx.strokeStyle = i % 2 ? '#8ce0d2' : '#ffe9b8';
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(angle) * 17, y + Math.sin(angle) * 17, 14, 7, angle, 0, Math.PI * 2);
    ctx.stroke();
  }
}
