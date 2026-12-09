import { useId } from "react";
import { ArrowClockwise, ArrowCounterClockwise, Drop, Lightning, Tooth as ToothIcon, UsersThree } from "@phosphor-icons/react";
import { eyes, lipCover, nostrils, stepTooth, toothSpots } from "./dragon-art.mjs";
import { dragonTeeth, lowerTeeth } from "./dragon.mjs";

// The dragon at the table, from the host's own design: a felt table, the dragon's picture with its mouth
// open, our teeth in it (six standing in the lower jaw's sockets, five hanging from the upper lip), and the
// friends' name cards round it. A second picture shows the dragon with its mouth snapped shut. Everything
// that moves is moved by the style sheet from the data attributes set here, so a device that asks for less
// motion simply sees the table as it is.

// A full mouth, and the lower jaw alone for a game saved before the upper teeth.
const mouths = { [dragonTeeth]: toothSpots(), [lowerTeeth]: toothSpots(lowerTeeth) };
const art = "/art/dragon";
const stingIcons = { double: Lightning, splash: Drop, share: UsersThree };
const tooth = "M30 3 C36.5 3 44 17 49.5 33 C54 46 57 58.5 56 66 C55 74.5 44 77 30 77 C16 77 5 74.5 4 66 C3 58.5 6 46 10.5 33 C16 17 23.5 3 30 3 Z";
// A ball of fire with three tongues, drawn round the point it bursts from (100, 150).
const flame = "M100 6 C112 34 134 46 132 78 C146 62 152 44 150 26 C176 58 192 96 186 136 C180 180 144 212 100 212 "
  + "C56 212 20 180 14 136 C8 96 24 58 50 26 C48 44 54 62 68 78 C66 46 88 34 100 6 Z";
// The burst behind a bite: a comic star with uneven points.
const star = Array.from({ length: 32 }, (_, point) => {
  const reach = point % 2 ? 60 + (point * 7) % 9 : 88 + (point * 5) % 13;
  const turn = point / 32 * Math.PI * 2;
  return `${(Math.sin(turn) * reach).toFixed(1)},${(-Math.cos(turn) * reach).toFixed(1)}`;
}).join(" ");
const percent = (value) => `${Math.round(value * 100) / 100}%`;
const lip = `polygon(${lipCover.map(([x, y]) => `${x}% ${y}%`).join(", ")})`;

// How much room a text takes, in letters: a kana or kanji character is as wide as two and a bit. The style
// sheet writes a long line smaller by it, so it stays on one line.
export function letterWidth(text) {
  return Math.round([...text].reduce((sum, letter) => sum + (letter.codePointAt(0) > 0x2e7f ? 2.2 : 1), 0));
}

// The longest run of letters a line cannot break: on a phone a name of twenty letters or more is written
// smaller so it fits its line whole. Kana and kanji break anywhere and do not count.
export function longestWord(text) {
  return Math.max(0, ...text.split(/[\s\-\u2010\u2e80-\uffef]+/u).map((word) => [...word].length));
}

// A long name is written smaller so it fits its card: eight letters fit at full size, and a kana or kanji
// character is nearly as wide as two. A very long name is cut short with an ellipsis instead of shrinking
// out of sight.
function nameFit(name) {
  const letters = [...name].reduce((sum, letter) => sum + (letter.codePointAt(0) > 0x2e7f ? 1.8 : 1), 0);
  return Math.max(0.72, Math.min(1, 8 / letters));
}

