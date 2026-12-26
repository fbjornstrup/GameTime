import { useEffect, useRef, useState } from "react";
import { Atom, BookOpen, Check, CircleNotch, Cpu, FilmSlate, ForkKnife, GlobeHemisphereWest, Hourglass, MusicNotes, SoccerBall,
  Sparkle, X } from "@phosphor-icons/react";
import { SaveGameButton, ShareBox, ShareGameButton, useAccount } from "./Account.jsx";
import { gameStamp } from "./account.mjs";
import { itemAnswer } from "./answers.mjs";
import { BackButton, Segmented, Stepper } from "./Controls.jsx";
import { GameArt } from "./GameArt.jsx";
import { GameGuide } from "./GameGuide.jsx";
import { LoadingState } from "./GameFeedback.jsx";
import { useLanguage } from "./Language.jsx";
import { DrinkLevel } from "./DrinkLevel.jsx";
import { NewYearHeading } from "./NewYearHeading.jsx";
import { PartyRoster } from "./PartyGame.jsx";
import { PlayerPicker } from "./PlayerPicker.jsx";
import { YearPreview, YearSettings } from "./YearSettings.jsx";
import { boardPoints, boardSize, boardTopics, canPlay, difficulties, finalIndex, formats, formatItems, maxTopics,
  repeatedItems, replaceItem, roundItem, unfinishedItems, validReplacement } from "./game.mjs";
import { gameLanguage } from "./i18n/languages.mjs";
import { motionOff } from "./motion.mjs";
import { isPartyFormat, partyPrefixes, readRoster, shuffle, vibes } from "./party.mjs";
import { ranOut, within } from "./request.mjs";
import { surpriseGame, surpriseTopic } from "./surprise.mjs";
import { listSize, maxEntry, maxOutside, maxSource, roundsOf, topTenFormat, topTenRounds } from "./top10.mjs";
import { track } from "./track.mjs";
import { areasOf, countryCode, dealYear, elsewhere, guessCountry, maxStory, monthName, planSteps, yearFormat, yearPoints, yearSteps } from "./year.mjs";
import { yearTexts } from "./year-texts.mjs";

const letters = ["A", "B", "C", "D"];
// A picture for each ready-made Jeopardy topic.
const topicIcons = { history: Hourglass, science: Atom, "pop-culture": Sparkle, geography: GlobeHemisphereWest, sports: SoccerBall,
  movies: FilmSlate, music: MusicNotes, literature: BookOpen, technology: Cpu, food: ForkKnife };

// A problem that is shown in the player's language: `key` names its text.
function problem(key) {
  return Object.assign(new Error(key), { key });
}

// A refusal that did not come from the game's own server code: the host's limit on requests, or its time limit.
function serverProblem(response, data) {
  if (response.status === 429) return problem("error.busy");
  if (response.status === 504) return problem("error.timeout");
  return data?.error ? new Error(data.error) : problem("editor.error.offline");
}

// The server answers within a minute, or for a trivia game that looks things up on the web within 80 seconds, or not at all.
const requestLimit = 100_000;

// Sends one request to the game's AI address. A phone that locks while waiting drops the connection,
// so a request that failed while the page was hidden is sent once more when the page is back.
export async function askServer(body, signal) {
  const send = () => fetch("/api/generate", {
    method: "POST",
    headers: { "content-type": "application/json" },
    signal: within(requestLimit, signal),
    body: JSON.stringify(body),
  });
  let hidden = document.visibilityState === "hidden";
  const noteHidden = () => { hidden ||= document.visibilityState === "hidden"; };
  document.addEventListener("visibilitychange", noteHidden);
  let response;
  try {
    try {
      response = await send();
    } catch (issue) {
      if (!(issue instanceof TypeError) || !hidden || signal?.aborted) throw issue;
      await new Promise((resolve) => {
        if (document.visibilityState === "visible") return resolve();
        const back = () => {
          if (document.visibilityState !== "visible") return;
          document.removeEventListener("visibilitychange", back);
          resolve();
        };
        document.addEventListener("visibilitychange", back);
      });
      response = await send();
    }
  } finally {
    document.removeEventListener("visibilitychange", noteHidden);
  }
  // The body is the game's own JSON, or a page from the host when it refused the request itself.
  return { response, data: await response.json().catch(() => null) };
}

