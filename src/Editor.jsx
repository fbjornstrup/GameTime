import { useEffect, useRef, useState } from "react";
import { LoadingState } from "./GameFeedback.jsx";
import { PartyRoster } from "./PartyGame.jsx";
import { PlayerPicker } from "./PlayerPicker.jsx";
import { boardPoints, canPlay, difficulties, formats, formatItems, replaceItem, validReplacement } from "./game.mjs";
import { isPartyFormat, partyVibes, readRoster } from "./party.mjs";
import { samples } from "./samples.mjs";
import { surpriseGame, surpriseTopic } from "./surprise.mjs";

const letters = ["A", "B", "C", "D"];
const formatSummary = {
  board: "4 categories · 16 questions",
  quiz: "10 questions · 4 choices each",
  connection: "8 rounds · 3 clues each",
};

function ItemFields({ format, item, onChange }) {
  function write(field, value) {
    onChange({ ...item, [field]: value });
  }

  if (isPartyFormat(format)) {
    return (
      <label><span>Card prompt</span>
        <small>{formats[format].prefix}</small>
        <textarea maxLength={240} rows={2} value={item.prompt} onChange={(event) => write("prompt", event.target.value)} />
      </label>
    );
  }

  if (format === "connection") {
    return (
      <>
        {item.clues.map((clue, index) => (
          <label key={index}><span>Clue {index + 1}</span>
            <input maxLength={100} value={clue} onChange={(event) => {
              write("clues", item.clues.map((entry, position) => position === index ? event.target.value : entry));
            }} />
          </label>
        ))}
        <label><span>Connection</span>
          <input maxLength={120} value={item.answer} onChange={(event) => write("answer", event.target.value)} />
        </label>
      </>
    );
  }

  return (
    <>
      <label><span>Question</span>
        <textarea maxLength={240} rows={2} value={item.question} onChange={(event) => write("question", event.target.value)} />
      </label>
      {format === "board" ? (
        <label><span>Answer</span>
          <input maxLength={120} value={item.answer} onChange={(event) => write("answer", event.target.value)} />
        </label>
      ) : (
        <>
          <div className="answer-edit-grid">
            {item.options.map((option, index) => (
              <label key={index}><span>Choice {letters[index]}</span>
                <input maxLength={100} value={option} onChange={(event) => {
                  write("options", item.options.map((entry, position) => position === index ? event.target.value : entry));
                }} />
              </label>
            ))}
          </div>
          <label><span>Correct choice</span>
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
  const [picked, setPicked] = useState(0);
  const [instruction, setInstruction] = useState("");
  const [pending, setPending] = useState("");
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState("");
  const [replacement, setReplacement] = useState(null);
  const request = useRef(null);
  const draftHeading = useRef(null);
  const focusDraft = useRef(false);
  const details = formats[format];
  const party = isPartyFormat(format);
  const partyRoster = party ? readRoster(roster, playerCount) : null;
  const { topic = "", notes = "", difficulty = "mixed", game } = draft ?? {};
  const categoryIndex = Math.floor(picked / 4);
  const items = game ? formatItems(format, game) : [];
  const ready = canPlay(format, game);
  const needsTopic = !party && !topic.trim();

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
    update({ game: nextGame, topic: nextTopic });
    setPicked(0);
    setInstruction("");
    setError(null);
    setNotice(message);
  }

  async function generate(mode = "game") {
    const replace = mode === "item";
    const surprise = mode === "surprise";
    if (request.current || (mode === "game" && needsTopic)) return;
    const requestTopic = surprise ? surpriseTopic(topic, Math.random, format)
      : party && !topic.trim() ? "Game night with friends" : topic;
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
          ...(replace ? { replace: { game, index: picked, instruction } } : {}),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      if (replace) {
        onUpdate((previous) => {
          if (!validReplacement(format, previous?.game, picked, data.item)) {
            throw new Error(party ? "This card couldn’t be used. Try asking for a different card."
              : "The new item was incomplete. Try again.");
          }
          return { ...previous, game: replaceItem(format, previous.game, picked, data.item) };
        });
        setInstruction("");
        setNotice(`${details.label[0].toUpperCase() + details.label.slice(1)} replaced. Your other edits are saved.`);
      } else {
        if (!canPlay(format, data.game)) throw new Error("The draft was incomplete. Try again.");
        showDraft(data.game, "Your draft is ready to review.", requestTopic);
      }
    } catch (issue) {
      if (controller.signal.aborted) return;
      if (surprise) {
        showDraft(surpriseGame(format), party ? "A shuffled party deck is ready to review."
          : "A mixed-difficulty game from our question library is ready.");
        return;
      }
      setError({
        target: replace ? "item" : "game",
        message: issue instanceof SyntaxError || issue instanceof TypeError
          ? "Game creation is unavailable right now. Try again or start from a sample."
          : issue.message,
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

  return (
    <div className="standard-page" data-party={party ? format : undefined}>
      <button className="text-button back-link" onClick={onBack}>← All games</button>
      <h1 tabIndex={-1} data-page-heading>{details.name}</h1>
      <p className="intro">{party ? "Add your friends, pick a vibe, and make a deck for your group." : "Make it about your group. Review the questions before you play."}</p>
      <div className="editor-grid">
        <aside className="panel brief-panel" aria-label="Game details">
          <form onSubmit={(event) => {
            event.preventDefault();
            create("game");
          }}>
            <fieldset disabled={Boolean(pending)}>
              <legend>{party ? "Make it yours" : "What’s it about?"}</legend>
              {party && <PartyRoster value={roster} onChange={onRosterChange} error={partyRoster.error} />}
              <label><span>{party ? "Theme" : "Topic"}{party && <small>Optional</small>}</span>
                <textarea maxLength={240} rows={party ? 2 : 3} value={topic}
                  placeholder={party ? "Road-trip mishaps or our years as roommates" : "90s movies, our last group trip, or a bit of both"}
                  required={!party} onChange={(event) => update({ topic: event.target.value })} />
              </label>
              <div className="game-settings">
                {(!party || !roster.trim()) && <PlayerPicker value={playerCount} onChange={onPlayerCountChange} />}
                <label><span>{party ? "Vibe" : "Difficulty"}</span>
                  <select value={difficulty} onChange={(event) => update({ difficulty: event.target.value })}>
                    {difficulties.map((value) => <option key={value} value={value}>
                      {party ? partyVibes[value] : value[0].toUpperCase() + value.slice(1)}
                    </option>)}
                  </select>
                </label>
              </div>
              <label><span>Facts or inside jokes <small>Optional</small></span>
                <textarea maxLength={1500} rows={party ? 2 : 3} value={notes}
                  placeholder={party ? "Our group always packs too many snacks." : "Jamie ordered five desserts on our Lisbon trip."}
                  onChange={(event) => update({ notes: event.target.value })} />
              </label>
              <div className="game-create-actions">
                <button type="submit" className="button" disabled={needsTopic}>
                  {pending === "game" ? "Creating your game…" : game ? "Create a new draft" : party ? "Create deck" : "Create game"}
                </button>
                <button type="button" className="button button-outline" onClick={() => create("surprise")}>
                  {pending === "surprise" ? "Picking a game…" : "Surprise me"}
                </button>
              </div>
              {replacement && (
                <div className="draft-confirmation">
                  <p role="status">Replace the draft you’re editing?</p>
                  <div className="action-row">
                    <button className="button" type="button"
                      disabled={replacement === "game" && needsTopic}
                      onClick={() => void generate(replacement)}>Replace draft</button>
                    <button className="text-button" type="button" onClick={() => setReplacement(null)}>Keep draft</button>
                  </div>
                </div>
              )}
              {error?.target === "game" && <p role="alert" className="error">{error.message}</p>}
              {!game && <button className="text-button" type="button" onClick={() =>
                showDraft(structuredClone(samples[format]), "Sample loaded. Make any edits you like.")
              }>Start from a sample</button>}
            </fieldset>
          </form>
        </aside>
        <section className="panel draft-panel" aria-label="Game draft" aria-busy={Boolean(pending)}>
          <div className="section-top">
            <h2 ref={draftHeading} tabIndex={-1}>{game ? party ? "Review your deck" : "Review your game" : "Game preview"}</h2>
            {game && <button className="button" disabled={!ready || Boolean(pending) || Boolean(partyRoster?.error)}
              onClick={() => onPlay(game, partyRoster?.names)}>{party ? "Play deck →" : "Set up teams →"}</button>}
          </div>
          {!game && <div className="preview-placeholder">
            <img src={`/art/club-${format}.jpg`} alt="" />
            <div>
              <p className="preview-format">{party ? `${details.count} cards · Any drink works` : formatSummary[format]}</p>
              <p className="field-note">{party ? details.rules : "Your draft will appear here. You can edit any question or answer before you play."}</p>
            </div>
          </div>}
          {pending && <LoadingState>
            {pending === "item" ? "Writing a replacement…" : "Writing your game…"}
          </LoadingState>}
          {notice && <p role="status" className="notice">{notice}</p>}
          {game && (
            <fieldset disabled={Boolean(pending)}>
              <label><span>Game title</span>
                <input maxLength={72} value={game.title} onChange={(event) => update({ game: { ...game, title: event.target.value } })} />
              </label>
              <div className={`item-picker item-picker--${format}`} role="group" aria-label={`Choose a ${details.label} to edit`}>
                {format === "board" ? game.categories.map((category, column) => (
                  <div className="editor-category" key={column}>
                    <span>{category.name || `Category ${column + 1}`}</span>
                    {boardPoints.map((points, row) => {
                      const index = column * 4 + row;
                      return <button type="button" key={points} aria-pressed={picked === index}
                        aria-label={`${category.name || `Category ${column + 1}`}, ${points} points`}
                        onClick={() => pick(index)}>{points}</button>;
                    })}
                  </div>
                )) : items.map((_, index) => (
                  <button type="button" key={index} aria-pressed={picked === index}
                    aria-label={`${details.label} ${index + 1}`} onClick={() => pick(index)}>{index + 1}</button>
                ))}
              </div>
              {format === "board" && <label><span>Category name</span>
                <input maxLength={28} value={game.categories[categoryIndex].name}
                  onChange={(event) => update({ game: {
                    ...game,
                    categories: game.categories.map((category, index) => index === categoryIndex
                      ? { ...category, name: event.target.value } : category),
                  } })} />
              </label>}
              <ItemFields format={format} item={items[picked]}
                onChange={(item) => update({ game: replaceItem(format, game, picked, item) })} />
              <div className="replace-row">
                <label><span>Want a different {details.label}?</span>
                  <input value={instruction} maxLength={240} placeholder="Make it harder, or try a different angle"
                    onChange={(event) => setInstruction(event.target.value)} />
                </label>
                <button className="button button-outline" type="button" onClick={() => void generate("item")}>
                  {pending === "item" ? "Rewriting…" : `Rewrite ${details.label}`}
                </button>
              </div>
              {error?.target === "item" && <p role="alert" className="error">{error.message}</p>}
              {!ready && <p role="status" className="field-note">{party
                ? "Add a title and make sure every card has a different prompt."
                : "Fill in every field and use distinct category names, clues, and answer choices."}</p>}
            </fieldset>
          )}
        </section>
      </div>
    </div>
  );
}
