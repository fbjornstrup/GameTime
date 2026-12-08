import { useId } from "react";
import { jawGap, mouthPath, restSpot, toothLayout, upperLipPath } from "./dragon-art.mjs";

// The dragon, drawn front on, lying with its head on its paws and its mouth wide open.
// Everything that moves is moved by the style sheet from the data attributes set here, so a device
// that asks for less motion simply sees the dragon as it is.

const mirror = (x) => 400 - x;
const tail = "M300 136 C336 122 370 100 372 66";
const spade = "M372 20 C386 34 392 48 382 60 L372 54 L362 60 C352 48 358 34 372 20 Z";
const frill = "M72 104 L14 68 L38 116 L4 126 L40 152 L10 178 L58 184 Z";
const frillRibs = "M66 142 L16 72 M66 142 L8 128 M66 142 L14 176";
const horn = "M134 80 C120 46 94 20 56 8 C82 32 98 60 104 96 Z";
const hornRidges = "M118 66 C112 72 108 78 106 84 M104 46 C98 52 94 56 92 62 M88 30 C84 34 80 38 78 42";
const head = "M22 300 C14 250 22 200 46 168 C58 124 92 84 140 66 C168 56 232 56 260 66 C308 84 342 124 354 168 C378 200 386 250 378 300 Z";
const snout = "M168 128 C160 160 158 196 166 228 Q200 246 234 228 C242 196 240 160 232 128 Q200 118 168 128 Z";
const brow = "M94 120 C120 98 160 100 184 120 C160 114 124 114 100 132 Z";
const eye = "M104 146 C116 120 158 116 178 140 C162 164 122 166 104 146 Z";
const jowl = "M18 196 C36 204 50 236 50 256 C50 280 38 300 22 312 C10 276 8 230 18 196 Z";
const jaw = "M24 300 L40 306 Q200 398 360 306 L376 300 C380 350 310 428 200 432 C90 428 20 350 24 300 Z";
const paw = "M28 440 C26 410 48 388 82 388 C116 388 138 410 136 440 Z";
const tongue = "M128 326 C150 300 250 300 272 326 C262 350 232 362 200 362 C168 362 138 350 128 326 Z";
const flame = "M200 244 C244 278 266 332 240 382 C228 404 212 408 200 428 C188 408 172 404 160 382 C134 332 156 278 200 244 Z";
const flip = () => "translate(400 0) scale(-1 1)";
// The coins of the hoard: [x, y, radius], from the back of the heap to the front.
const hoard = [[166, 426, 15], [234, 428, 14], [200, 420, 16], [180, 436, 16], [222, 437, 15], [150, 440, 13],
  [252, 440, 13], [200, 434, 17], [192, 442, 14], [214, 444, 13]];

const toothLength = (tooth) => tooth.fang ? 40 : tooth.jaw === "upper" ? 31 : 27;

// The tooth's outline from its root: down for the upper jaw, up for the lower one, unless `way` says.
function toothPath(tooth, way = tooth.jaw === "upper" ? 1 : -1) {
  const width = tooth.fang ? 25 : 24;
  const length = toothLength(tooth);
  const half = width / 2;
  return `M${-half} 0 C${-half} ${way * length * 0.45} ${-width * 0.16} ${way * length * 0.82} 0 ${way * length} ` +
    `C${width * 0.16} ${way * length * 0.82} ${half} ${way * length * 0.45} ${half} 0 Z`;
}

