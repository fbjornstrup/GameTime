// True when movement should be left out: the device asks for less motion.
export function motionOff() {
  return matchMedia("(prefers-reduced-motion: reduce)").matches;
}
