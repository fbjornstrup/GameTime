import { Bird, BugBeetle, Butterfly, Cards, Cat, Check, CircleNotch, Cow, Dog, Fish, Horse, Play, Rabbit, UsersThree } from "@phosphor-icons/react";
import { useLanguage } from "./Language.jsx";

// The steps of making a game, shown in the header: each a round mark and its name, joined by a line that fills.
export function GameJourney({ page, party, onMake, onTeams }) {
  const { t } = useLanguage();
  const steps = [
    { id: "make", icon: Cards },
    ...(!party ? [{ id: "teams", icon: UsersThree }] : []),
    { id: "play", icon: Play },
  ];
  const active = page === "play" ? steps.length - 1 : page === "setup" && !party ? 1 : 0;
  const back = { make: onMake, teams: onTeams };

  return (
    <ol className="game-journey" aria-label={t("journey.label")} data-page={page}>
      {steps.map(({ id, icon: Icon }, index) => (
        <li key={id} aria-current={index === active ? "step" : undefined}
          className={index < active ? "step-complete" : undefined}>
          {index < active && back[id] ? (
            // A finished step that can be gone back to is a link; its name is read out even where only its mark shows.
            <button className="step-link" onClick={back[id]} aria-label={t(`journey.${id}`)}>
              <span className="step-mark" aria-hidden="true"><Check size={14} weight="bold" /></span>
              <span>{t(`journey.${id}`)}</span>
            </button>
          ) : <>
            <span className="step-mark" aria-hidden="true">
              {index < active ? <Check size={14} weight="bold" /> : <Icon size={14} weight={index === active ? "fill" : "regular"} />}
            </span>
            <span>{t(`journey.${id}`)}</span>
          </>}
        </li>
      ))}
    </ol>
  );
}

export function RoundProgress({ value, total, label }) {
  return (
    <div className="round-progress">
      <span>{label}</span>
      <progress value={value} max={total} aria-label={label} />
    </div>
  );
}

export function LoadingState({ children }) {
  return <p className="loading-state" role="status">
    <CircleNotch size={25} className="loading-icon" aria-hidden="true" />
    <span>{children}</span>
  </p>;
}

// Paper falling over the results: a short burst, never looping. Each piece has its own fixed path.
const confetti = Array.from({ length: 34 }, (_, index) => ({
  x: (index * 31 + 5) % 100,
  fall: 240 + (index * 53) % 260,
  drift: ((index * 47) % 140) - 70,
  spin: (index % 2 ? -1 : 1) * (300 + (index * 71) % 500),
  time: 1500 + (index * 97) % 1300,
  wait: (index * 61) % 520,
  shape: index % 3,
  color: index % 6,
}));

export function Celebration() {
  return (
    <div className="celebration" aria-hidden="true">
      {confetti.map(({ x, fall, drift, spin, time, wait, shape, color }, index) => (
        <i key={index} data-shape={shape} data-color={color} style={{ left: `${x}%`, "--fall": `${fall}px`, "--drift": `${drift}px`,
          "--spin": `${spin}deg`, animationDuration: `${time}ms`, animationDelay: `${wait}ms` }} />
      ))}
    </div>
  );
}

// Every player has an animal: on its score, its turn and the tiles it takes. Nine of them, one for each player
// a game can have.
export const mascots = [Cat, Bird, Fish, Rabbit, Butterfly, Dog, Horse, Cow, BugBeetle];

export function Mascot({ team, size = 22 }) {
  const Animal = mascots[team % mascots.length];
  return <span className={`mascot team-color-${team}`} aria-hidden="true"><Animal size={size} weight="fill" /></span>;
}

// A handful of paper bits thrown from a score that has just gone up.
export function ScoreBurst() {
  return (
    <span className="score-burst" aria-hidden="true">
      {Array.from({ length: 10 }, (_, index) => <i key={index} style={{ "--turn": `${index * 36 + 12}deg`, "--reach": `${34 + (index * 17) % 22}px` }} data-color={index % 3} />)}
    </span>
  );
}
