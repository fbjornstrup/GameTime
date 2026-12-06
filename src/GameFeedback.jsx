import { Cards, Check, CircleNotch, Play, UsersThree } from "@phosphor-icons/react";
import { useLanguage } from "./Language.jsx";

export function GameJourney({ page, party }) {
  const { t } = useLanguage();
  const steps = [
    { id: "make", icon: Cards },
    ...(!party ? [{ id: "teams", icon: UsersThree }] : []),
    { id: "play", icon: Play },
  ];
  const active = page === "play" ? steps.length - 1 : page === "setup" && !party ? 1 : 0;

  return (
    <ol className="game-journey" aria-label={t("journey.label")}>
      {steps.map(({ id, icon: Icon }, index) => (
        <li key={id} aria-current={index === active ? "step" : undefined}
          className={index < active ? "step-complete" : undefined}>
          {index < active ? <Check size={18} aria-hidden="true" /> : <Icon size={18} aria-hidden="true" />}
          <span>{t(`journey.${id}`)}</span>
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