function Tooth({ tooth, pulled, biter, tugging, interactive, label, onPull, onLook }) {
  const way = tooth.jaw === "upper" ? 1 : -1;
  const place = `translate(${tooth.x} ${tooth.y}) rotate(${tooth.angle})`;
  if (pulled) {
    return <g transform={place} className="dragon-socket">
      <ellipse className="socket-gum" cx="0" cy={way * 3} rx="10" ry="5.5" /><ellipse cx="0" cy={way * 3.5} rx="5" ry="2.6" />
    </g>;
  }
  const length = toothLength(tooth);
  const press = interactive ? {
    role: "button",
    tabIndex: 0,
    "aria-label": label,
    onClick: () => onPull(tooth.index, false),
    // The second argument says the tooth was pulled from the keyboard, so the keyboard's place can follow.
    onKeyDown: (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      // A held key repeats: it pulls one tooth, not one for every friend in turn.
      if (!event.repeat) onPull(tooth.index, true);
    },
    onPointerEnter: () => onLook(tooth),
    onFocus: () => onLook(tooth),
  } : { "aria-hidden": true };
  return (
    <g transform={place} className={`dragon-tooth${biter ? " is-biter" : ""}${tugging ? " is-tugging" : ""}`} data-jaw={tooth.jaw} data-index={tooth.index}
      style={{ "--order": tooth.index }} {...press}>
      {/* A finger needs room: the tap area is as wide as the gap to the next tooth and taller than the tooth. */}
      <rect className="tooth-reach" x={-tooth.reach / 2 + 1} width={tooth.reach - 2}
        y={way > 0 ? -10 : -length - 16} height={length + 26} rx="12" />
      <rect className="tooth-focus" x={-17} width={34} y={way > 0 ? -8 : -length - 8} height={length + 16} rx="12" />
      {/* The body grows in; the inner group wiggles under the mouse, so neither movement restarts the other. */}
      <g className="tooth-body"><g className="tooth-wiggle">
        <path className="tooth-shape" d={toothPath(tooth)} />
        <path className="tooth-shine" d={`M${-6} ${way * 4} C${-7} ${way * length * 0.4} ${-4} ${way * length * 0.62} ${-1} ${way * length * 0.74}`} />
      </g></g>
    </g>
  );
}

// A tooth pulled this round, lying on its side on the hoard. The one that has just come out (`landing`)
// flies there from where the tug left it in the mouth, turning over once; the golden tooth throws sparks
// and stays gold. The flight turns about the resting place itself, so nothing else may sit in its group.
function RestingTooth({ tooth, order, gold, landing }) {
  const spot = restSpot(order);
  const length = toothLength(tooth);
  const way = tooth.jaw === "upper" ? 1 : -1;
  // The middle of the tooth at the end of its tug (10 units out of the gum, stretched by 8%), measured
  // from where it comes to rest.
  const turn = tooth.angle * Math.PI / 180;
  const reach = way * (10 + length * 1.08 / 2);
  const from = {
    "--from-x": `${tooth.x - Math.sin(turn) * reach - spot.x}px`,
    "--from-y": `${tooth.y + Math.cos(turn) * reach - spot.y}px`,
    "--from-turn": `${tooth.angle + (way < 0 ? 180 : 0) - spot.angle}deg`,
    "--spin": `${tooth.x < 200 ? 360 : -360}deg`,
    transformOrigin: `${spot.x}px ${spot.y}px`,
  };
  return (
    <>
      <g className={`tooth-rest${landing ? " is-landing" : ""}`} data-kind={gold ? "gold" : undefined} style={landing ? from : undefined}>
        <g transform={`translate(${spot.x} ${spot.y}) rotate(${spot.angle}) scale(.7) translate(0 ${-length / 2})`}>
          <path className="tooth-shape" d={toothPath(tooth, 1)} />
        </g>
      </g>
      {landing && gold && [0, 1, 2, 3, 4].map((index) => (
        <circle key={index} className="gold-spark" cx={tooth.x} cy={tooth.y} r="3" style={{ "--turn": `${index * 72}deg` }} />
      ))}
    </>
  );
}