// `state` is "in", "tug" while it is tugged, "leaving" as it comes out and "out" once it is gone. A finger
// gets the tooth's whole share of the mouth (`spot.area`); the tooth itself only leans and moves.
function Tooth({ spot, spots, open, order, state, gold, paint, interactive, label, onPull }) {
  const { box } = spot;
  const across = (x) => (x - box.left) / box.width * 100;
  const down = (y) => (y - box.top) / box.height * 100;
  return (
    <button type="button" className="chomp-tooth" data-index={spot.index} data-jaw={spot.jaw} data-state={state}
      data-kind={gold ? "gold" : undefined} aria-label={label}
      // A tooth being tugged waits without being switched off, so the keyboard keeps its place on it.
      disabled={!interactive || (state !== "in" && state !== "tug")} aria-disabled={state === "tug" ? "true" : undefined}
      style={{
        left: percent(box.left), top: percent(box.top), width: percent(box.width), height: percent(box.height),
        "--at": percent(across(spot.x)), "--top": percent(down(spot.art.top)),
        "--wide": percent(spot.art.wide / box.width * 100), "--tall": percent(spot.art.tall / box.height * 100),
        "--lean": `${spot.angle}deg`, "--order": order, "--fling": spot.x < 50 ? -1 : 1,
      }}
      // A click without a pointer came from the keyboard, so the keyboard's place can follow the pull.
      onClick={(event) => onPull(spot.index, event.detail === 0)}
      onKeyDown={(event) => {
        // A held key pulls one tooth, not one for every friend in turn.
        if (event.repeat && (event.key === "Enter" || event.key === " ")) event.preventDefault();
        if (!event.key.startsWith("Arrow")) return;
        // The arrow keys walk along a jaw and across to the other one. With no tooth that way the key
        // is left alone, so it still scrolls the page.
        const next = stepTooth(spots, spot.index, event.key, open);
        if (next == null) return;
        event.preventDefault();
        event.currentTarget.parentElement.querySelector(`[data-index="${next}"]`)?.focus();
      }}>
      <span className="chomp-tooth-hit" style={{ clipPath: `polygon(${spot.area.map(([x, y]) => `${percent(across(x))} ${percent(down(y))}`).join(", ")})` }} />
      <span className="chomp-tooth-lean">
        <svg className="chomp-tooth-art" viewBox="0 0 60 80" aria-hidden="true" focusable="false">
          <path d={tooth} fill={`url(#${gold ? paint.gold : paint.cream})`} />
          <path className="chomp-tooth-rim" d={tooth} />
          <path className="chomp-tooth-shine" d="M24 15 C19 26 14.5 40 13 53" />
        </svg>
        {gold && state === "leaving" && [0, 1, 2, 3, 4, 5, 6, 7].map((index) => (
          <i key={index} className="gold-spark" style={{ "--turn": `${index * 45 - 90}deg`, "--order": index }} />
        ))}
      </span>
      {/* The socket pops as the tooth lets go. */}
      {state === "leaving" && <i className="chomp-pop" style={{ left: percent(across(spot.x)), top: percent(down(spot.y)) }} />}
    </button>
  );
}

// A number between 0 and 1 that is the same for a tooth every time, so the teeth scatter unevenly.
const scatter = (index, salt) => ((index * 37 + salt * 53) % 17) / 16;