// What an item says, whatever order its fields were saved in.
function itemKey(item) {
  return JSON.stringify([item?.category, item?.question, item?.clues, item?.options, item?.correct, item?.answer, item?.story,
    item?.answers, item?.outside, item?.source]);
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

  if (Object.hasOwn(item, "category")) {
    return (
      <>
        <label><span>{t("editor.finalCategory")}</span>
          <input maxLength={28} value={item.category} onChange={(event) => write("category", event.target.value)} />
        </label>
        <label><span>{t("editor.question")}</span>
          <textarea maxLength={240} rows={2} value={item.question} onChange={(event) => write("question", event.target.value)} />
        </label>
        <label><span>{t("editor.answer")}</span>
          <input maxLength={120} value={item.answer} onChange={(event) => write("answer", event.target.value)} />
        </label>
      </>
    );
  }

  if (format === topTenFormat) {
    // The places just outside the list are optional: the empty ones at the end are not kept.
    const outside = Array.from({ length: maxOutside }, (_, index) => item.outside?.[index] ?? "");
    const place = (list, index, value) => list.map((entry, position) => position === index ? value : entry);
    return (
      <>
        <label><span>{t("editor.question")}</span>
          <textarea maxLength={240} rows={2} value={item.question} onChange={(event) => write("question", event.target.value)} />
        </label>
        <fieldset className="list-edit">
          <legend>{t("editor.list.answers")}</legend>
          <ol>
            {item.answers.map((answer, index) => (
              <li key={index}><span aria-hidden="true">{index + 1}</span>
                <input maxLength={maxEntry} value={answer} aria-label={t("editor.list.place", { number: index + 1 })}
                  onChange={(event) => write("answers", place(item.answers, index, event.target.value))} />
              </li>
            ))}
          </ol>
        </fieldset>
        <fieldset className="list-edit list-edit--outside">
          <legend>{t("editor.list.outside")} <small>{t("common.optional")}</small></legend>
          <ol>
            {outside.map((entry, index) => (
              <li key={index}><span aria-hidden="true">{listSize + index + 1}</span>
                <input maxLength={maxEntry} value={entry} aria-label={t("editor.list.place", { number: listSize + index + 1 })}
                  onChange={(event) => {
                    const next = place(outside, index, event.target.value);
                    while (next.length && !next.at(-1).trim()) next.pop();
                    write("outside", next);
                  }} />
              </li>
            ))}
          </ol>
          <p className="field-note">{t("editor.list.outsideHint")}</p>
        </fieldset>
        <label><span>{t("editor.list.source")} <small>{t("common.optional")}</small></span>
          <input maxLength={maxSource} value={item.source ?? ""} placeholder={t("editor.list.sourcePlaceholder")}
            onChange={(event) => write("source", event.target.value)} />
        </label>
        <p className="field-note list-edit-check">{t("editor.list.check")}</p>
      </>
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

  function changeOption(index, value) {
    write("options", item.options.map((entry, position) => position === index ? value : entry));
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
                {format === yearFormat
                  ? <textarea maxLength={100} rows={2} value={option} onChange={(event) => changeOption(index, event.target.value.replace(/\n/g, " "))} />
                  : <input maxLength={100} value={option} onChange={(event) => changeOption(index, event.target.value)} />}
              </label>
            ))}
          </div>
          <Segmented label={t("editor.correct")} value={item.correct} onChange={(value) => write("correct", value)}
            options={letters.map((letter, index) => ({ value: index, label: letter }))} />
          {format === yearFormat && <label className="story-edit"><span>{t("play.story")} <small>{t("common.optional")}</small></span>
            <textarea maxLength={maxStory} rows={3} value={item.story ?? ""} onChange={(event) => write("story", event.target.value)} />
            <small>{t("year.storyHint")}</small>
          </label>}
        </>
      )}
    </>
  );
}

// Jeopardy topics: up to five, from the ready-made list or in the host's own words.
function TopicPicker({ topics, onChange }) {
  const { t } = useLanguage();
  const [own, setOwn] = useState("");
  const full = topics.length >= maxTopics;
  const custom = topics.filter((topic) => !boardTopics.includes(topic));
  const text = own.trim();
  const known = (value) => topics.some((topic) => topic.toLowerCase() === value.toLowerCase());

  function add() {
    if (text && !full && !known(text)) onChange([...topics, text]);
    setOwn("");
  }

  return (
    <div className="topic-picker" role="group" aria-labelledby="topic-picker-label">
      <div className="topic-picker-top">
        <span id="topic-picker-label" className="field-label">{t("editor.topics")}</span>
        <span className="topic-count">
          <span className="topic-pips" aria-hidden="true">
            {Array.from({ length: maxTopics }, (_, index) => <i key={index} data-on={index < topics.length || undefined} />)}
          </span>
          {t("editor.topicCount", { count: topics.length, max: maxTopics })}
        </span>
      </div>
      <div className="topic-own">
        <input value={own} maxLength={60} disabled={full} aria-label={t("editor.topicOwn")}
          placeholder={t("editor.topicOwnPlaceholder")} onChange={(event) => setOwn(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
            event.preventDefault();
            add();
          }} />
        <button type="button" className="button button-outline" disabled={full || !text} onClick={add}>{t("editor.topicAdd")}</button>
      </div>
      <div className="topic-grid">
        {boardTopics.map((topic) => {
          const picked = topics.includes(topic);
          const Icon = topicIcons[topic];
          return <button type="button" key={topic} aria-pressed={picked} disabled={full && !picked}
            onClick={() => onChange(picked ? topics.filter((entry) => entry !== topic) : [...topics, topic])}>
            <Icon size={22} weight={picked ? "fill" : "regular"} aria-hidden="true" />
            <span>{t(`topic.${topic}`)}</span>
            {picked && <Check size={16} weight="bold" className="topic-check" aria-hidden="true" />}
          </button>;
        })}
      </div>
      {custom.length > 0 && <div className="topic-chips">
        {custom.map((topic) => <button type="button" key={topic} aria-pressed="true"
          aria-label={t("editor.topicRemove", { topic })}
          onClick={() => onChange(topics.filter((entry) => entry !== topic))}>{topic} <X size={14} weight="bold" aria-hidden="true" /></button>)}
      </div>}
      <p className="field-note" role="status">{t(full ? "editor.topicsFull" : "editor.topicsHint")}</p>
    </div>
  );
}

