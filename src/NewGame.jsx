import { useEffect, useId, useRef } from "react";
import { ArrowRight } from "@phosphor-icons/react";
import { resumeProgress } from "./resume.mjs";
import { GameArt } from "./GameArt.jsx";
import { gameLanguage } from "./i18n/languages.mjs";
import { useLanguage } from "./Language.jsx";

// A tap this soon after the question has come up was meant for the button that brought it.
const settleTime = 400;

// One game is on the table at a time, so starting a new one ends the one in progress. That is asked in a pop-up
// over the page, with the game that would end shown in it: as a panel at the top of the setup page it went
// unseen, and the button that starts a game seemed to do nothing. `current` is the game in progress, and
// `open` says whether a new game is waiting for the answer.
export function NewGameDialog({ open, current, onStart, onKeep }) {
  const { t } = useLanguage();
  const dialog = useRef(null);
  const heading = useRef(null);
  const opened = useRef(0);
  const label = useId();
  const about = useId();

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      element.showModal();
      opened.current = performance.now();
      // The focus is on the question, not on a button: a key still held from the button that asked answers nothing.
      heading.current?.focus();
    }
    if (!open && element.open) element.close();
  }, [open]);

  const fresh = () => performance.now() - opened.current < settleTime;
  const answer = (act) => () => { if (!fresh()) act(); };
  const name = current ? t(`format.${current.format}.name`) : "";
  const title = current?.game?.title;

  return (
    <dialog ref={dialog} className="account-dialog new-game-dialog" aria-labelledby={label} aria-describedby={about}
      // Escape, or the browser's own way of closing a dialog, keeps the game in progress.
      onClose={() => { if (open) onKeep(); }}
      onClick={(event) => { if (event.target === event.currentTarget && !fresh()) onKeep(); }}>
      {open && current && <div className="new-game-sheet">
        <h2 id={label} ref={heading} tabIndex={-1}>{t("replace.question")}</h2>
        <p id={about} className="new-game-about">{t("replace.explain")}</p>
        <div className="running-game">
          <GameArt format={current.format} size={30} />
          <div>
            <p className="running-game-state">{t("home.resume.live")}</p>
            {/* A game's own title is in the language it was written in. */}
            <p className="running-game-name" lang={title ? gameLanguage(current.game) : undefined}>{title || name}</p>
            <p className="running-game-kind">{[title && name, resumeProgress(current, t)].filter(Boolean).join(" · ")}</p>
          </div>
        </div>
        <div className="new-game-actions">
          <button type="button" className="button" onClick={answer(onStart)}>
            {t("replace.start")} <ArrowRight size={18} weight="bold" aria-hidden="true" />
          </button>
          <button type="button" className="button button-outline" onClick={answer(onKeep)}>{t("replace.keep")}</button>
        </div>
      </div>}
    </dialog>
  );
}
