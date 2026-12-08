// Where things sit on the dragon's picture and round the table. The picture (public/art/dragon) has six
// sockets along the lower jaw; a tooth stands in each, numbered from left to right.

// The picture's shape, width over height, and the narrowest it may be drawn on a touch screen: six teeth
// then leave every finger 44 px.
export const dragonShape = 943 / 1150;
export const narrowestDragon = 372;

// Each socket: across and down the picture in percent, and the angle its tooth leans at.
const sockets = [[19.3, 59.4, -12], [30.5, 63, -7], [43, 64.7, -2], [57, 64.7, 2], [69.5, 63, 7], [80.8, 59.4, 12]];

// One entry per tooth: where it stands, and the strip of the picture a finger may press for it (`from` to
// `to` across, `top` down and `tall` high, all in percent). The strips meet halfway between neighbours and
// the outer two reach out over the lip, so the six of them share the whole jaw.
export function toothSpots() {
  return sockets.map(([x, y, angle], index) => {
    const before = sockets[index - 1]?.[0];
    const after = sockets[index + 1]?.[0];
    return {
      index, x, y, angle,
      from: before === undefined ? x - (after - x) * 0.75 : (before + x) / 2,
      to: after === undefined ? x + (x - before) * 0.75 : (x + after) / 2,
      top: y - 16,
      tall: 21,
    };
  });
}

// The friends' name cards on the table, in turn order: down the left side and back up the right, the way
// the design seats four. Eight cards fit; a larger party is shown as a row of names instead.
export const mostSeats = 8;
// A phone's table only has its four corners free.
export const mostCorners = 4;
const rows = { 1: [67], 2: [34, 67], 3: [26, 50, 74], 4: [21, 40, 59.5, 79] };
const reach = { 1: [0.553], 2: [0.64, 0.553], 3: [0.66, 0.5, 0.62], 4: [0.68, 0.52, 0.52, 0.68] };
const widths = { 1: 0.49, 2: 0.49, 3: 0.46, 4: 0.42 };
const heights = { 1: 15.5, 2: 15.5, 3: 14, 4: 12.5 };

// One entry per friend, or null when they do not all fit. `side` is -1 for the left of the dragon and 1 for
// the right; `across` is how far the card's middle sits from the table's edge towards the dragon and `wide`
// its width, both as a share of the felt free beside the dragon; `down` and `tall` are percent of the
// table's height; `tilt` is in degrees. `corner` names the card's place on a phone, where only four fit.
export function seatSpots(count) {
  if (!Number.isInteger(count) || count < 1 || count > mostSeats) return null;
  const left = Math.ceil(count / 2);
  const column = (seats, side) => Array.from({ length: seats }, (_, row) => {
    const down = rows[seats][row];
    const lean = seats === 1 ? 1.5 : 4 - 2.5 * row / (seats - 1);
    return {
      side,
      across: reach[seats][row],
      down,
      wide: widths[seats],
      tall: heights[seats],
      tilt: side * lean,
      corner: count <= mostCorners ? `${down < 50 ? "t" : "b"}${side < 0 ? "l" : "r"}` : null,
    };
  });
  return [...column(left, -1), ...column(count - left, 1).reverse()];
}
