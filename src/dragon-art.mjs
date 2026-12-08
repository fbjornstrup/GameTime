// Where things sit on the dragon's picture and round the table. The picture (public/art/dragon) has six
// sockets along the lower jaw; a tooth stands in each, numbered from left to right. Five more teeth hang
// from the upper lip, one over every gap between two lower teeth, so the jaws mesh like a zip.
// Everything here is in percent of the picture: across its width and down its height.

// The picture's shape, width over height, and the narrowest it may be drawn on a touch screen: every tooth
// then leaves a finger 44 px both ways.
export const dragonShape = 943 / 1150;
export const narrowestDragon = 372;
export const lowerJaw = 6;

// Each socket: across, down, and the angle its tooth leans at.
const sockets = [[19.3, 59.4, -12], [30.5, 63, -7], [43, 64.7, -2], [57, 64.7, 2], [69.5, 63, 7], [80.8, 59.4, 12]];
// Each upper tooth: across, where the lip ends above it, and its lean.
const fangs = [[24.9, 37.6, 9], [36.75, 42.2, 4], [50, 43.5, 0], [63.25, 42.2, -4], [75.15, 37.7, -9]];
// A tooth's drawing: its width and its height. It turns about a point nine tenths of the way down, which
// stands on the socket, and its tip is a little inside the drawing's top.
const lowerArt = { wide: 12.3, tall: 13.4 };
const upperArt = { wide: 10.2, tall: 10.5 };
const rooted = 0.9;
const tipFrom = (art) => art.tall * (rooted - 3 / 80);
// A finger's ground starts a little beyond a tooth's tip and ends this far under a socket. An upper
// tooth's ground ends this far over the lip's edge, so a poke on the nose pulls nothing.
const beyond = 1.3;
// An upper tooth is rooted this far behind the lip's edge.
const tucked = 0.4;
const under = 5;
const over = 2;
const edges = [10.9, 12, 88, 89.2];

// The edge of the upper lip, traced on the picture from one corner of the mouth to the other. A strip of
// the picture above it is drawn again over the upper teeth, so they come out from behind the lip.
const lip = [[18, 33.7], [20, 33.2], [22, 35.3], [24.9, 37.6], [27, 38.8], [30, 40.2], [33, 41.2], [36.75, 42.2],
  [40, 42.8], [43, 43.1], [46, 43.4], [50, 43.5], [54, 43.4], [57, 43.1], [60, 42.8], [63.25, 42.2], [67, 41.3],
  [70, 40.2], [73, 38.9], [75.15, 37.7], [78, 35.5], [80, 33.2], [82, 33.7]];
export const lipCover = [
  ...lip,
  ...lip.slice(1, -1).reverse().map(([x, y]) => [x, y - 6]),
];

// The dragon's nostrils and eyes, for steam and a glare.
export const nostrils = [[45.5, 38.6], [54.8, 38.7]];
export const eyes = [[35.6, 28.8], [66.5, 28.6]];

// The line between the two jaws' ground: it runs over the tip of every lower tooth and under the tip of
// every upper one, so a finger on a tooth always gets that tooth.
function border() {
  const points = [];
  sockets.forEach(([x, y], index) => {
    points.push([x, y - tipFrom(lowerArt) - beyond]);
    if (fangs[index]) points.push([fangs[index][0], fangs[index][1] - tucked + tipFrom(upperArt) + beyond]);
  });
  return points;
}

const round = (value) => Math.round(value * 100) / 100;

