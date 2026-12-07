import { useEffect, useRef, useState } from "react";
import { Armchair, Check, HandPointing, SpeakerHigh, SpeakerSlash, UsersThree, Handshake } from "@phosphor-icons/react";
import { useLanguage } from "./Language.jsx";
import { soundMuteKey } from "./game-sounds.mjs";
import { motionOff } from "./motion.mjs";
import { createShuffleSounds, shuffleTicks } from "./shuffle-sounds.mjs";

const shuffleTime = 1300;

// Truth or Dare's sounds: the shuffle ticks and the chime, behind the speaker button the trivia games use too.
// Dragon's Teeth passes its own sounds and shares the button's setting.
export function useShuffleSounds(create = createShuffleSounds) {
  const [sounds] = useState(() => create());
  const [muted, setMuted] = useState(() => {
    try { return localStorage.getItem(soundMuteKey) === "true"; } catch { return false; }
  });
  useEffect(() => { sounds.setMuted(muted); }, [muted, sounds]);
  useEffect(() => {
    const unlock = () => sounds.unlock();
    document.addEventListener("pointerdown", unlock);
    document.addEventListener("keydown", unlock);
    return () => {
      document.removeEventListener("pointerdown", unlock);
      document.removeEventListener("keydown", unlock);
      sounds.dispose();
    };
  }, [sounds]);

  function toggle() {
    const next = !muted;
    sounds.setMuted(next);
    setMuted(next);
    try { localStorage.setItem(soundMuteKey, String(next)); } catch { /* The button still works without storage. */ }
  }
  return { sounds, muted, toggle };
}

export function SoundToggle({ muted, onToggle }) {
  const { t } = useLanguage();
  return (
    <button className="sound-toggle" aria-pressed={muted} aria-label={t("sound.mute")}
      title={t(muted ? "sound.unmute" : "sound.mute")} onClick={onToggle}>
      {muted ? <SpeakerSlash size={20} aria-hidden="true" /> : <SpeakerHigh size={20} aria-hidden="true" />}
    </button>
  );
}

// The names flick past, quick at first and then slower, and land on the friend whose turn it is.
// `pool` is who may flick past; `landed` is true once this turn's friend has been shown, so a reload does not shuffle again.
export function useNameShuffle({ pool, winner, landed, onLand, sounds }) {
  const [shown, setShown] = useState({ name: winner, step: 0 });
  const [running, setRunning] = useState(!landed);
  const land = useRef(onLand);
  land.current = onLand;

  useEffect(() => {
    if (landed) return undefined;
    const others = pool.filter((name) => name !== winner);
    if (motionOff() || !others.length) {
      setRunning(false);
      sounds.reveal();
      land.current();
      return undefined;
    }
    const ticks = shuffleTicks(shuffleTime);
    // A walk over the names that never shows the same name twice in a row and only reaches the friend at the end.
    const names = [];
    for (let step = 0; step < ticks.length - 1; step++) {
      const choices = (step < ticks.length - 2 ? [...others, winner] : others).filter((name) => name !== names.at(-1));
      names.push(choices.length ? choices[Math.floor(Math.random() * choices.length)] : others[0]);
    }
    names.push(winner);
    setRunning(true);
    setShown({ name: names[0], step: 0 });
    sounds.shuffle(ticks);
    const timers = ticks.map((at, step) => setTimeout(() => setShown({ name: names[step], step }), at));
    timers.push(setTimeout(() => {
      setRunning(false);
      sounds.reveal();
      land.current();
    }, shuffleTime));
    return () => {
      timers.forEach(clearTimeout);
      sounds.stop();
    };
  }, []);

  // `step` counts the changes of name, so each new name can arrive with its own small movement.
  return { shown: running ? shown.name : winner, step: running ? shown.step : -1, running };
}

// Everyone at the table, in a row: who has had a turn in this cycle, who is lit up now, and who is still waiting.
export function TurnOrder({ players, waiting, lit, landed }) {
  return (
    <ul className="turn-order" aria-hidden="true" data-landed={landed ? "" : undefined}>
      {players.map((name) => {
        const state = name === lit ? "lit" : waiting.includes(name) ? "waiting" : "done";
        return (
          <li key={name} data-state={state}>
            {state === "done" && <Check size={13} weight="bold" />}
            <span>{name}</span>
          </li>
        );
      })}
    </ul>
  );
}

const twistIcons = { double: Handshake, table: UsersThree, hotseat: Armchair, pick: HandPointing };

// A twist on a Truth or Dare turn, in the warm style of the drinking games' twists.
export function TurnTwist({ twist, player, asker, compact = false }) {
  const { t } = useLanguage();
  if (!twist) return null;
  const Icon = twistIcons[twist];
  return (
    <aside className={`twist turn-twist${compact ? " twist-compact" : ""}`} data-twist={twist} aria-label={t("twist.label")}>
      <span className="twist-icon"><Icon size={compact ? 20 : 26} weight="light" aria-hidden="true" /></span>
      <div>
        <p className="twist-name"><small>{t("twist.label")}</small>{t(`truthDare.twist.${twist}.name`)}</p>
        <p className="twist-text">{t(`truthDare.twist.${twist}.text`, { name: player, asker })}</p>
      </div>
    </aside>
  );
}
