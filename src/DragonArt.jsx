import { useId } from "react";
import { Tooth as ToothIcon } from "@phosphor-icons/react";
import { toothSpots } from "./dragon-art.mjs";

// The dragon at the table, from the host's own design: a felt table, the dragon's picture with its mouth
// open on six empty sockets, our teeth standing in them, and the friends' name cards round it. A second
// picture shows the dragon with its mouth snapped shut. Everything that moves is moved by the style sheet
// from the data attributes set here, so a device that asks for less motion simply sees the table as it is.

const spots = toothSpots();
const art = "/art/dragon";
// A tooth is drawn 12.3% of the picture wide and 13.4% high, its tip 12% above its socket.
const toothWidth = 12.3;
const tooth = "M30 3 C36.5 3 44 17 49.5 33 C54 46 57 58.5 56 66 C55 74.5 44 77 30 77 C16 77 5 74.5 4 66 C3 58.5 6 46 10.5 33 C16 17 23.5 3 30 3 Z";
// A ball of fire with three tongues, drawn round the point it bursts from (100, 150).
const flame = "M100 6 C112 34 134 46 132 78 C146 62 152 44 150 26 C176 58 192 96 186 136 C180 180 144 212 100 212 "
  + "C56 212 20 180 14 136 C8 96 24 58 50 26 C48 44 54 62 68 78 C66 46 88 34 100 6 Z";

// A long name is written smaller so it fits its card: eight letters fit at full size, and a kana or kanji
// character is nearly as wide as two.
function nameFit(name) {
  const letters = [...name].reduce((sum, letter) => sum + (letter.codePointAt(0) > 0x2e7f ? 1.8 : 1), 0);
  return Math.max(0.58, Math.min(1, 8 / letters));
}

// `state` is "in", "tug" while it is tugged, "leaving" as it comes out and "out" once it is gone.
function Tooth({ spot, state, gold, paint, interactive, label, onPull }) {
  const wide = spot.to - spot.from;
  return (
    <button type="button" className="chomp-tooth" data-index={spot.index} data-state={state} data-kind={gold ? "gold" : undefined}
      disabled={!interactive || state !== "in"} aria-label={label}
      style={{
        left: `${spot.from}%`, width: `${wide}%`, top: `${spot.top}%`, height: `${spot.tall}%`,
        "--at": `${(spot.x - spot.from) / wide * 100}%`, "--wide": `${toothWidth / wide * 100}%`,
        "--lean": `${spot.angle}deg`, "--order": spot.index,
      }}
      // A click without a pointer came from the keyboard, so the keyboard's place can follow the pull.
      onClick={(event) => onPull(spot.index, event.detail === 0)}
      // A held key pulls one tooth, not one for every friend in turn.
      onKeyDown={(event) => { if (event.repeat && (event.key === "Enter" || event.key === " ")) event.preventDefault(); }}>
      <span className="chomp-tooth-lean">
        <svg className="chomp-tooth-art" viewBox="0 0 60 80" aria-hidden="true" focusable="false">
          <path d={tooth} fill={`url(#${gold ? paint.gold : paint.cream})`} />
          <path className="chomp-tooth-rim" d={tooth} />
          <path className="chomp-tooth-shine" d="M24 15 C19 26 14.5 40 13 53" />
        </svg>
        {gold && state === "leaving" && [0, 1, 2, 3, 4, 5].map((index) => (
          <i key={index} className="gold-spark" style={{ "--turn": `${index * 60 - 90}deg` }} />
        ))}
      </span>
    </button>
  );
}

// `phase` is "idle" on the setup screen, "pull" while the friends pull teeth, "bitten" once the dragon has
// bitten and "over" at the end. `pulled` lists this round's pulled teeth and `golden` is the golden tooth.
// `fresh` is the change that has just happened on this screen ({ cue, tooth, key, beat }), so it can be shown
// moving, and `tugging` is the tooth being tugged before the table learns what it does. `seats` are the name
// cards: { name, spot, active, bites, lone }, with `fit` saying where they all fit ("all", "wide" or "none").
export function DragonTable({
  phase = "idle", pulled = [], golden = null, mood = "calm", fresh = null, tugging = null, tug = 0,
  interactive = false, onPull = () => {}, toothLabel = () => "", label, round = null, roundKey = 0,
  seats = [], fit = "all", size,
}) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  const paint = { cream: `tooth-${id}`, gold: `gold-${id}` };
  const shut = phase === "bitten" || phase === "over";
  const leaving = fresh && fresh.cue !== "bite" ? fresh.tooth : null;

  return (
    <section className="chomp-table" data-phase={phase} data-mood={mood} data-size={size} data-fresh={fresh?.cue}
      data-beat={fresh?.beat} data-tug={tugging == null ? undefined : ""} style={tug ? { "--tug": `${tug}ms` } : undefined}>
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
      {round && <p className="chomp-round">{round}</p>}
      <div className="chomp-dragon" role="group" aria-label={label}>
        <div className="chomp-body">
          {/* Both pictures stay loaded, so the mouth snaps shut without a blink. */}
          <img className="chomp-face" data-face="open" src={`${art}/dragon-open.webp`} width="943" height="1150" alt="" draggable={false} />
          <img className="chomp-face" data-face="shut" src={`${art}/dragon-shut.webp`} width="959" height="1007" alt="" draggable={false} />
          {/* The teeth grow in again with every round. */}
          {!shut && <div className="chomp-teeth" key={roundKey}>
            {spots.map((spot) => (
              <Tooth key={spot.index} spot={spot} paint={paint} gold={spot.index === golden && pulled.includes(spot.index)}
                state={spot.index === tugging ? "tug" : !pulled.includes(spot.index) ? "in" : spot.index === leaving ? "leaving" : "out"}
                interactive={interactive} label={toothLabel(spot.index)} onPull={onPull} />
            ))}
          </div>}
          {fresh?.cue === "fire" && <svg className="chomp-fire" key={fresh.key} viewBox="0 0 200 220" aria-hidden="true" focusable="false">
            <path d={flame} className="flame flame-outer" />
            <path d={flame} className="flame flame-middle" />
            <path d={flame} className="flame flame-inner" />
          </svg>}
        </div>
      </div>
      {seats.length > 0 && <ul className="chomp-seats" data-fit={fit} aria-hidden="true">
        {seats.map(({ name, spot, active, bites, lone }) => (
          <li key={lone ? "lone" : name} className={`chomp-seat${lone ? " chomp-seat-lone" : ""}`} data-active={active ? "" : undefined}
            data-side={spot.side} data-corner={spot.corner ?? undefined}
            style={{ "--across": spot.across, "--down": spot.down, "--wide": spot.wide, "--tall": spot.tall, "--tilt": `${spot.tilt}deg` }}>
            <span className="chomp-seat-name" style={{ "--fit": nameFit(name) }}>{name}</span>
            {bites > 0 && <span className="chomp-seat-bites"><ToothIcon size={13} weight="fill" />{bites}</span>}
          </li>
        ))}
      </ul>}
    </section>
  );
}
