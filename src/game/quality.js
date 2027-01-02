// Chooses the graphics settings for this device.
import { isTouch } from '../ui/touchMode.js';
import { QUALITY } from './config.js';

const FEW_CORES = 4;
const LITTLE_MEMORY = 4; // GB

export function chooseQuality() {
  // For testing, dev server only: add ?quality=low (or phone, computer) to the address.
  const wanted = import.meta.env.DEV && QUALITY[new URLSearchParams(window.location.search).get('quality')];
  if (wanted) return wanted;
  if (!isTouch()) return QUALITY.computer;
  return isWeak() ? QUALITY.low : QUALITY.phone;
}

// Only some browsers report the memory (not on an iPhone). Unknown counts as enough.
function isWeak() {
  const { hardwareConcurrency: cores = 8, deviceMemory: memory = 8 } = navigator;
  return cores <= FEW_CORES || memory <= LITTLE_MEMORY;
}