// One entry per tooth, the six lower ones first: where it stands (`x`, `y`, `angle`, its `jaw`), its
// drawing (`art`: `top`, `wide`, `tall`), its `tip`, the middle of its body (`body`), the ground a finger may
// press for it (`area`, a polygon) with the box round that (`box`) and the largest upright rectangle in it
// (`core`). The teeth share the whole mouth between them and no two areas overlap. A game saved before the
// upper jaw has `count` six.
export function toothSpots(count = lowerJaw + fangs.length) {
  const line = border();
  const [lowerLeft, upperLeft, upperRight, lowerRight] = edges;
  const spots = sockets.map(([x, y, angle], index) => {
    const from = index ? fangs[index - 1][0] : lowerLeft;
    const to = fangs[index]?.[0] ?? lowerRight;
    const top = [index ? line[index * 2 - 1] : [from, line[0][1]], line[index * 2],
      fangs[index] ? line[index * 2 + 1] : [to, line[index * 2][1]]];
    const bottom = y + under;
    return {
      index, jaw: "lower", x, y, angle,
      art: { top: y - lowerArt.tall * rooted, ...lowerArt },
      tip: [x, y - tipFrom(lowerArt)], body: [x, y - tipFrom(lowerArt) / 2],
      area: [...top, [to, bottom], [from, bottom]],
      core: { left: from, right: to, top: Math.max(...top.map((point) => point[1])), bottom },
    };
  });
  fangs.forEach(([x, edge, angle], index) => {
    const y = edge - tucked;
    const from = index ? sockets[index][0] : upperLeft;
    const to = index < fangs.length - 1 ? sockets[index + 1][0] : upperRight;
    const low = [line[index * 2 + 2], line[index * 2 + 1], line[index * 2]];
    if (index === fangs.length - 1) low.unshift([to, low[0][1]]);
    if (!index) low.push([from, low.at(-1)[1]]);
    const top = edge - over;
    spots.push({
      index: lowerJaw + index, jaw: "upper", x, y, angle,
      // Drawn like a lower tooth standing on the lip; the style sheet turns it over about its root.
      art: { top: y - upperArt.tall * rooted, ...upperArt },
      tip: [x, y + tipFrom(upperArt)], body: [x, y + tipFrom(upperArt) / 2],
      area: [[from, top], [to, top], ...low],
      core: { left: from, right: to, top, bottom: Math.min(...low.map((point) => point[1])) },
    });
  });
  return spots.slice(0, count).map((spot) => {
    const across = spot.area.map((point) => point[0]);
    const down = spot.area.map((point) => point[1]);
    const left = Math.min(...across);
    const top = Math.min(...down);
    return { ...spot, area: spot.area.map(([x, y]) => [round(x), round(y)]),
      box: { left, top, width: Math.max(...across) - left, height: Math.max(...down) - top } };
  });
}

// The tooth an arrow key moves to from tooth `from`, among the teeth still in (`open`): along the jaw
// for left and right, to the other jaw for up and down. Null when there is none that way.
export function stepTooth(spots, from, key, open) {
  const here = spots.find((spot) => spot.index === from);
  const there = spots.filter((spot) => spot.index !== from && open.includes(spot.index));
  if (!here) return null;
  const nearest = (list) => list.sort((a, b) => Math.abs(a.x - here.x) - Math.abs(b.x - here.x))[0]?.index ?? null;
  if (key === "ArrowLeft") return nearest(there.filter((spot) => spot.jaw === here.jaw && spot.x < here.x));
  if (key === "ArrowRight") return nearest(there.filter((spot) => spot.jaw === here.jaw && spot.x > here.x));
  if (key === "ArrowUp") return here.jaw === "lower" ? nearest(there.filter((spot) => spot.jaw === "upper")) : null;
  if (key === "ArrowDown") return here.jaw === "upper" ? nearest(there.filter((spot) => spot.jaw === "lower")) : null;
  return null;
}

// The tooth still in that stands nearest to tooth `from`, for the keyboard's place after a pull.
export function nearestTooth(spots, from, open) {
  const here = spots.find((spot) => spot.index === from);
  if (!here) return null;
  const away = (spot) => Math.hypot((spot.body[0] - here.body[0]) * dragonShape, spot.body[1] - here.body[1]);
  return spots.filter((spot) => spot.index !== from && open.includes(spot.index))
    .sort((a, b) => away(a) - away(b))[0]?.index ?? null;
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
