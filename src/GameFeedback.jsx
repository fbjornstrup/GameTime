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
