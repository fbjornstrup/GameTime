import { useEffect, useRef, useState } from "react";
import { LoadingState } from "./GameFeedback.jsx";
import { useLanguage } from "./Language.jsx";
import { PartyRoster } from "./PartyGame.jsx";
import { PlayerPicker } from "./PlayerPicker.jsx";
import { boardPoints, canPlay, difficulties, formats, formatItems, replaceItem, validReplacement } from "./game.mjs";
import { gameLanguage } from "./i18n/languages.mjs";
import { isPartyFormat, partyPrefixes, readRoster } from "./party.mjs";
import { surpriseGame, surpriseTopic } from "./surprise.mjs";

const letters = ["A", "B", "C", "D"];

// A problem that is shown in the player's language: `key` names its text.
function problem(key) {
  return Object.assign(new Error(key), { key });
}

function ItemFields({ format, item, writtenIn, onChange }) {
  const { t } = useLanguage();

  function write(field, value) {
    onChange({ ...item, [field]: value });
  }

  if (isPartyFormat(format)) {
    return (
      <label><span>{t("editor.cardPrompt")}</span>
        <small>{partyPrefixes[format][writtenIn]}</small>
        <textarea maxLength={240} rows={2} value={item.prompt} onChange={(event) => write("prompt", event.target.value)} />
      </label>
    );
  }

  if (format === "connection") {
    return (
      <>
        {item.clues.map((clue, index) => (
          <label key={index}><span>{t("editor.clue", { number: index + 1 })}</span>
            <input maxLength={100} value={clue} onChange={(event) => {
              write("clues", item.clues.map((entry, position) => position === index ? event.target.value : entry));
            }} />
          </label>
        ))}
        <label><span>{t("editor.connection")}</span>
          <input maxLength={120} value={item.answer} onChange={(event) => write("answer", event.target.value)} />
        </label>
      </>
    );
  }

  return (
    <>
      <label><span>{t("editor.question")}</span>
        <textarea maxLength={240} rows={2} value={item.question} onChange={(event) => write("question", event.target.value)} />
      </label>
      {format === "board" ? (
        <label><span>{t("editor.answer")}</span>
          <input maxLength={120} value={item.answer} onChange={(event) => write("answer", event.target.value)} />
        </label>
      ) : (
        <>
          <div className="answer-edit-grid">
            {item.options.map((option, index) => (
              <label key={index}><span>{t("editor.choice", { letter: letters[index] })}</span>
                <input maxLength={100} value={option} onChange={(event) => {
                  write("options", item.options.map((entry, position) => position === index ? event.target.value : entry));
                }} />
              </label>
            ))}
          </div>
          <label><span>{t("editor.correct")}</span>
            <select value={item.correct} onChange={(event) => write("correct", Number(event.target.value))}>
              {letters.map((letter, index) => <option key={letter} value={index}>{letter}</option>)}
            </select>
          </label>
        </>
      )}
    </>
  );
}

