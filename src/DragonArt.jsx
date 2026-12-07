import { useId } from "react";
import { jawGap, mouthPath, toothLayout, upperLipPath } from "./dragon-art.mjs";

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

function toothPath(tooth) {
  const width = tooth.fang ? 25 : 24;
  const length = tooth.fang ? 40 : tooth.jaw === "upper" ? 31 : 27;
  const way = tooth.jaw === "upper" ? 1 : -1;
  const half = width / 2;
  return `M${-half} 0 C${-half} ${way * length * 0.45} ${-width * 0.16} ${way * length * 0.82} 0 ${way * length} ` +
    `C${width * 0.16} ${way * length * 0.82} ${half} ${way * length * 0.45} ${half} 0 Z`;
}

function Tooth({ tooth, pulled, biter, interactive, label, onPull, onLook }) {
  const way = tooth.jaw === "upper" ? 1 : -1;
  const place = `translate(${tooth.x} ${tooth.y}) rotate(${tooth.angle})`;
  if (pulled) {
    return <g transform={place} className="dragon-socket">
      <ellipse className="socket-gum" cx="0" cy={way * 3} rx="10" ry="5.5" /><ellipse cx="0" cy={way * 3.5} rx="5" ry="2.6" />
    </g>;
  }
  const length = tooth.fang ? 40 : tooth.jaw === "upper" ? 31 : 27;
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
    <g transform={place} className={`dragon-tooth${biter ? " is-biter" : ""}`} data-jaw={tooth.jaw} data-index={tooth.index}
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

// The tooth that has just come out, flying off. Gold when it was the golden tooth.
function FlyingTooth({ tooth, kind }) {
  const away = tooth.x < 200 ? -1 : 1;
  return (
    <g className="tooth-flight" data-kind={kind} style={{ "--away": `${away * (40 + Math.abs(tooth.x - 200) * 0.3)}px`, "--spin": `${away * 260}deg` }}>
      <g transform={`translate(${tooth.x} ${tooth.y}) rotate(${tooth.angle})`}>
        <path className="tooth-shape" d={toothPath(tooth)} />
      </g>
      {kind === "gold" && [0, 1, 2, 3, 4].map((index) => (
        <circle key={index} className="gold-spark" cx={tooth.x} cy={tooth.y} r="3" style={{ "--turn": `${index * 72}deg` }} />
      ))}
    </g>
  );
}

// `phase` is "idle" on the setup screen, "pull" while the friends pull teeth and "bitten" once it has bitten.
// `fresh` is the change that has just happened on this screen ({ cue, tooth, key }), so it can be shown moving.
export function DragonArt({
  teeth, pulled = [], mood = "calm", phase = "idle", biter = null, fresh = null, interactive = false,
  look = null, onLook = () => {}, onPull = () => {}, toothLabel = () => "", label, round = 0,
}) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  const layout = toothLayout(teeth);
  const upper = layout.filter((tooth) => tooth.jaw === "upper");
  const lower = layout.filter((tooth) => tooth.jaw === "lower");
  const flying = fresh && fresh.tooth != null && fresh.cue !== "bite" ? layout[fresh.tooth] : null;
  const lookX = look ? Math.max(-1, Math.min(1, (look.x - 200) / 150)) : 0;
  const lookY = look ? Math.max(-1, Math.min(1, (look.y - 170) / 160)) : 0;
  const ref = (name) => `url(#${name}-${id})`;
  const tooth = (entry) => (
    <Tooth key={entry.index} tooth={entry} pulled={pulled.includes(entry.index)} biter={biter === entry.index}
      interactive={interactive && !pulled.includes(entry.index)} label={toothLabel(entry.index)} onPull={onPull} onLook={onLook} />
  );

  return (
    <svg className="dragon-art" viewBox="0 0 400 440" role="group" aria-label={label}
      data-mood={mood} data-phase={phase} data-fresh={fresh?.cue} data-beat={fresh?.beat}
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
          {flying && <FlyingTooth key={`tooth-${fresh.key}`} tooth={flying} kind={fresh.cue} />}
        </g>
      </g>
    </svg>
  );
}