export function Editor({
  format, draft, playerCount, onPlayerCountChange, roster, onRosterChange, drinks, onDrinksChange, onUpdate, onBack, onPlay,
  takeReveal,
}) {
  const { language, t, content } = useLanguage();
  const [picked, setPicked] = useState(0);
  // Counts the drafts shown, so each new one deals its fields in afresh.
  const [arrival, setArrival] = useState(0);
  const [instruction, setInstruction] = useState("");
  const [pending, setPending] = useState("");
  // Errors and notices are kept as the name of their text, so they follow a change of language.
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState("");
  const [replacement, setReplacement] = useState(null);
  const [saveProblem, setSaveProblem] = useState(null);
  // The code of the draft's link once the host has shared it here, which shows the link under the heading.
  const [shareCode, setShareCode] = useState(null);
  const { unshare, user, games: savedGames } = useAccount();
  // A saved copy deleted from "My games" is not this draft's copy any more: the draft can be saved again, as a
  // new game, and its link is gone with the copy.
  const savedId = draft?.saved?.owner === user?.id ? draft?.saved?.id : undefined;
  const copyGone = Boolean(savedId) && Array.isArray(savedGames) && !savedGames.some(({ id }) => id === savedId);
  useEffect(() => {
    if (!copyGone) return;
    setShareCode(null);
    onUpdate((previous) => previous?.saved?.id === savedId ? { ...previous, saved: undefined } : previous);
  }, [copyGone, savedId]);
  // The draft on screen now, so a save that comes back after a new draft arrived is not linked to the new one.
  const shownDraft = useRef(arrival);
  shownDraft.current = arrival;
  // The second reading an AI-written trivia game gets: how it went, and what it said about which items.
  const [facts, setFacts] = useState(null);
  const [marks, setMarks] = useState({});
  const checking = useRef(null);
  // The new items being written for answers a draft uses twice.
  const swapping = useRef(null);
  const [swaps, setSwaps] = useState(0);
  const request = useRef(null);
  const draftHeading = useRef(null);
  const draftPanel = useRef(null);
  const failure = useRef(null);
  const focusDraft = useRef(false);
  const details = formats[format];
  const kind = `kind.${details.label}`;
  const party = isPartyFormat(format);
  const partyRoster = party ? readRoster(roster, playerCount, (number) => t("roster.player", { number })) : null;
  const { topic = "", notes = "", difficulty = "mixed", game } = draft ?? {};
  // How many rounds the next Top 10 draft gets: what the host set, or else as many as the draft on screen has.
  const rounds = format === topTenFormat ? roundsOf(draft?.rounds ?? game?.items?.length) : undefined;
  const board = format === "board";
  // A topic typed into an earlier build's single topic box becomes the first Jeopardy topic.
  const topics = board ? draft?.topics ?? (topic.trim() ? [topic.trim().slice(0, 60)] : []) : [];
  const topicLabel = (entry) => boardTopics.includes(entry) ? t(`topic.${entry}`) : entry;
  const size = board && game ? boardSize(game) : 0;
  const final = game ? finalIndex(format, game) : null;
  const categoryIndex = Math.floor(picked / size);
  const items = game ? formatItems(format, game) : [];
  const pickedItem = game ? roundItem(format, game, picked) : null;
  const ready = canPlay(format, game);
  const unfinished = game && !ready ? unfinishedItems(format, game) : [];
  // An answer a game uses twice keeps it off the table: the later item is marked in red until it is changed.
  const repeats = game && !party ? repeatedItems(format, game) : [];
  const repeated = repeats.map(({ index }) => index);
  // The New Year's quiz has no topic: it is told where the players are from and what to ask about. The country it
  // starts with is a guess the host can see and change.
  const year = format === yearFormat;
  const country = year ? draft?.country ?? guessCountry(language) : "";
  const place = draft?.place ?? "";
  const origin = country === elsewhere ? place.trim() : country;
  const settings = year ? { country: origin, areas: areasOf(draft?.areas) } : {};
  const needsTopic = board ? !topics.length : year ? country === elsewhere && !origin : !party && !topic.trim();
  const categoryName = (column) => game.categories[column].name || t("editor.category", { number: column + 1 });

  useEffect(() => () => {
    request.current?.abort();
    checking.current?.abort();
    swapping.current?.abort();
  }, []);
  // Where the draft sits under the form (a phone), it is brought to the top of the screen when writing starts
  // and when the draft arrives, so the host watches the game being written instead of a greyed-out button.
  function showDraftPanel() {
    const panel = draftPanel.current;
    if (!panel) return;
    const { top } = panel.getBoundingClientRect();
    if (top < 0 || top > window.innerHeight * .4) panel.scrollIntoView({ block: "start", behavior: motionOff() ? "auto" : "smooth" });
  }
  useEffect(() => {
    if (focusDraft.current) {
      focusDraft.current = false;
      draftHeading.current?.focus({ preventScroll: true });
      showDraftPanel();
    }
  }, [game]);
  // A game opened from the account panel or a shared link is what the host came for: on a phone, where the draft
  // sits under the form, the page goes to it. This runs after the page change has put the page at its top.
  useEffect(() => {
    if (!takeReveal?.()) return;
    draftHeading.current?.focus({ preventScroll: true });
    showDraftPanel();
  }, []);
  // A draft that could not be written says so beside the button that asked for it, which may be off screen by then.
  useEffect(() => {
    if (error?.target === "game") failure.current?.scrollIntoView({ block: "center", behavior: motionOff() ? "auto" : "smooth" });
  }, [error]);

  function update(patch) {
    onUpdate((previous) => ({ ...previous, ...patch }));
  }

  function stopCheck(outcome = null) {
    checking.current?.abort();
    checking.current = null;
    setFacts(outcome);
  }

  function stopSwaps() {
    swapping.current?.abort();
    swapping.current = null;
    setSwaps(0);
  }

  // A draft the AI wrote with one answer twice gets a new item for each later one, written by itself: a host
  // played a board with the same answer twice. A new item is only put in where the old one is still as it was
  // sent and the new one repeats nothing; what is left stays red for the host.
  async function swapRepeats(sent, writtenIn, settings) {
    const found = repeatedItems(format, sent);
    if (!found.length) return;
    swapping.current?.abort();
    const controller = new AbortController();
    swapping.current = controller;
    setSwaps(found.length);
    await Promise.all(found.map(async ({ index, of }) => {
      // A Top 10 round repeats a ranking, not an answer: the new round is told which question is taken.
      const lists = format === topTenFormat;
      const taken = lists ? roundItem(format, sent, of).question : itemAnswer(roundItem(format, sent, of));
      try {
        const { response, data } = await askServer({ ...settings, language: writtenIn, replace: { game: sent, index,
          // An instruction may be 240 characters, and a question alone can be that long.
          instruction: lists ? `Another round already asks “${taken.slice(0, 110)}”. Write a round about a different ranking, with different entries.`
            : `The answer “${taken}” is already used in this game. Write one with a different answer.` } }, controller.signal);
        if (controller.signal.aborted || !response.ok || !data?.item) return;
        let applied = false;
        onUpdate((previous) => {
          const current = previous?.game;
          if (!current || itemKey(roundItem(format, current, index)) !== itemKey(roundItem(format, sent, index))
            || !validReplacement(format, current, index, data.item)) return previous;
          const next = replaceItem(format, current, index, data.item);
          if (repeatedItems(format, next).some((entry) => entry.index === index || entry.of === index)) return previous;
          applied = true;
          return { ...previous, game: next };
        });
        if (applied) setMarks((marks) => ({ ...marks, [index]: data.note
          ? { note: data.note, changed: !data.doubt }
          : { note: t(lists ? "editor.repeat.swapped.top10" : "editor.repeat.swapped", { answer: taken }), changed: true, repeat: true } }));
      } catch {
        // A swap that fails leaves the item red, for the host to change.
      } finally {
        if (!controller.signal.aborted) setSwaps((count) => Math.max(0, count - 1));
      }
    }));
    if (swapping.current === controller) swapping.current = null;
  }

  // Asks for a second reading of a game the AI has just written, and applies what it corrects.
  // The host can read and edit meanwhile: an item they have changed since is left as they wrote it.
  async function checkFacts(sent, writtenIn, hostNotes, from = {}) {
    checking.current?.abort();
    const controller = new AbortController();
    checking.current = controller;
    setFacts({ state: "checking" });
    try {
      const { response, data } = await askServer({ format, check: { game: sent }, notes: hostNotes, language: writtenIn, ...from }, controller.signal);
      if (controller.signal.aborted) return;
      if (!response.ok || !Array.isArray(data?.fixes)) throw new Error("unchecked");
      const next = {};
      onUpdate((previous) => {
        let current = previous?.game;
        if (!current || !canPlay(format, sent)) return previous;
        for (const { index, item, note } of data.fixes) {
          if (itemKey(roundItem(format, current, index)) !== itemKey(roundItem(format, sent, index))) continue;
          const usable = Boolean(item) && validReplacement(format, current, index, item);
          if (usable) current = replaceItem(format, current, index, item);
          next[index] = { note: typeof note === "string" ? note : "", changed: usable,
            ...(usable ? { original: roundItem(format, sent, index) } : {}) };
        }
        return { ...previous, game: current };
      });
      const found = Object.values(next);
      setMarks((marks) => ({ ...marks, ...next }));
      setFacts({ state: "done", fixed: found.filter(({ changed }) => changed).length,
        unsure: found.filter(({ changed }) => !changed).length, partial: data.checked < data.total });
    } catch {
      if (!controller.signal.aborted) setFacts({ state: "failed" });
    } finally {
      if (checking.current === controller) checking.current = null;
    }
  }

  function showDraft(nextGame, message, nextTopic = topic, nextTopics) {
    stopCheck();
    stopSwaps();
    setMarks({});
    setArrival((count) => count + 1);
    focusDraft.current = true;
    setSaveProblem(null);
    setShareCode(null);
    // A new draft is a new game: saving it adds a game to the host's list instead of changing the one saved before.
    update({ game: { ...nextGame, language }, saved: undefined, topic: nextTopic, ...(nextTopics ? { topics: nextTopics } : {}) });
    setPicked(0);
    setInstruction("");
    setError(null);
    setNotice(message);
  }

  // "Surprise me" deals a New Year's quiz from the game's own questions about the year, which were each looked up
  // in two sources: there is nothing to wait for, and it works without the AI.
  async function dealFromBank() {
    const known = countryCode(origin);
    setReplacement(null);
    setPending("surprise");
    setError(null);
    setNotice("");
    try {
      const texts = await yearTexts(language);
      // The quiz is dealt to a plan of steps and keeps it: a harder question is worth more.
      const steps = planSteps();
      const items = dealYear(texts, { ...settings, country: known, difficulty, steps, avoid: game ? game.items.map(({ question }) => question) : [] });
      if (!items) throw problem("editor.error.draft");
      showDraft({ title: t("year.title"), items, steps }, origin && !known ? "year.notice.world" : "year.notice.ready");
      track("draft", { format, detail: { source: "library", difficulty } });
    } catch (issue) {
      setError({ target: "game", key: issue.key ?? "editor.error.offline", message: issue.message });
    } finally {
      setPending("");
    }
  }

  async function generate(mode = "game") {
    const replace = mode === "item";
    const surprise = mode === "surprise";
    if (year && surprise) return request.current || pending ? undefined : dealFromBank();
    if (request.current || (mode === "game" && needsTopic)) return;
    // Jeopardy is built from up to five topics; a surprise board draws its own from the ready-made list.
    const requestTopics = !board ? undefined : surprise ? shuffle(boardTopics, Math.random).slice(0, maxTopics) : topics;
    const requestTopic = board ? requestTopics.map(topicLabel).join(", ")
      : surprise ? surpriseTopic(topic, Math.random, format, content.library, difficulty === "naughty" ? content.naughty : undefined)
      : party && !topic.trim() ? t("editor.defaultTheme") : topic;
    // A new draft should not bring back what the host has just seen.
    // A Top 10 game is told the questions it has asked, since its answers are whole lists.
    const avoid = !replace && !party && game ? [
      ...formatItems(format, game).map(({ answer, options, correct, answers, question }) => answers ? question : answer ?? options?.[correct]),
      ...(game.final ? [game.final.answer] : []),
    ].filter((entry) => typeof entry === "string" && entry.trim()).map((entry) => entry.slice(0, 120)) : [];
    const controller = new AbortController();
    request.current = controller;
    setReplacement(null);
    setPending(mode);
    setError(null);
    setNotice("");
    if (!replace) showDraftPanel();
    try {
      const { response, data } = await askServer({
        format, ...(year ? settings : { topic: requestTopic }), notes: surprise ? "" : notes, difficulty,
        ...(board && !replace ? { topics: requestTopics.map(topicLabel) } : {}),
        ...(rounds && !replace ? { rounds } : {}),
        ...(avoid.length ? { avoid } : {}),
        // A rewrite stays in the language the rest of the draft was written in.
        language: replace ? gameLanguage(game) : language,
        ...(replace ? { replace: { game, index: picked, instruction } } : {}),
      }, controller.signal);
      if (!response.ok) throw t.has(`error.${data?.code}`) ? problem(`error.${data.code}`) : serverProblem(response, data);
      if (!data) throw problem("editor.error.offline");
      if (replace) {
        onUpdate((previous) => {
          if (!validReplacement(format, previous?.game, picked, data.item)) {
            throw problem(party ? "editor.error.card" : "editor.error.item");
          }
          return { ...previous, game: replaceItem(format, previous.game, picked, data.item) };
        });
        setInstruction("");
        setNotice(`${kind}.replaced`);
        // The new item was read a second time on the way: what that found replaces the item's old mark.
        setMarks(({ [picked]: old, ...others }) => data.note ? { ...others, [picked]: { note: data.note, changed: !data.doubt } } : others);
      } else {
        if (!canPlay(format, data.game)) throw problem("editor.error.draft");
        // Nothing was found in time about a country the game had to look up, so the quiz is about the whole world.
        showDraft(data.game, year && data.abroad === false ? "year.notice.notFound" : "editor.notice.ready", requestTopic, requestTopics);
        track("draft", { format, detail: { source: surprise ? "surprise" : "ai", difficulty } });
        if (!party) {
          void checkFacts(data.game, language, surprise ? "" : notes, year ? { country: origin } : {});
          void swapRepeats(data.game, language, { format, ...(year ? settings : { topic: requestTopic }), notes: surprise ? "" : notes, difficulty,
            ...(board ? { topics: requestTopics.map(topicLabel) } : {}) });
        }
      }
    } catch (issue) {
      if (controller.signal.aborted) return;
      if (surprise) {
        showDraft(surpriseGame(format, Math.random, content, difficulty, rounds), party ? "editor.notice.shuffled" : "editor.notice.library");
        // A ready-made game stood in for the one the AI could not write.
        track("draft", { format, detail: { source: "library" } });
        return;
      }
      const key = ranOut(issue) ? "error.timeout"
        : issue instanceof SyntaxError || issue instanceof TypeError ? "editor.error.offline" : issue.key;
      if (!replace) track("draft_failed", { format, detail: { code: key ?? "unknown" } });
      setError({ target: replace ? "item" : "game", key, message: issue.message });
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
  const checkingFacts = facts?.state === "checking";
  // The button that takes the draft on is docked at the foot of its panel, with the way back beside it. Until a
  // draft is being written, the way back stands with the two buttons that make one.
  const drafting = Boolean(game) || Boolean(pending);
  const canGo = ready && !repeats.length && !pending && !partyRoster?.error && !checkingFacts;
  const go = () => onPlay(game, partyRoster?.names);
  // What holds the draft back: the items still to finish, marked in the picker, or else what a draft needs.
  const notReady = unfinished.length ? t("editor.unfinished", { count: unfinished.length })
    : ready && repeats.length ? t(`${swaps ? "editor.repeats.fixing" : "editor.repeats"}${format === topTenFormat ? ".top10" : ""}`, { count: repeats.length })
    : t(party ? "editor.notReady.party" : "editor.notReady.trivia");
  // Where "Show me" leads: the first item still to finish, or else the first answer used twice.
  const marked = unfinished.length ? unfinished : ready ? repeated : [];
  const goText = t(party ? "editor.playDeck" : "editor.toTeams");
  const mark = marks[picked];
  const flagged = Object.keys(marks).map(Number);
  const review = useRef(null);
  function nextFlag() {
    pick(flagged.find((index) => index > picked) ?? flagged[0]);
    requestAnimationFrame(() => {
      review.current?.focus({ preventScroll: true });
      review.current?.scrollIntoView({ block: "center" });
    });
  }
  const markTitle = (entry) => t(entry.repeat ? "editor.repeat.title" : entry.changed ? "editor.facts.corrected" : "editor.facts.unsure");
  const markLabel = (index) => marks[index] ? ` (${markTitle(marks[index])})` : "";
  // The item the picked one repeats, named as the picker names it.
  const repeatOf = repeats.find(({ index }) => index === picked)?.of;
  const placeName = (index) => index === final ? t("final.name") : board
    ? t("editor.tile", { category: categoryName(Math.floor(index / size)), points: boardPoints[index % size] })
    : `${t(`${kind}.numbered`, { number: index + 1 })}${year ? ` (${monthName(index, language)})` : ""}`;
  const markKind = (index) => marks[index] ? marks[index].changed ? "corrected" : "unsure" : undefined;
  // A New Year's quiz with a plan of steps: its harder questions are worth more, and the picker says what each is worth.
  const worth = year && Boolean(yearSteps(game));
  // A save links the draft to its saved copy, unless a new draft has arrived since Save was pressed: `arrival` is the
  // draft that was on screen then.
  const linkSaved = (link) => {
    if (shownDraft.current !== arrival) return;
    onUpdate((previous) => previous?.game ? { ...previous, saved: link } : previous);
  };

  const createLabel = t(game ? "editor.newDraft" : party ? "editor.createDeck" : "editor.createGame");
  const notesField = (
    <label><span>{t(year ? "year.memories" : "editor.notes")} <small>{t("common.optional")}</small></span>
      <textarea maxLength={1500} rows={party || year ? 2 : 3} value={notes}
        placeholder={t(party ? "editor.notesPlaceholder.party" : year ? "year.notesPlaceholder" : format === topTenFormat ? "editor.notesPlaceholder.top10" : "editor.notesPlaceholder.trivia")}
        onChange={(event) => update({ notes: event.target.value })} />
      <small>{year ? t("year.notesHint", { create: createLabel, surprise: t("common.surprise") })
        : t(format === topTenFormat ? "editor.notesHint.top10" : "editor.notesHint")}</small>
    </label>
  );

  return (
    <div className="standard-page" data-party={party ? format : undefined} data-year={year ? "" : undefined}>
      {year ? <NewYearHeading format={format} intro={t("editor.summary.year")} /> : <>
        <h1 tabIndex={-1} data-page-heading>{t(`format.${format}.name`)}</h1>
        <p className="intro">{t(party ? "editor.intro.party" : "editor.intro.trivia")}</p>
      </>}
      <div className="editor-grid">
        <aside className="panel brief-panel" aria-label={t("editor.details")}>
          <form onSubmit={(event) => {
            event.preventDefault();
            create("game");
          }}>
            <fieldset disabled={Boolean(pending)}>
              <legend>{t(year ? "year.customize" : party ? "editor.legend.party" : "editor.legend.trivia")}</legend>
              {year && notesField}
              {party && <PartyRoster value={roster} onChange={onRosterChange} error={partyRoster.error} />}
              {board ? <TopicPicker topics={topics} onChange={(next) => update({ topics: next })} />
                : year ? <YearSettings country={country} place={place} areas={draft?.areas} onChange={update} />
                : <label><span>{t(party ? "editor.theme" : "editor.topic")}{party && <small>{t("common.optional")}</small>}</span>
                  <textarea maxLength={240} rows={party ? 2 : 3} value={topic}
                    placeholder={t(party ? "editor.themePlaceholder" : format === topTenFormat ? "editor.topicPlaceholder.top10" : "editor.topicPlaceholder")}
                    required={!party} onChange={(event) => update({ topic: event.target.value })} />
                </label>}
              <div className="game-settings">
                {/* A trivia game is told who plays on its next page, so only a card game without a list of names asks here. */}
                {party && !roster.trim() && <PlayerPicker value={playerCount} onChange={onPlayerCountChange} />}
                {/* A Top 10 game is as long as the host likes: the number is for the next draft, like the difficulty.
                    The screens call a round a question: the host found "rounds" could be read as whole games. */}
                {rounds && <Stepper label={t("editor.questions")} value={rounds} min={topTenRounds.min} max={topTenRounds.max}
                  onChange={(value) => update({ rounds: value })} />}
                <Segmented label={t(party ? "common.vibe" : "editor.difficulty")} value={difficulty}
                  onChange={(value) => update({ difficulty: value })}
                  hint={party && difficulty === "naughty" ? t("vibe.naughty.hint") : undefined}
                  options={(party ? vibes : difficulties).map((value) => ({ value, label: t(`${party ? "vibe" : "difficulty"}.${value}`) }))} />
              </div>
              {!party && <p className="field-note difficulty-hint">{t(`difficulty.hint.${difficulty}`)}</p>}
              {/* A card game shows a card in the picked tone, so the three can be told apart before a deck is written. */}
              {/* Naughty has no sample card: picking it shows its own line, which says who it is for. */}
              {party && difficulty !== "naughty" && <p className="field-note difficulty-hint vibe-sample" aria-live="polite">{t(`vibe.sample.${format}.${difficulty}`)}</p>}
              {party && <DrinkLevel value={drinks} onChange={onDrinksChange} />}
              {!year && notesField}
              {/* Until there is a draft, these stay at the foot of the screen while the form is filled in. */}
              <div className="game-create-actions" data-docked={game ? undefined : ""}>
                {needsTopic && !pending && <p className="dock-note dock-note--hint">
                  {t(board ? "editor.needsTopic.board" : year ? "year.needsPlace" : "editor.needsTopic.text")}</p>}
                {!drafting && <BackButton label={t("common.allGames")} onClick={onBack} />}
                <button type="submit" className="button" disabled={needsTopic}>
                  {pending === "game" ? t("editor.creating") : createLabel}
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
              {error?.target === "game" && <p role="alert" className="error" ref={failure}>{errorText}</p>}
            </fieldset>
          </form>
        </aside>
        <section className="panel draft-panel" ref={draftPanel} aria-label={t("editor.draft")} aria-busy={Boolean(pending)}>
          {!game && year
            ? <YearPreview country={country} place={place} areas={settings.areas} difficulty={difficulty} busy={pending} headingRef={draftHeading} />
            : <div className="section-top">
              <h2 ref={draftHeading} tabIndex={-1}>
                {t(game ? party ? "editor.reviewDeck" : "editor.reviewGame" : "editor.preview")}
              </h2>
            </div>}
          {/* Keeping the game and sending it to friends: both ask for an account the first time. */}
          {game && <div className="draft-keep">
            <SaveGameButton format={format} draft={draft} disabled={Boolean(pending)} onProblem={setSaveProblem}
              onSaved={linkSaved} />
            <ShareGameButton format={format} draft={draft} disabled={Boolean(pending)} onProblem={setSaveProblem}
              onSaved={linkSaved} onShared={(code) => { if (shownDraft.current === arrival) setShareCode(code); }} />
          </div>}
          {game && saveProblem && <p role="alert" className="error">{t(saveProblem)}</p>}
          {game && shareCode && draft?.saved && <ShareBox code={shareCode} title={game.title}
            outdated={draft.saved.stamp !== gameStamp(format, game)} onDone={() => setShareCode(null)}
            onStop={async () => {
              await unshare(draft.saved.id);
              setShareCode(null);
            }} />}
          {!game && !year && <div className="preview-placeholder" data-busy={pending ? "" : undefined}>
            <GameArt format={format} size={86} />
            <div>
              <p className="preview-format">
                {party ? t("editor.summary.party", { count: details.count }) : t(`editor.summary.${format}`, { count: rounds })}
              </p>
              <p className="field-note">{party ? t(`format.${format}.rules`) : t("editor.previewNote")}</p>
            </div>
          </div>}
          {pending && <LoadingState>
            {t(pending === "item" ? "editor.writingItem" : board ? "editor.writingBoard" : "editor.writingGame")}
          </LoadingState>}
          {notice && !(facts && notice === "editor.notice.ready") && <p role="status" className="notice">{t(notice)}</p>}
          {game && !pending && checkingFacts && <p role="status" className="facts-status facts-status--checking">
            <CircleNotch size={20} className="loading-icon" aria-hidden="true" />
            <span>{t("editor.facts.checking")}</span>
            <button className="text-button" type="button" onClick={() => stopCheck({ state: "skipped" })}>{t("editor.facts.skip")}</button>
          </p>}
          {game && !pending && facts?.state === "done" && <p role="status" className="facts-status">
            {[t("editor.facts.checked"),
              ...(facts.fixed ? [t("editor.facts.fixed", { count: facts.fixed })] : []),
              ...(facts.unsure ? [t("editor.facts.doubts", { count: facts.unsure })] : []),
              ...(!facts.fixed && !facts.unsure && !facts.partial ? [t("editor.facts.clean")] : []),
              ...(facts.partial ? [t("editor.facts.partial")] : [])].join(language === "ja" ? "" : " ")}
          </p>}
          {game && !pending && flagged.length > 0 && <button className="text-button" type="button" onClick={nextFlag}>
            {t("editor.facts.next")} ({flagged.length})
          </button>}
          {game && !pending && facts?.state === "failed" && <p role="status" className="facts-status facts-status--failed">
            {t("editor.facts.failed")}</p>}
          {game && (
            <fieldset className="draft-fields" key={arrival} disabled={Boolean(pending)}>
              <label><span>{t("editor.title")}</span>
                <input maxLength={72} value={game.title} onChange={(event) => update({ game: { ...game, title: event.target.value } })} />
              </label>
              <div className={`item-picker item-picker--${format}`} role="group" aria-label={t(`${kind}.choose`)}
                data-size={board ? size : undefined} style={board ? { "--board-size": size } : undefined}>
                {board ? game.categories.map((category, column) => (
                  <div className="editor-category" key={column}>
                    <span lang={game.categories[column].name ? gameLanguage(game) : undefined}>{categoryName(column)}</span>
                    {boardPoints.slice(0, size).map((points, row) => {
                      const index = column * size + row;
                      return <button type="button" key={points} aria-pressed={picked === index} data-fact={markKind(index)}
                        data-missing={unfinished.includes(index) || repeated.includes(index) || undefined}
                        aria-label={t("editor.tile", { category: categoryName(column), points }) + markLabel(index)}
                        onClick={() => pick(index)}>{points}</button>;
                    })}
                  </div>
                )) : items.map((_, index) => (
                  <button type="button" key={index} aria-pressed={picked === index} data-fact={markKind(index)}
                    data-missing={unfinished.includes(index) || repeated.includes(index) || undefined}
                    aria-label={(worth ? t("editor.tile", { category: placeName(index), points: yearPoints(game, index) }) : placeName(index)) + markLabel(index)}
                    onClick={() => pick(index)}>
                    {/* A month of the New Year's quiz shows what its question is worth, as a board's tile does. */}
                    {year ? <>{monthName(index, language, "short")}{worth && <small>{yearPoints(game, index)}</small>}</> : index + 1}
                  </button>
                ))}
                {final !== null && <button type="button" className="final-tile" aria-pressed={picked === final}
                  data-fact={markKind(final)} data-missing={unfinished.includes(final) || repeated.includes(final) || undefined} aria-label={marks[final] ? t("final.name") + markLabel(final) : undefined}
                  onClick={() => pick(final)}>{t("final.name")}</button>}
              </div>
              {worth && <p className="field-note worth-note">{t("year.worthHint")}</p>}
              {board && picked !== final && <label><span>{t("editor.categoryName")}</span>
                <input maxLength={28} value={game.categories[categoryIndex].name}
                  onChange={(event) => update({ game: {
                    ...game,
                    categories: game.categories.map((category, index) => index === categoryIndex
                      ? { ...category, name: event.target.value } : category),
                  } })} />
              </label>}
              {repeatOf !== undefined && <p className="fact-note" data-fact="repeat" role="status">
                <strong>{t(format === topTenFormat ? "editor.repeat.same.top10" : "editor.repeat.same", { place: placeName(repeatOf) })}</strong>
                <button className="text-button" type="button" onClick={() => pick(repeatOf)}>{t("editor.repeat.show")}</button>
              </p>}
              {mark && <p ref={review} tabIndex={-1} className="fact-note" data-fact={markKind(picked)}>
                <strong>{markTitle(mark)}</strong>
                {mark.note && <span lang={mark.repeat ? undefined : gameLanguage(game)}>{mark.note}</span>}
                {mark.original && <button className="text-button" type="button" onClick={() => {
                  update({ game: replaceItem(format, game, picked, mark.original) });
                  setMarks(({ [picked]: old, ...others }) => others);
                }}>{t("editor.facts.restore")}</button>}
              </p>}
              <ItemFields format={format} item={pickedItem} writtenIn={gameLanguage(game)}
                onChange={(item) => {
                  update({ game: replaceItem(format, game, picked, item) });
                  // An item the host has rewritten is theirs: what the check said about it no longer applies.
                  if (mark) setMarks(({ [picked]: old, ...others }) => others);
                }} />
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
            </fieldset>
          )}
          {drafting && <div className="go-dock draft-go">
            {/* This is the one place that says what is missing, so it also leads to it. */}
            {!canGo && !pending && !checkingFacts && <p className="dock-note unfinished-note" role="status">
              {partyRoster?.error ? t(`roster.error.${partyRoster.error}`) : notReady}
              {!partyRoster?.error && marked.some((index) => index !== picked) && <button type="button" className="text-button"
                onClick={() => pick(marked.find((index) => index !== picked))}>{t("editor.unfinished.show")}</button>}
            </p>}
            <BackButton label={t("common.allGames")} onClick={onBack} />
            <button className="button" disabled={!canGo} onClick={go}>{goText}</button>
          </div>}
        </section>
      </div>
      {/* For whoever came to read about the game. Once a game is being made, the page is the builder alone. */}
      {!drafting && <GameGuide format={format} />}
    </div>
  );
}