// The den round the dragon: a rocky overhang with stalactites, rock at the walls, a ledge with a few stones
// and embers drifting up. Drawn square and cropped to fit, so the rock stays in view in a phone's tall den
// and in the wider dens of the setup and results.
const stalactites = [[52, 100], [108, 84], [332, 84], [388, 100]];
export function DenScenery() {
  return (
    <svg className="den-scenery" viewBox="0 0 440 440" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <path className="den-rock-back" d="M0 0 H440 V64 C424 68 416 104 404 106 C392 108 388 76 372 74 C350 72 344 92 326 92 C306 92 300 68 280 66 C250 64 236 78 220 78 C204 78 190 64 160 66 C140 68 134 92 114 92 C96 92 90 72 68 74 C52 76 48 108 36 106 C24 104 16 68 0 64 Z" />
      <path className="den-rock-back" d="M0 118 C22 160 28 236 16 296 C10 334 14 366 0 392 Z M440 118 C418 160 412 236 424 296 C430 334 426 366 440 392 Z" />
      <path className="den-rock" d="M0 0 H440 V26 C426 28 414 38 400 44 L388 100 L376 46 C368 40 362 34 350 34 C340 34 338 48 340 54 L332 84 L322 54 C316 44 306 30 284 30 C262 30 250 40 220 40 C190 40 178 30 156 30 C134 30 124 44 118 54 L108 84 L100 54 C102 48 100 34 90 34 C78 34 72 40 64 46 L52 100 L40 44 C26 38 14 28 0 26 Z" />
      <path className="den-crack" d="M150 12 l12 9 l-5 9 M286 10 l-9 10 l6 8 M214 22 l8 -6" />
      <g className="den-dust">
        {[...stalactites, [220, 44]].map(([x, y], index) => (
          <circle key={index} cx={x} cy={y} r={index === 4 ? 2.4 : 3} style={{ "--wait": `${index * 60}ms` }} />
        ))}
      </g>
      <path className="den-rock" d="M0 440 V398 C30 392 52 404 80 401 C120 397 150 410 220 410 C290 410 320 397 360 401 C388 404 410 392 440 398 V440 Z" />
      <g className="den-stones">
        <path d="M30 440 C26 418 46 406 68 410 C88 414 96 430 92 440 Z" />
        <path d="M88 440 C88 430 98 424 108 426 C118 428 120 436 120 440 Z" />
        <path d="M410 440 C414 418 394 406 372 410 C352 414 344 430 348 440 Z" />
        <path d="M352 440 C352 430 342 424 332 426 C322 428 320 436 320 440 Z" />
      </g>
      <g className="den-embers">
        {[[80, 370, 0], [140, 320, 1.6], [300, 350, 0.8], [360, 300, 2.4], [190, 250, 3.2], [262, 226, 4]].map(([x, y, wait], index) => (
          <circle key={index} cx={x} cy={y} r={index % 2 ? 2.2 : 3} style={{ "--wait": `${wait}s` }} />
        ))}
      </g>
    </svg>
  );
}