// `phase` is "idle" on the setup screen, "pull" while the friends pull teeth, "bitten" once the dragon has
// bitten and "over" at the end. `teeth` is how many teeth the game has, `pulled` lists this round's pulled
// teeth, `gone` the teeth that were out when the dragon bit, and `golden` is the golden tooth. `fresh` is
// the change that has just happened on this screen ({ cue, tooth, key, beat }), so it can be shown moving,
// and `tugging` is the tooth being tugged before the table learns what it does. `seats` are the name cards:
// { name, spot, active, bites, lone, splashed }, with `fit` saying where they all fit ("all", "wide" or
// "none"). `turn` is the way the turn goes round the table (1 or -1), `slam` the word thrown over a bite
// and `sting` what that bite brings on top ({ kind, name }).
export function DragonTable({
  phase = "idle", teeth = dragonTeeth, pulled = [], gone = [], golden = null, mood = "calm", fresh = null,
  tugging = null, tug = 0, interactive = false, onPull = () => {}, toothLabel = () => "", label, round = null,
  roundKey = 0, seats = [], fit = "all", turn = null, slam = "", sting = null,
}) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  const paint = { cream: `tooth-${id}`, gold: `gold-${id}` };
  const spots = mouths[teeth] ?? mouths[dragonTeeth];
  const shut = phase === "bitten" || phase === "over";
  const cue = fresh?.cue;
  const leaving = fresh && cue !== "bite" ? fresh.tooth : null;
  const open = spots.filter((spot) => !pulled.includes(spot.index) && spot.index !== tugging).map((spot) => spot.index);
  // The teeth grow in, and glint, in a wave from one corner of the mouth to the other.
  const order = new Map([...spots].sort((a, b) => a.x - b.x).map((spot, place) => [spot.index, place]));
  const drawn = (spot) => (
    <Tooth key={spot.index} spot={spot} spots={spots} open={open} order={order.get(spot.index)} paint={paint}
      gold={spot.index === golden && pulled.includes(spot.index)}
      state={spot.index === tugging ? "tug" : !pulled.includes(spot.index) ? "in" : spot.index === leaving ? "leaving" : "out"}
      interactive={interactive} label={toothLabel(spot)} onPull={onPull} />
  );
  const upper = spots.filter((spot) => spot.jaw === "upper");
  const TurnIcon = turn > 0 ? ArrowCounterClockwise : ArrowClockwise;
  const StingIcon = stingIcons[sting?.kind];

  return (
    <section className="chomp-table" data-phase={phase} data-mood={mood} data-fresh={cue} data-beat={fresh?.beat} data-fit={fit}
      data-sting={phase === "bitten" && sting ? sting.kind : undefined} data-tug={tugging == null ? undefined : ""}
      style={tug ? { "--tug": `${tug}ms` } : undefined}>
      <svg className="chomp-paint" width="0" height="0" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id={paint.cream} x1="0" y1="0" x2="0.35" y2="1">
            <stop offset="0" stopColor="#fffdf6" /><stop offset=".55" stopColor="#f6e7c4" /><stop offset="1" stopColor="#dfc48c" />
          </linearGradient>
          <linearGradient id={paint.gold} x1="0" y1="0" x2="0.35" y2="1">
            <stop offset="0" stopColor="#fff3c4" /><stop offset=".5" stopColor="#ffce61" /><stop offset="1" stopColor="#ba841f" />
          </linearGradient>
        </defs>
      </svg>
      <img className="chomp-felt" src={`${art}/felt.webp`} alt="" draggable={false} />
      {/* A flash of light over the felt: white for a bite, warm for the golden tooth and the dragon's breath. */}
      {["bite", "gold", "fire"].includes(cue) && <i className="chomp-flash" key={`flash-${fresh.key}`} data-cue={cue} aria-hidden="true" />}
      {cue === "swish" && <svg className="chomp-wind" key={`wind-${fresh.key}`} data-turn={turn ?? 1} viewBox="0 0 220 100"
        preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path pathLength="1" d="M6 34 C60 10 150 14 214 40" />
        <path pathLength="1" d="M10 56 C70 38 150 40 210 62" />
        <path pathLength="1" d="M16 78 C74 64 146 66 204 84" />
      </svg>}
      {/* A long round tag has no room for the turn arrow between a phone's corner cards. */}
      {round && <p className="chomp-round" data-long={letterWidth(round) > 18 ? "" : undefined}>
        {turn != null && <span className="chomp-round-turn" key={turn} aria-hidden="true"><TurnIcon weight="bold" /></span>}
        {round}
      </p>}
      <div className="chomp-dragon" role="group" aria-label={label}>
        {cue === "bite" && <svg className="chomp-burst" key={`burst-${fresh.key}`} viewBox="-100 -100 200 200" preserveAspectRatio="none"
          aria-hidden="true" focusable="false">
          <polygon className="burst-outer" points={star} />
          <polygon className="burst-inner" points={star} />
        </svg>}
        <div className="chomp-body">
          {/* What the dragon does once (a flinch, a roar, a snap) moves this, so its breathing never stops. */}
          <div className="chomp-react">
            {/* Both pictures stay loaded, so the mouth snaps shut without a blink. */}
            <img className="chomp-face" data-face="open" src={`${art}/dragon-open.webp`} width="943" height="1150" alt="" draggable={false} />
            <img className="chomp-face" data-face="shut" src={`${art}/dragon-shut.webp`} width="959" height="1007" alt="" draggable={false} />
            {!shut && <>
              {/* The teeth grow in again with every round. The upper ones come first, behind the lip. */}
              <div className="chomp-teeth" key={roundKey} aria-hidden={phase === "idle" ? "true" : undefined}>
                {upper.map(drawn)}
                {upper.length > 0 && <span className="chomp-lip" aria-hidden="true">
                  <img src={`${art}/dragon-open.webp`} width="943" height="1150" alt="" draggable={false} style={{ clipPath: lip }} />
                </span>}
                {spots.filter((spot) => spot.jaw === "lower").map(drawn)}
              </div>
              {/* An impatient dragon: its eyes glow and steam curls from its nostrils. */}
              {eyes.map(([x, y]) => <i key={x} className="chomp-glare" style={{ left: `${x}%`, top: `${y}%` }} aria-hidden="true" />)}
              {nostrils.map(([x, y], side) => (
                <i key={x} className="chomp-steam" style={{ left: `${x}%`, top: `${y}%`, "--side": side ? 1 : -1 }} aria-hidden="true" />
              ))}
            </>}
            {/* A bite knocks the teeth that were still in clean out of the mouth. */}
            {cue === "bite" && <div className="chomp-scatter" key={`scatter-${fresh.key}`} aria-hidden="true">
              {spots.filter((spot) => !gone.includes(spot.index)).map((spot) => (
                <svg key={spot.index} className="chomp-flying" viewBox="0 0 60 80" focusable="false" style={{
                  left: `${spot.x}%`, top: `${spot.body[1]}%`,
                  "--out": `${Math.round((spot.x - 50) * 16 + (scatter(spot.index, 1) - 0.5) * 260)}%`,
                  "--up": `${-Math.round(120 + scatter(spot.index, 2) * 190)}%`,
                  "--spin": `${Math.round((spot.x < 50 ? -1 : 1) * (220 + scatter(spot.index, 3) * 420))}deg`,
                  "--wait": `${Math.round(scatter(spot.index, 4) * 90)}ms`,
                }}>
                  <path d={tooth} fill={`url(#${paint.cream})`} />
                  <path className="chomp-tooth-rim" d={tooth} />
                </svg>
              ))}
            </div>}
            {cue === "fire" && <svg className="chomp-fire" key={`fire-${fresh.key}`} viewBox="0 0 200 220" aria-hidden="true" focusable="false">
              <path d={flame} className="flame flame-outer" />
              <path d={flame} className="flame flame-middle" />
              <path d={flame} className="flame flame-inner" />
            </svg>}
          </div>
        </div>
        {cue === "bite" && slam && <p className="chomp-slam" key={`slam-${fresh.key}`} aria-hidden="true"
          style={{ "--letters": letterWidth(slam) }}>{slam}</p>}
        {/* What this bite brings on top stays pinned over the dragon's head until the next round. */}
        {phase === "bitten" && sting && <p className="chomp-sting">
          <StingIcon size="1.05em" weight="fill" aria-hidden="true" />{sting.name}
        </p>}
      </div>
      {seats.length > 0 && <ul className="chomp-seats" data-fit={fit} aria-hidden="true">
        {seats.map(({ name, spot, active, bites, lone, splashed }, seat) => (
          <li key={lone ? "lone" : name} className={`chomp-seat${lone ? " chomp-seat-lone" : ""}`} data-active={active ? "" : undefined}
            data-side={spot.side} data-corner={spot.corner ?? undefined}
            style={{ "--across": spot.across, "--down": spot.down, "--wide": spot.wide, "--tall": spot.tall, "--tilt": `${spot.tilt}deg`, "--seat": seat }}>
            <span className="chomp-seat-name" style={{ "--fit": nameFit(name) }}>{name}</span>
            {bites > 0 && <span className="chomp-seat-bites"><ToothIcon size={13} weight="fill" />{bites}</span>}
            {splashed && <span className="chomp-seat-splash"><Drop size={14} weight="fill" /></span>}
          </li>
        ))}
      </ul>}
    </section>
  );
}
