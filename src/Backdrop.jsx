// Quiet scenery behind the game: slow pools of light, with drifting cards behind a trivia game,
// rising bubbles behind a party game and rising embers behind the dragon. It never takes a tap and
// stands still when motion is reduced.

// Where each piece sits and how it moves. Fixed numbers, so the scene is the same on every visit.
const cards = [
  { x: 96, y: 30, turn: 11, size: 1.05, time: 23 },
  { x: -3, y: 52, turn: -14, size: 1.15, time: 19 },
  { x: 91, y: 80, turn: -8, size: .9, time: 27 },
  { x: 5, y: 90, turn: 16, size: .8, time: 21 },
  { x: 46, y: 95, turn: -5, size: .75, time: 25 },
];
const bubbles = Array.from({ length: 16 }, (_, index) => ({
  x: (index * 37 + 9) % 100,
  size: 9 + (index * 7) % 19,
  time: 13 + (index * 5) % 11,
  wait: -((index * 29) % 23),
  sway: (index % 2 ? -1 : 1) * (10 + (index * 3) % 16),
  rest: 6 + (index * 37) % 86,
}));

export function Backdrop({ kind }) {
  return (
    <div className="backdrop" data-kind={kind} aria-hidden="true">
      <i className="backdrop-pool backdrop-pool--blue" />
      <i className="backdrop-pool backdrop-pool--warm" />
      <i className="backdrop-pool backdrop-pool--pale" />
      {kind === "trivia" && cards.map(({ x, y, turn, size, time }, index) => (
        <i key={index} className="backdrop-card" style={{ left: `${x}%`, top: `${y}%`, "--turn": `${turn}deg`, "--size": size,
          animationDuration: `${time}s`, animationDelay: `${-index * 3}s` }} />
      ))}
      {(kind === "party" || kind === "embers") && bubbles.map(({ x, size, time, wait, sway, rest }, index) => (
        <i key={index} className="backdrop-bubble" style={{ left: `${x}%`, width: size, height: size, "--sway": `${sway}px`, "--rest": `${rest}%`,
          animationDuration: `${time}s`, animationDelay: `${wait}s` }} />
      ))}
    </div>
  );
}
