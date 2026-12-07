// True when movement should be left out: the system asks for less motion, or the switch in the header is on.
export function motionOff() {
  return matchMedia("(prefers-reduced-motion: reduce)").matches || Boolean(document.querySelector(".app-shell[data-reduce-motion]"));
}
