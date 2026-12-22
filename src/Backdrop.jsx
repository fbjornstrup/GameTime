// Scenery behind the game: slow pools of light, with rising bubbles behind a party game, rising embers behind
// the dragon and falling snow behind the Advent Calendar. Behind a trivia game it is the lamp of the library's
// picture: warm light that breathes and falls in rays, colour that drifts, and the board's own suits and cards
// afloat at the edges. It never takes a tap and stands still when motion is reduced.
import { useEffect, useRef, useState } from "react";
import { Club, Diamond, Heart, Spade, Star } from "@phosphor-icons/react";
import { finalIndex, isOver } from "./game.mjs";
import { heldPlace, topTenFinished, topTenFormat } from "./top10.mjs";

// Where each piece sits and how it moves. Fixed numbers, so the scene is the same on every visit.
const bubbles = Array.from({ length: 16 }, (_, index) => ({
  x: (index * 37 + 9) % 100,
  size: 9 + (index * 7) % 19,
  time: 13 + (index * 5) % 11,
  wait: -((index * 29) % 23),
  sway: (index % 2 ? -1 : 1) * (10 + (index * 3) % 16),
  rest: 6 + (index * 37) % 86,
}));

const flakes = Array.from({ length: 22 }, (_, index) => ({
  x: (index * 41 + 5) % 100,
  size: 4 + (index * 5) % 9,
  time: 16 + (index * 7) % 13,
  wait: -((index * 31) % 29),
  sway: (index % 2 ? -1 : 1) * (14 + (index * 5) % 22),
  rest: 4 + (index * 43) % 90,
}));

// A trivia game's scene. The pieces keep to the edges of the screen, where the board leaves them room. A phone
// or an upright tablet has no edges to spare, so a `desk` piece is left out there (under 900 px), and a `wide`
// one waits for a window with margins beside the board (1700 px).
const suits = [Spade, Heart, Diamond, Club, Star];
// The cards of the library's picture: a suit on ivory, a touch off straight, floating at the screen's edges.
const cards = [
  { x: 97, y: 24, turn: 12, size: 1.05, time: 19, suit: 1, tone: "coral", show: "desk" },
  { x: -2.5, y: 44, turn: -15, size: 1.15, time: 23, suit: 0, tone: "blue", show: "desk" },
  { x: 93, y: 80, turn: -9, size: .92, time: 27, suit: 4, tone: "gold" },
  { x: 4, y: 88, turn: 17, size: .82, time: 21, suit: 2, tone: "coral" },
  { x: 47, y: 96, turn: -6, size: .78, time: 25, suit: 3, tone: "blue" },
  { x: 8.5, y: 12, turn: 9, size: .7, time: 24, suit: 3, tone: "gold", show: "wide" },
];
// Loose suits, hanging in the light like confetti that never lands.
const pieces = [
  { x: 1.4, y: 14, size: 34, suit: 4, tone: "gold", turn: -12, time: 15, dx: 14, dy: -26, spin: 28, show: "desk" },
  { x: 97.6, y: 50, size: 30, suit: 0, tone: "blue", turn: 14, time: 18, dx: -12, dy: -30, spin: -24, show: "desk" },
  { x: 2, y: 67, size: 28, suit: 1, tone: "coral", turn: 8, time: 13, dx: 16, dy: -22, spin: 34, show: "desk" },
  { x: 73, y: 93.5, size: 30, suit: 2, tone: "gold", turn: -8, time: 16, dx: -18, dy: -16, spin: 36 },
  { x: 27, y: 96, size: 26, suit: 3, tone: "coral", turn: 16, time: 17, dx: 20, dy: -14, spin: -30 },
  { x: 6.5, y: 36, size: 26, suit: 2, tone: "coral", turn: 20, time: 19, dx: 12, dy: 24, spin: -32, show: "wide" },
  { x: 92.5, y: 31, size: 28, suit: 4, tone: "gold", turn: -16, time: 21, dx: -14, dy: 22, spin: 40, show: "wide" },
  { x: 9.5, y: 76, size: 24, suit: 0, tone: "blue", turn: -10, time: 20, dx: 14, dy: -24, spin: 30, show: "wide" },
  { x: 89.5, y: 62, size: 22, suit: 1, tone: "coral", turn: 12, time: 16, dx: -16, dy: -20, spin: -34, show: "wide" },
];
// Glints in the lamplight, as on the stars of the library's picture.
const glints = [
  { x: 8, y: 9, size: 16, wait: 0 }, { x: 90, y: 19, size: 13, wait: 2.6 }, { x: 44, y: 4.5, size: 12, wait: 4.1 },
  { x: 96.5, y: 66, size: 15, wait: 1.3 }, { x: 3.2, y: 54, size: 13, wait: 5.2 }, { x: 58, y: 96.5, size: 14, wait: 3.4 },
  { x: 16, y: 94, size: 11, wait: 6.3 },
];
// The lamp's light falls in a fan of rays, which sways as slowly as a lamp on its cord. Degrees off straight
// down, and how strong each ray is.
const rays = [[-58, .7], [-43, 1], [-29, .6], [-14, .9], [0, .55], [15, 1], [29, .65], [44, .9], [58, .6]];

