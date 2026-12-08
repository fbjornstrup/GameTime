import { upperTeeth } from "./dragon.mjs";

// Where the dragon's teeth sit. The open mouth is a wide grin: the lower lip is the upper lip moved
// down by `jawGap`, so the jaw closes exactly when it rises by that much. Teeth are numbered along
// the upper jaw from left to right, then along the lower jaw.

export const jawGap = 100;
const upperLip = { from: [40, 206], control: [200, 298], to: [360, 206] };

function point(t) {
  const { from, control, to } = upperLip;
  const blend = (index) => (1 - t) ** 2 * from[index] + 2 * (1 - t) * t * control[index] + t ** 2 * to[index];
  return [blend(0), blend(1)];
}

// The lip's direction at t, in degrees: a tooth stands square to it.
function slope(t) {
  const { from, control, to } = upperLip;
  const dx = 2 * (1 - t) * (control[0] - from[0]) + 2 * t * (to[0] - control[0]);
  const dy = 2 * (1 - t) * (control[1] - from[1]) + 2 * t * (to[1] - control[1]);
  return Math.atan2(dy, dx) * 180 / Math.PI;
}

// The path of the mouth opening and of the two lips, for the drawing.
export const mouthPath = (() => {
  const { from, control, to } = upperLip;
  return `M${from} Q${control} ${to} L${to[0]},${to[1] + jawGap} Q${control[0]},${control[1] + jawGap} ${from[0]},${from[1] + jawGap}Z`;
})();
export const upperLipPath = `M${upperLip.from} Q${upperLip.control} ${upperLip.to}`;
// One entry per tooth: its root on the lip, its angle, which jaw holds it, and how wide a finger may press.
export function toothLayout(teeth) {
  const top = upperTeeth(teeth);
  const row = (count, jaw, first) => Array.from({ length: count }, (_, index) => {
    const t = 0.09 + 0.82 * (count === 1 ? 0.5 : index / (count - 1));
    const [x, y] = point(t);
    return {
      index: first + index,
      jaw,
      x,
      y: jaw === "lower" ? y + jawGap : y,
      angle: slope(t),
      // The teeth next to the outer ones are fangs, when the upper jaw has room for them.
      fang: jaw === "upper" && count >= 4 && (index === 1 || index === count - 2),
    };
  });
  const teethList = [...row(top, "upper", 0), ...row(teeth - top, "lower", top)];
  return teethList.map((tooth) => {
    const neighbours = teethList.filter((other) => other.jaw === tooth.jaw && other !== tooth)
      .map((other) => Math.hypot(other.x - tooth.x, other.y - tooth.y));
    return { ...tooth, reach: Math.min(64, ...neighbours) };
  });
}

// Where a pulled tooth comes to rest, by the order it came out in the round: on the hoard between the
// paws, the first ones in front and the later ones scattered round them. The angle lays it on its side.
const restSpots = [[188, 438, 78], [218, 441, -64], [162, 432, 104], [242, 433, -96], [203, 426, 24], [174, 445, -38],
  [230, 446, 52], [150, 442, 140], [254, 444, -128], [198, 446, 160], [215, 422, -20], [178, 424, 66]];
export function restSpot(order) {
  const [x, y, angle] = restSpots[order % restSpots.length];
  return { x, y, angle };
}