export function Editor({ format, draft, playerCount, onPlayerCountChange, roster, onRosterChange, onUpdate, onBack, onPlay }) {
  const { language, t, content } = useLanguage();
  const [picked, setPicked] = useState(0);
  const [instruction, setInstruction] = useState("");
  const [pending, setPending] = useState("");
  // Errors and notices are kept as the name of their text, so they follow a change of language.
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState("");
  const [replacement, setReplacement] = useState(null);
  const request = useRef(null);
  const draftHeading = useRef(null);
  const focusDraft = useRef(false);
  const details = formats[format];
  const kind = `kind.${details.label}`;
  const party = isPartyFormat(format);
  const partyRoster = party ? readRoster(roster, playerCount, (number) => t("roster.player", { number })) : null;
  const { topic = "", notes = "", difficulty = "mixed", game } = draft ?? {};
  const categoryIndex = Math.floor(picked / 4);
  const items = game ? formatItems(format, game) : [];
  const ready = canPlay(format, game);
  const needsTopic = !party && !topic.trim();
  const categoryName = (column) => game.categories[column].name || t("editor.category", { number: column + 1 });

  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (focusDraft.current) {
      focusDraft.current = false;
      draftHeading.current?.focus();
    }
  }, [game]);

  function update(patch) {
    onUpdate((previous) => ({ ...previous, ...patch }));
  }

  function showDraft(nextGame, message, nextTopic = topic) {
    focusDraft.current = true;
    update({ game: { ...nextGame, language }, topic: nextTopic });
    setPicked(0);
    setInstruction("");
    setError(null);
    setNotice(message);
  }

  async function generate(mode = "game") {
    const replace = mode === "item";
    const surprise = mode === "surprise";
    if (request.current || (mode === "game" && needsTopic)) return;
    const requestTopic = surprise ? surpriseTopic(topic, Math.random, format, content.library)
      : party && !topic.trim() ? t("editor.defaultTheme") : topic;
    const controller = new AbortController();
    request.current = controller;
    setReplacement(null);
    setPending(mode);
    setError(null);
    setNotice("");
    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          format, topic: requestTopic, notes: surprise ? "" : notes, difficulty,
          // A rewrite stays in the language the rest of the draft was written in.
          language: replace ? gameLanguage(game) : language,
          ...(replace ? { replace: { game, index: picked, instruction } } : {}),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw t.has(`error.${data.code}`) ? problem(`error.${data.code}`) : new Error(data.error);
      if (replace) {
        onUpdate((previous) => {
          if (!validReplacement(format, previous?.game, picked, data.item)) {
            throw problem(party ? "editor.error.card" : "editor.error.item");
          }
          return { ...previous, game: replaceItem(format, previous.game, picked, data.item) };
        });
        setInstruction("");
        setNotice(`${kind}.replaced`);
      } else {
        if (!canPlay(format, data.game)) throw problem("editor.error.draft");
        showDraft(data.game, "editor.notice.ready", requestTopic);
      }
    } catch (issue) {
      if (controller.signal.aborted) return;
      if (surprise) {
        showDraft(surpriseGame(format, Math.random, content), party ? "editor.notice.shuffled" : "editor.notice.library");
        return;
      }
      setError({
        target: replace ? "item" : "game",
        key: issue instanceof SyntaxError || issue instanceof TypeError ? "editor.error.offline" : issue.key,
        message: issue.message,
      });
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setPending("");
    }
  }

  function create(mode) {
    if (game) setReplacement(mode);
    else void generate(mode);
  }

  const pick = (index) => {
    setPicked(index);
    setInstruction("");
  };
  const errorText = error && (error.key ? t(error.key) : error.message);

  return (
    <div className="standard-page" data-party={party ? format : undefined}>
      <button className="text-button back-link" onClick={onBack}>{t("common.allGames")}</button>
      <h1 tabIndex={-1} data-page-heading>{t(`format.${format}.name`)}</h1>
      <p className="intro">{t(party ? "editor.intro.party" : "editor.intro.trivia")}</p>
      <div className="editor-grid">
        <aside className="panel brief-panel" aria-label={t("editor.details")}>
          <form onSubmit={(event) => {
            event.preventDefault();
            create("game");
          }}>
            <fieldset disabled={Boolean(pending)}>
              <legend>{t(party ? "editor.legend.party" : "editor.legend.trivia")}</legend>
              {party && <PartyRoster value={roster} onChange={onRosterChange} error={partyRoster.error} />}
              <label><span>{t(party ? "editor.theme" : "editor.topic")}{party && <small>{t("common.optional")}</small>}</span>
                <textarea maxLength={240} rows={party ? 2 : 3} value={topic}
                  placeholder={t(party ? "editor.themePlaceholder" : "editor.topicPlaceholder")}
                  required={!party} onChange={(event) => update({ topic: event.target.value })} />
              </label>
              <div className="game-settings">
                {(!party || !roster.trim()) && <PlayerPicker value={playerCount} onChange={onPlayerCountChange} />}
                <label><span>{t(party ? "common.vibe" : "editor.difficulty")}</span>
                  <select value={difficulty} onChange={(event) => update({ difficulty: event.target.value })}>
                    {difficulties.map((value) => <option key={value} value={value}>
                      {t(`${party ? "vibe" : "difficulty"}.${value}`)}
                    </option>)}
                  </select>
                </label>
              </div>
              <label><span>{t("editor.notes")} <small>{t("common.optional")}</small></span>
                <textarea maxLength={1500} rows={party ? 2 : 3} value={notes}
                  placeholder={t(party ? "editor.notesPlaceholder.party" : "editor.notesPlaceholder.trivia")}
                  onChange={(event) => update({ notes: event.target.value })} />
              </label>
              <div className="game-create-actions">
                <button type="submit" className="button" disabled={needsTopic}>
                  {t(pending === "game" ? "editor.creating" : game ? "editor.newDraft"
                    : party ? "editor.createDeck" : "editor.createGame")}
                </button>
                <button type="button" className="button button-outline" onClick={() => create("surprise")}>
                  {t(pending === "surprise" ? "editor.picking" : "common.surprise")}
                </button>
              </div>
              {replacement && (
                <div className="draft-confirmation">
                  <p role="status">{t("editor.replaceQuestion")}</p>
                  <div className="action-row">
                    <button className="button" type="button"
                      disabled={replacement === "game" && needsTopic}
                      onClick={() => void generate(replacement)}>{t("editor.replaceDraft")}</button>
                    <button className="text-button" type="button" onClick={() => setReplacement(null)}>{t("editor.keepDraft")}</button>
                  </div>
                </div>
              )}
              {error?.target === "game" && <p role="alert" className="error">{errorText}</p>}
              {!game && <button className="text-button" type="button" onClick={() =>
                showDraft(structuredClone(content.samples[format]), "editor.notice.sample")
              }>{t("editor.fromSample")}</button>}
            </fieldset>
          </form>
        </aside>
        <section className="panel draft-panel" aria-label={t("editor.draft")} aria-busy={Boolean(pending)}>
          <div className="section-top">
            <h2 ref={draftHeading} tabIndex={-1}>
              {t(game ? party ? "editor.reviewDeck" : "editor.reviewGame" : "editor.preview")}
            </h2>
            {game && <button className="button" disabled={!ready || Boolean(pending) || Boolean(partyRoster?.error)}
              onClick={() => onPlay(game, partyRoster?.names)}>{t(party ? "editor.playDeck" : "editor.toTeams")}</button>}
          </div>
          {!game && <div className="preview-placeholder">
            <img src={`/art/club-${format}.jpg`} alt="" />
            <div>
              <p className="preview-format">
                {party ? t("editor.summary.party", { count: details.count }) : t(`editor.summary.${format}`)}
              </p>
              <p className="field-note">{party ? t(`format.${format}.rules`) : t("editor.previewNote")}</p>
            </div>
          </div>}
          {pending && <LoadingState>
            {t(pending === "item" ? "editor.writingItem" : "editor.writingGame")}
          </LoadingState>}
          {notice && <p role="status" className="notice">{t(notice)}</p>}
          {game && (
            <fieldset disabled={Boolean(pending)}>
              <label><span>{t("editor.title")}</span>
                <input maxLength={72} value={game.title} onChange={(event) => update({ game: { ...game, title: event.target.value } })} />
              </label>
              <div className={`item-picker item-picker--${format}`} role="group" aria-label={t(`${kind}.choose`)}>
                {format === "board" ? game.categories.map((category, column) => (
                  <div className="editor-category" key={column}>
                    <span>{categoryName(column)}</span>
                    {boardPoints.map((points, row) => {
                      const index = column * 4 + row;
                      return <button type="button" key={points} aria-pressed={picked === index}
                        aria-label={t("editor.tile", { category: categoryName(column), points })}
                        onClick={() => pick(index)}>{points}</button>;
                    })}
                  </div>
                )) : items.map((_, index) => (
                  <button type="button" key={index} aria-pressed={picked === index}
                    aria-label={t(`${kind}.numbered`, { number: index + 1 })} onClick={() => pick(index)}>{index + 1}</button>
                ))}
              </div>
              {format === "board" && <label><span>{t("editor.categoryName")}</span>
                <input maxLength={28} value={game.categories[categoryIndex].name}
                  onChange={(event) => update({ game: {
                    ...game,
                    categories: game.categories.map((category, index) => index === categoryIndex
                      ? { ...category, name: event.target.value } : category),
                  } })} />
              </label>}
              <ItemFields format={format} item={items[picked]} writtenIn={gameLanguage(game)}
                onChange={(item) => update({ game: replaceItem(format, game, picked, item) })} />
              <div className="replace-row">
                <label><span>{t(`${kind}.different`)}</span>
                  <input value={instruction} maxLength={240} placeholder={t("editor.instructionPlaceholder")}
                    onChange={(event) => setInstruction(event.target.value)} />
                </label>
                <button className="button button-outline" type="button" onClick={() => void generate("item")}>
                  {t(pending === "item" ? "editor.rewriting" : `${kind}.rewrite`)}
                </button>
              </div>
              {error?.target === "item" && <p role="alert" className="error">{errorText}</p>}
              {!ready && <p role="status" className="field-note">
                {t(party ? "editor.notReady.party" : "editor.notReady.trivia")}
              </p>}
            </fieldset>
          )}
        </section>
      </div>
    </div>
  );
}