// What the game on the table asks of the room: gold for the Final round and for the results.
function sceneOf(session) {
  if (!session) return "board";
  // In Top 10 the room turns gold while tenth place, the one worth the most, is still to come.
  if (session.format === topTenFormat) {
    return topTenFinished(session) ? "over" : session.shown[session.round] === heldPlace ? "final" : "board";
  }
  if (isOver(session)) return "over";
  const final = finalIndex(session.format, session.game);
  return session.current && session.current.index === final ? "final" : "board";
}

// A right answer makes the lamp flare for a moment. Only a score that happens while the game is on screen
// counts: a reload or an undo brings no flare.
function useFlare(session) {
  const played = session?.completed?.length ?? 0;
  const scores = session?.teams?.map(({ score }) => score).join() ?? "";
  const seen = useRef({ id: session?.id, played, scores });
  const [flare, setFlare] = useState(0);
  useEffect(() => {
    const before = seen.current;
    seen.current = { id: session?.id, played, scores };
    // A Top 10 answer scores the moment the host taps its team; elsewhere a score comes with a round played.
    if (!session || before.id !== session.id || (session.format !== topTenFormat && played !== before.played + 1)) return;
    const was = before.scores.split(",").map(Number);
    if (session.teams.some(({ score }, team) => score > was[team])) setFlare((count) => count + 1);
  }, [session, played, scores]);
  return flare;
}

function Lamplight({ session, children }) {
  const flare = useFlare(session);
  return (
    // One layer for the whole scene, so the light comes up as one when a game starts.
    <span className="backdrop-lamplight">
      {children}
      <i className="backdrop-lamp" />
      <span className="backdrop-rays">
        {rays.map(([turn, light]) => <i key={turn} style={{ "--turn": `${turn}deg`, "--light": light }} />)}
      </span>
      <i className="backdrop-gold" />
      {cards.map(({ x, y, turn, size, time, suit, tone, show }, index) => {
        const Suit = suits[suit];
        return (
          <i key={`card-${index}`} className="backdrop-card" data-tone={tone} data-show={show}
            style={{ left: `${x}%`, top: `${y}%`, "--turn": `${turn}deg`, "--size": size,
              animationDuration: `${time}s`, animationDelay: `${-index * 3}s` }}>
            <Suit weight="fill" />
          </i>
        );
      })}
      {pieces.map(({ x, y, size, suit, tone, turn, time, dx, dy, spin, show }, index) => {
        const Suit = suits[suit];
        return (
          <i key={`piece-${index}`} className="backdrop-piece" data-tone={tone} data-show={show}
            style={{ left: `${x}%`, top: `${y}%`, "--turn": `${turn}deg`, "--dx": `${dx}px`, "--dy": `${dy}px`, "--spin": `${spin}deg`,
              animationDuration: `${time}s`, animationDelay: `${-index * 2.3}s` }}>
            <Suit weight="fill" size={size} />
          </i>
        );
      })}
      {glints.map(({ x, y, size, wait }, index) => (
        <i key={`glint-${index}`} className="backdrop-glint" style={{ left: `${x}%`, top: `${y}%`, width: size, height: size,
          animationDelay: `${wait}s` }} />
      ))}
      {flare > 0 && <i key={flare} className="backdrop-flare" />}
    </span>
  );
}

export function Backdrop({ kind, session = null }) {
  const trivia = kind === "trivia";
  const pools = (
    <>
      <i className="backdrop-pool backdrop-pool--blue" />
      <i className="backdrop-pool backdrop-pool--warm" />
      <i className="backdrop-pool backdrop-pool--pale" />
    </>
  );
  return (
    <div className="backdrop" data-kind={kind} data-scene={trivia ? sceneOf(session) : undefined} aria-hidden="true">
      {trivia ? <Lamplight session={session}>{pools}</Lamplight> : pools}
      {(kind === "party" || kind === "embers") && bubbles.map(({ x, size, time, wait, sway, rest }, index) => (
        <i key={index} className="backdrop-bubble" style={{ left: `${x}%`, width: size, height: size, "--sway": `${sway}px`, "--rest": `${rest}%`,
          animationDuration: `${time}s`, animationDelay: `${wait}s` }} />
      ))}
      {kind === "snow" && flakes.map(({ x, size, time, wait, sway, rest }, index) => (
        <i key={index} className="backdrop-flake" style={{ left: `${x}%`, width: size, height: size, "--sway": `${sway}px`, "--rest": `${rest}%`,
          animationDuration: `${time}s`, animationDelay: `${wait}s` }} />
      ))}
    </div>
  );
}
