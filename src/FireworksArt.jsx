// The night of Light the Fuse, all drawn on the spot: a town under a dark blue sky, five rockets in their bottles,
// and the bursts. Everything that moves does so by transform and opacity alone.

// The five rockets on the table; a rocket's colour is the colour of its burst.
export const tones = ["gold", "coral", "sky", "mint", "rose"];

export function RocketArt({ tone }) {
  return (
    <svg className="fw-rocket" data-tone={tone} viewBox="0 0 48 112" aria-hidden="true" focusable="false">
      <g className="fw-rocket-body">
        <rect className="fw-stick" x="22.6" y="44" width="2.8" height="62" rx="1.4" />
        <path className="fw-fuse" d="M24 53 C30 57 33 53 35 59" />
        <circle className="fw-ember" cx="35.4" cy="60" r="2.6" />
        <rect className="fw-tube" x="14" y="19" width="20" height="34" rx="3" />
        <path className="fw-stripe" d="M14 31 L34 23 V30 L14 38 Z" />
        <path className="fw-stripe" d="M14 45 L34 37 V44 L14 52 Z" />
        <path className="fw-cone" d="M11.5 20 Q24 -8 36.5 20 Z" />
      </g>
      <path className="fw-bottle" d="M19.5 66 H28.5 V79 Q28.5 82 32 86 Q35 89.5 35 94 V107 Q35 111 31 111 H17 Q13 111 13 107 V94 Q13 89.5 16 86 Q19.5 82 19.5 79 Z" />
      <path className="fw-foil" d="M18.6 64.5 H29.4 V73 H18.6 Z" />
      <rect className="fw-label" x="15.5" y="93" width="17" height="10" rx="1.5" />
    </svg>
  );
}

// The town: two rows of roofs with lit windows, and a church whose clock is a dot of light.
export function Town() {
  return (
    <svg className="fw-town" viewBox="0 0 900 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <path className="fw-town-back" d="M0 150 V92 H38 V74 L62 58 L86 74 V88 H128 V64 H176 V84 H206 L228 66 L250 84 V96 H292 V52 H340 V90 H372 L396 70 L420 90 V74 H470 V58 H510 V92 H548 L572 72 L596 92 V80 H640 V48 H684 V86 H716 L742 66 L768 86 V72 H812 V94 H846 L868 76 L890 94 H900 V150 Z" />
      <path className="fw-town-front" d="M0 150 V112 H30 L52 94 L74 112 V104 H118 V120 H150 V100 L176 82 L202 100 V116 H238 V104 H266 V122 H300 V98 H346 V118 H378 L402 100 L426 118 H440 V88 L452 34 L464 88 V118 H498 V104 H540 V122 H566 L592 102 L618 122 V108 H660 V94 H700 V118 H730 L756 98 L782 118 V106 H826 V120 H856 L878 102 L900 116 V150 Z" />
      <circle className="fw-town-clock" cx="452" cy="94" r="5" />
      <g className="fw-town-windows">
        {[[46, 108], [58, 108], [92, 114], [104, 114], [170, 98], [182, 98], [250, 114], [314, 110], [328, 110], [328, 122], [398, 114],
          [512, 114], [526, 114], [586, 116], [598, 116], [674, 106], [686, 106], [674, 118], [752, 112], [764, 112], [800, 116], [874, 114]]
          .map(([x, y], index) => <rect key={index} x={x} y={y} width="5" height="6" rx="1" style={{ "--order": index % 7 }} />)}
      </g>
    </svg>
  );
}

// One burst: a flash and two rings of sparks. `x` and `y` are hundredths of the sky, `at` when it goes off (ms).
const sparks = Array.from({ length: 26 }, (_, index) => ({
  turn: index < 16 ? index * 22.5 + (index % 3) * 4 : (index - 16) * 36 + 11,
  reach: index < 16 ? 0.86 + ((index * 7) % 5) * 0.05 : 0.46 + ((index * 5) % 4) * 0.05,
}));

export function Burst({ x = 50, y = 34, tone = "gold", at = 0, size = 1 }) {
  return (
    <span className="fw-burst" data-tone={tone} style={{ left: `${x}%`, top: `${y}%`, "--at": `${at}ms`, "--size": size }} aria-hidden="true">
      <b />
      {sparks.map(({ turn, reach }, index) => (
        <i key={index} style={{ "--turn": `${turn}deg`, "--reach": reach }} data-inner={index < 16 ? undefined : ""} />
      ))}
    </span>
  );
}

// Other people's fireworks over the roofs, small and far away. The closer to midnight, the more of them.
const far = [
  { x: 16, y: 58, tone: "gold", time: 7.5, wait: 0.6, from: 0 }, { x: 84, y: 52, tone: "coral", time: 9, wait: 3.2, from: 0.12 },
  { x: 32, y: 66, tone: "sky", time: 8, wait: 5.1, from: 0.35 }, { x: 70, y: 64, tone: "mint", time: 6.6, wait: 1.9, from: 0.55 },
  { x: 7, y: 40, tone: "rose", time: 7.2, wait: 4.2, from: 0.7 }, { x: 93, y: 34, tone: "gold", time: 5.8, wait: 2.6, from: 0.82 },
  { x: 50, y: 60, tone: "coral", time: 5.2, wait: 0.2, from: 0.92 },
];

export function FarFireworks({ late }) {
  return far.filter(({ from }) => late >= from).map(({ x, y, tone, time, wait }, index) => (
    <svg key={index} className="fw-far" data-tone={tone} viewBox="-20 -20 40 40" aria-hidden="true" focusable="false"
      style={{ left: `${x}%`, top: `${y}%`, animationDuration: `${time}s`, animationDelay: `${wait}s` }}>
      {Array.from({ length: 12 }, (_, spark) => <line key={spark} x1="0" y1="-7" x2="0" y2="-18" transform={`rotate(${spark * 30})`} />)}
    </svg>
  ));
}