// `phase` is "idle" on the setup screen, "pull" while the friends pull teeth and "bitten" once it has bitten.
// `pulled` lists this round's pulled teeth in the order they came out, and `golden` is the golden tooth.
// `fresh` is the change that has just happened on this screen ({ cue, tooth, key }), so it can be shown moving.
// `tugging` is the tooth being tugged before the table learns what it does.
export function DragonArt({
  teeth, pulled = [], golden = null, mood = "calm", phase = "idle", biter = null, fresh = null, tugging = null,
  interactive = false, look = null, onLook = () => {}, onPull = () => {}, toothLabel = () => "", label, round = 0,
}) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  const layout = toothLayout(teeth);
  const upper = layout.filter((tooth) => tooth.jaw === "upper");
  const lower = layout.filter((tooth) => tooth.jaw === "lower");
  const landing = fresh && fresh.cue !== "bite" ? fresh.tooth : null;
  const lookX = look ? Math.max(-1, Math.min(1, (look.x - 200) / 150)) : 0;
  const lookY = look ? Math.max(-1, Math.min(1, (look.y - 170) / 160)) : 0;
  const ref = (name) => `url(#${name}-${id})`;
  const tooth = (entry) => (
    <Tooth key={entry.index} tooth={entry} pulled={pulled.includes(entry.index)} biter={biter === entry.index}
      tugging={tugging === entry.index} interactive={interactive && !pulled.includes(entry.index)} label={toothLabel(entry.index)} onPull={onPull} onLook={onLook} />
  );

  return (
    <svg className="dragon-art" viewBox="0 0 400 440" role="group" aria-label={label}
      data-mood={mood} data-phase={phase} data-fresh={fresh?.cue} data-beat={fresh?.beat} data-tug={tugging == null ? undefined : ""}
      style={{ "--look-x": lookX, "--look-y": lookY }} onPointerLeave={interactive ? () => onLook(null) : undefined}>
      <defs>
        <linearGradient id={`horn-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffbf2" /><stop offset="1" stopColor="#e6cf9c" />
        </linearGradient>
        <linearGradient id={`skin-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4277c0" /><stop offset="1" stopColor="#2a5794" />
        </linearGradient>
        <linearGradient id={`jaw-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3467ab" /><stop offset="1" stopColor="#21457b" />
        </linearGradient>
        <linearGradient id={`mouth-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#081833" /><stop offset="1" stopColor="#132b52" />
        </linearGradient>
        <radialGradient id={`glow-${id}`}>
          <stop offset="0" stopColor="#ffe7a8" stopOpacity="1" />
          <stop offset=".35" stopColor="#f5b84a" stopOpacity=".55" />
          <stop offset="1" stopColor="#f2a43a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`iris-${id}`} cx=".5" cy=".45" r=".6">
          <stop offset="0" stopColor="#fff0b8" /><stop offset=".55" stopColor="#f2c35f" /><stop offset="1" stopColor="#c58b2a" />
        </radialGradient>
        <clipPath id={`mouthclip-${id}`}><path d={mouthPath} /></clipPath>
        <clipPath id={`eyeclip-${id}`}><path d={eye} /><path d={eye} transform={flip()} /></clipPath>
      </defs>

      <g className="dragon-breath">
        <g className="dragon-shake">
          <g className="dragon-tail">
            <path d={tail} className="dragon-tail-line" />
            <path d={tail} className="dragon-tail-skin" />
            <path d={spade} className="dragon-spade" />
          </g>
          <path className="dragon-neck" d="M110 250 C100 330 70 400 52 440 L348 440 C330 400 300 330 290 250 Z" />
          <path className="dragon-chest" d="M150 400 Q200 386 250 400 M136 420 Q200 404 264 420" />
          <g className="dragon-frill" data-side="left"><path d={frill} /><path className="dragon-rib" d={frillRibs} /></g>
          <g className="dragon-frill" data-side="right"><g transform={flip()}><path d={frill} /><path className="dragon-rib" d={frillRibs} /></g></g>
          <g className="dragon-horns" fill={ref("horn")}>
            <path d={horn} /><path className="dragon-ridge" d={hornRidges} />
            <g transform={flip()}><path d={horn} /><path className="dragon-ridge" d={hornRidges} /></g>
          </g>
          <g className="dragon-spikes">
            <path d="M174 68 L184 40 L198 62 Z" /><path d="M188 62 L200 28 L212 62 Z" /><path d="M202 62 L216 40 L226 68 Z" />
          </g>

          <g className="dragon-head">
            <path d={head} fill={ref("skin")} className="dragon-skin" />
            <path className="dragon-scales" d="M150 88 q10 9 20 0 q10 9 20 0 q10 9 20 0 q10 9 20 0 q10 9 20 0 M164 104 q9 8 18 0 q9 8 18 0 q9 8 18 0" />
            <path className="dragon-snout" d={snout} />
            <path className="dragon-scales" d="M180 150 q20 8 40 0 M178 172 q22 8 44 0" />
            <g className="dragon-brow" data-side="left"><path d={brow} /></g>
            <g className="dragon-brow" data-side="right"><path d={brow} transform={flip()} /></g>
            <g className="dragon-eyes">
              <path className="dragon-eye" d={eye} fill={ref("iris")} />
              <path className="dragon-eye" d={eye} fill={ref("iris")} transform={flip()} />
              <g clipPath={ref("eyeclip")}>
                <g className="dragon-pupils">
                  <ellipse className="dragon-pupil" cx="142" cy="142" rx="5" ry="14" />
                  <ellipse className="dragon-pupil" cx={mirror(142)} cy="142" rx="5" ry="14" />
                  <circle className="dragon-glint" cx="151" cy="133" r="3.6" />
                  <circle className="dragon-glint" cx={mirror(133)} cy="133" r="3.6" />
                </g>
                <rect className="dragon-lid" x="100" y="114" width="82" height="54" />
                <rect className="dragon-lid" x={mirror(182)} y="114" width="82" height="54" />
              </g>
              <path className="dragon-eye-line" d={eye} />
              <path className="dragon-eye-line" d={eye} transform={flip()} />
            </g>
            <ellipse className="dragon-nostril" cx="184" cy="210" rx="7" ry="4.5" transform="rotate(-25 184 210)" />
            <ellipse className="dragon-nostril" cx="216" cy="210" rx="7" ry="4.5" transform="rotate(25 216 210)" />
            <g className="dragon-smoke">
              {[0, 1, 2].flatMap((index) => [
                <circle key={`l${index}`} cx="182" cy="202" r="7" style={{ "--drift": "-16px", "--wait": `${index * 0.9}s` }} />,
                <circle key={`r${index}`} cx="218" cy="202" r="7" style={{ "--drift": "16px", "--wait": `${index * 0.9 + 0.45}s` }} />,
              ])}
            </g>

            {phase === "asleep" && <g className="dragon-snore">
              {[0, 1, 2].map((index) => <text key={index} x={232 + index * 8} y={200 - index * 6}
                style={{ "--wait": `${index * 1.4}s`, fontSize: `${38 + index * 10}px` }}>z</text>)}
            </g>}

            <path className="dragon-mouth" d={mouthPath} fill={ref("mouth")} />
            <g className="dragon-inside" clipPath={ref("mouthclip")}>
              <ellipse className="dragon-throat" cx="200" cy="300" rx="72" ry="34" />
              <circle className="dragon-glow" cx="200" cy="300" r="120" fill={ref("glow")} />
              <path className="dragon-tongue" d={tongue} />
              <path className="dragon-tongue-line" d="M200 318 C198 334 200 346 200 358" />
            </g>
            <g className="dragon-teeth" key={`upper-${round}`}>{upper.map(tooth)}</g>
            <path className="dragon-lip" d={upperLipPath} />
            <path className="dragon-jowl" d={jowl} />
            <path className="dragon-jowl" d={jowl} transform={flip()} />
          </g>

          <g className="dragon-jaw" style={{ "--gap": `${-jawGap}px` }}>
            <path d={jaw} fill={ref("jaw")} className="dragon-skin" />
            <path className="dragon-chin" d="M78 352 Q200 420 322 352 M106 380 Q200 430 294 380" />
            <g className="dragon-teeth" key={`lower-${round}`}>{lower.map(tooth)}</g>
            <path className="dragon-lip" d="M40 306 Q200 398 360 306" />
          </g>

          {fresh?.cue === "fire" && <g className="dragon-fire" key={`fire-${fresh.key}`}>
            <path d={flame} className="flame flame-outer" />
            <path d={flame} className="flame flame-middle" />
            <path d={flame} className="flame flame-inner" />
          </g>}

          {/* The dragon's hoard: a heap of gold between its paws, with a glint now and then. */}
          <g className="dragon-hoard" aria-hidden="true">
            {hoard.map(([x, y, r], index) => <ellipse key={index} cx={x} cy={y} rx={r} ry={r * 0.42} />)}
            <path className="hoard-glint" d="M236 404 l3 9 l9 3 l-9 3 l-3 9 l-3 -9 l-9 -3 l9 -3 Z" />
          </g>
          <g className="dragon-paw"><path d={paw} />
            <path className="dragon-talon" d="M44 430 C44 444 52 450 60 448 C56 442 56 436 58 430 Z M76 432 C76 446 84 452 92 450 C88 444 88 438 90 432 Z M108 430 C108 444 116 450 124 448 C120 442 120 436 122 430 Z" />
          </g>
          <g className="dragon-paw" transform={flip()}><path d={paw} />
            <path className="dragon-talon" d="M44 430 C44 444 52 450 60 448 C56 442 56 436 58 430 Z M76 432 C76 446 84 452 92 450 C88 444 88 438 90 432 Z M108 430 C108 444 116 450 124 448 C120 442 120 436 122 430 Z" />
          </g>
          {/* This round's pulled teeth on the hoard, in the order they came out. */}
          <g className="tooth-pile">
            {pulled.map((index, order) => (
              <RestingTooth key={index} tooth={layout[index]} order={order}
                gold={index === golden} landing={index === landing} />
            ))}
          </g>
        </g>
      </g>
    </svg>
  );
}
