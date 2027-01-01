import { useEffect, useId, useRef, useState } from "react";
import { Check, Copy, DownloadSimple, Image, PaperPlaneTilt, ShareNetwork, Sparkle, Star, X } from "@phosphor-icons/react";
import { BackButton } from "./Controls.jsx";
import { askServer } from "./Editor.jsx";
import { Celebration } from "./GameFeedback.jsx";
import { useLanguage } from "./Language.jsx";
import {
  bingoDraft, bingoFormat, bingoLines, bingoNames, bingoYear, cardFromLink, cardLink, cardNames, freeCell, hasCardLink, keepCard, makeCard,
  maxNotes, maxSquare, readPredictions, readyPredictions, rewrite, squareCount, squareOf, tick, wrapText,
} from "./bingo.mjs";
import { pagePath } from "./pages.mjs";
import { ranOut } from "./request.mjs";
import { track } from "./track.mjs";

const cells = Array.from({ length: squareCount + 1 }, (_, cell) => cell);
const touch = () => matchMedia("(pointer: coarse)").matches;

// A small card with a line of five on its way, for the setup page.
function MiniCard() {
  return <svg className="pals" viewBox="0 0 360 202" aria-hidden="true" fill="none">
    <g stroke="#14204e" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" transform="rotate(-6 180 101)">
      <rect x="92" y="14" width="176" height="176" rx="16" fill="#2039bd" />
      {[0, 1, 2].flatMap((row) => [0, 1, 2].map((column) => <rect key={`${row}${column}`} x={104 + column * 53} y={26 + row * 53} width="46" height="46" rx="8"
        fill={row === 1 && column === 1 ? "#ffca55" : row === column ? "#ff987e" : "#fffaf0"} />))}
      <path d="m116 50 8 9 14-18M222 156l8 9 14-18" strokeWidth="6" />
      <path fill="#fffaf0" d="m180 85 5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" />
    </g>
    <path fill="#ff795c" d="m42 33 5 12 12 4-12 5-5 12-4-12-13-5 13-4zm276 86 5 13 13 5-13 5-5 13-5-13-13-5 13-5z" />
    <path fill="#ffca55" d="m306 28 4 9 9 4-9 4-4 9-4-9-9-4 9-4zM58 142l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" />
  </svg>;
}

function BingoSetup({ roster, onRosterChange, draft, onChange, onMade, onMine, broken, onBack }) {
  const { language, t, content } = useLanguage();
  const help = useId();
  const request = useRef(null);
  const [writing, setWriting] = useState(false);
  const [failed, setFailed] = useState("");
  const { names, error } = bingoNames(roster);
  const { own, error: ownError } = readPredictions(draft.own);
  const problem = error ? t(`roster.error.${error}`)
    : ownError ? t(`bingo.${ownError}`, { count: ownError === "long" ? maxSquare : squareCount }) : "";
  const left = squareCount - own.length;

  useEffect(() => () => request.current?.abort(), []);

  async function create(surprise) {
    if (problem || request.current) return;
    let written = [];
    setFailed("");
    if (!surprise && left) {
      const controller = new AbortController();
      request.current = controller;
      setWriting(true);
      try {
        const { response, data } = await askServer({ format: bingoFormat, names, own, notes: draft.notes, language }, controller.signal);
        if (!response.ok || !Array.isArray(data?.squares)) {
          throw Object.assign(new Error("No card"), { key: t.has(`error.${data?.code}`) ? `error.${data.code}` : "error.failed" });
        }
        written = data.squares;
      } catch (issue) {
        if (controller.signal.aborted) return;
        const key = issue.key ?? (ranOut(issue) ? "error.timeout" : "editor.error.offline");
        track("draft_failed", { format: bingoFormat, detail: { code: key } });
        setFailed(key);
        return;
      } finally {
        request.current = null;
        if (!controller.signal.aborted) setWriting(false);
      }
    }
    const ready = readyPredictions(content.bingo, names, t("bingo.someone"));
    onMade(makeCard({ own, written, ready, names, language }), surprise ? "library" : left ? "ai" : "own");
  }

  return <div className="standard-page spy-setup friends-setup bingo-setup">
    <section className="spy-intro">
      <div className="spy-banner">
        <div><h1 data-page-heading tabIndex={-1}>{t("format.bingo.name")}</h1><p>{t("bingo.meta")}</p></div>
        <MiniCard />
      </div>
      <ol>{[1, 2, 3].map((n) => <li key={n}>{t("bingo.rule" + n)}</li>)}</ol>
    </section>
    <form className="panel" aria-busy={writing} onSubmit={(event) => { event.preventDefault(); void create(false); }}>
      {broken && <p role="alert" className="error">{t("bingo.broken")}</p>}
      <label><span>{t("bingo.names")} <small>{t("common.optional")}</small></span>
        <textarea rows={2} maxLength={720} value={roster} placeholder={t("roster.placeholder")} aria-label={t("bingo.names")} aria-describedby={`${help}-names`}
          aria-invalid={Boolean(error)} onChange={(event) => onRosterChange(event.target.value)} />
        <small id={`${help}-names`}>{t("bingo.namesHelp")}</small>
      </label>
      <label><span>{t("bingo.own")} <small>{t("common.optional")}</small></span>
        <textarea rows={3} maxLength={2000} value={draft.own} placeholder={t("bingo.ownExample")} aria-label={t("bingo.own")} aria-describedby={`${help}-own`}
          aria-invalid={Boolean(ownError)} onChange={(event) => onChange({ own: event.target.value })} />
        <small id={`${help}-own`}>{t("bingo.ownHelp")}</small>
      </label>
      <label><span>{t("bingo.notes")} <small>{t("common.optional")}</small></span>
        <textarea rows={2} maxLength={maxNotes} value={draft.notes} placeholder={t("bingo.notesExample")} aria-label={t("bingo.notes")} aria-describedby={`${help}-notes`}
          onChange={(event) => onChange({ notes: event.target.value })} />
        <small id={`${help}-notes`}>{t("bingo.privacy", { create: t("bingo.create") })}</small>
      </label>
      {onMine && <button type="button" className="text-button" onClick={onMine}>{t("bingo.mine")}</button>}
      <div className="go-dock">
        <p role="status" className={problem || failed ? "dock-note" : "dock-note dock-note--hint"}>
          {problem || (failed ? t(failed) : writing ? t("bingo.writing") : left ? t("bingo.left", { count: left, create: t("bingo.create"), surprise: t("common.surprise") }) : t("bingo.yours"))}
        </p>
        <BackButton label={t("common.allGames")} onClick={onBack} />
        <button type="button" className="button button-outline" disabled={Boolean(problem) || writing} onClick={() => void create(true)}>{t("common.surprise")}</button>
        <button type="submit" className="button" disabled={Boolean(problem) || writing}>
          {writing && <Sparkle className="bingo-writing" size={18} weight="fill" aria-hidden="true" />}{t("bingo.create")}
        </button>
      </div>
    </form>
  </div>;
}

// The card as a picture of 1080 by 1350, the shape a chat and a feed show whole.
function drawCard(card) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const pen = canvas.getContext("2d");
  const family = `"DM Sans Variable", sans-serif`;
  const box = (x, y, width, height, radius, color) => {
    pen.fillStyle = color;
    pen.beginPath();
    pen.roundRect(x, y, width, height, radius);
    pen.fill();
  };
  const font = (size, weight) => { pen.font = `${weight} ${size}px ${family}`; };
  // The largest size from `most` down at which the text fits its box. A word is cut only where 20 px is still too large
  // for it. Japanese has no spaces, and breaks between any of its words.
  const fitted = (text, width, height, most, weight) => {
    for (let size = most; ; size--) {
      font(size, weight);
      if (size > 20 && card.language !== "ja" && text.split(" ").some((word) => pen.measureText(word).width > width)) continue;
      const lines = wrapText(text, width, (part) => pen.measureText(part).width, card.language);
      if (size <= 14 || lines.length * size * 1.13 <= height) return { size, lines };
    }
  };
  pen.fillStyle = "#101e57";
  pen.fillRect(0, 0, 1080, 1350);
  pen.fillStyle = "#4057bf45";
  for (let ray = 0; ray < 15; ray++) {
    const angle = ray * Math.PI / 7.5;
    pen.beginPath();
    pen.moveTo(540, 250);
    pen.lineTo(540 + 1600 * Math.cos(angle), 250 + 1600 * Math.sin(angle));
    pen.lineTo(540 + 1600 * Math.cos(angle + .21), 250 + 1600 * Math.sin(angle + .21));
    pen.fill();
  }
  pen.textBaseline = "alphabetic";
  pen.textAlign = "left";
  font(122, 850);
  const wide = pen.measureText(`${card.year} BINGO`).width;
  pen.fillStyle = "#ffce61";
  pen.fillText(card.year, 540 - wide / 2, 138);
  pen.fillStyle = "#fffaf0";
  pen.textAlign = "right";
  pen.fillText("BINGO", 540 + wide / 2, 138);
  pen.textAlign = "center";
  const names = cardNames(card);
  if (names) {
    const { size, lines } = fitted(names, 960, 46, 40, 700);
    pen.fillText(lines.length > 1 ? `${lines[0]}…` : lines[0], 540, 154 + size);
  }
  const winning = new Set(bingoLines(card.marks).flat());
  const [wideCell, tallCell, gap] = [190, 196, 11];
  const [left, top] = [(1080 - 5 * wideCell - 4 * gap) / 2, 232];
  pen.textBaseline = "middle";
  for (const cell of cells) {
    const x = left + (cell % 5) * (wideCell + gap);
    const y = top + Math.floor(cell / 5) * (tallCell + gap);
    const free = cell === freeCell;
    const ticked = card.marks.includes(cell);
    if (winning.has(cell)) box(x - 5, y - 5, wideCell + 10, tallCell + 10, 23, "#ffce61");
    box(x, y, wideCell, tallCell, 18, free ? "#ffce61" : ticked ? "#cf4429" : "#fffaf1");
    pen.fillStyle = free || !ticked ? "#111a4e" : "#ffffff";
    if (free) {
      font(56, 850);
      pen.fillText("★", x + wideCell / 2, y + tallCell / 2 - 28);
      font(50, 850);
      pen.fillText(card.year, x + wideCell / 2, y + tallCell / 2 + 36);
      continue;
    }
    const { size, lines } = fitted(card.squares[squareOf(cell)], wideCell - 20, tallCell - 20, 29, 680);
    lines.forEach((line, row) => pen.fillText(line, x + wideCell / 2, y + tallCell / 2 + (row - (lines.length - 1) / 2) * size * 1.13));
  }
  pen.fillStyle = "#ffe193";
  font(37, 750);
  pen.fillText("onemoreround.site/bingo", 540, 1305);
  return canvas;
}

// The picture is shown before it is saved: a browser inside another app often refuses a download, and there the
// picture can still be held down and kept.
function PictureDialog({ card, onClose }) {
  const { t } = useLanguage();
  const dialog = useRef(null);
  const label = useId();
  const [picture, setPicture] = useState(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => {
    let url;
    let ended = false;
    // The picture is drawn in the site's own letters, once they are there.
    Promise.all([680, 850].map((weight) => document.fonts.load(`${weight} 40px "DM Sans Variable"`))).catch(() => {}).then(() => {
      drawCard(card).toBlob((blob) => {
        if (!blob || ended) return;
        url = URL.createObjectURL(blob);
        const file = new File([blob], `bingo-${card.year}.png`, { type: "image/png" });
        setPicture({ url, file, shares: touch() && Boolean(navigator.canShare?.({ files: [file] })) });
      }, "image/png");
    });
    return () => {
      ended = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [card]);
  const counted = () => track("share", { format: bingoFormat, detail: { way: "picture" } });
  return <dialog ref={dialog} className="account-dialog bingo-picture" aria-labelledby={label} onClose={onClose}
    onClick={(event) => { if (event.target === event.currentTarget) dialog.current.close(); }}>
    <div className="bingo-picture-sheet">
      <div className="bingo-picture-top">
        <h2 id={label}>{t("bingo.picture")}</h2>
        <button type="button" className="icon-button" aria-label={t("account.close")} onClick={() => dialog.current.close()}><X size={20} weight="bold" aria-hidden="true" /></button>
      </div>
      {picture ? <img src={picture.url} width="1080" height="1350" alt={`${card.year} Bingo. ${card.squares.join(". ")}`} /> : <div className="bingo-picture-wait" />}
      <p>{t("bingo.pictureHelp")}</p>
      <div className="bingo-picture-actions">
        {picture?.shares && <button type="button" className="button" onClick={() => {
          navigator.share({ files: [picture.file] }).then(counted, () => {});
        }}><ShareNetwork size={20} weight="bold" aria-hidden="true" />{t("bingo.sharePicture")}</button>}
        {picture && <a className={picture.shares ? "button button-outline" : "button"} href={picture.url} download={picture.file.name} onClick={counted}>
          <DownloadSimple size={20} weight="bold" aria-hidden="true" />{t("bingo.savePicture")}</a>}
      </div>
    </div>
  </dialog>;
}

function BingoCard({ card, others, arrived, onCard, onOther, onNew, onBack }) {
  const { language, t } = useLanguage();
  const [changing, setChanging] = useState(false);
  const [picture, setPicture] = useState(false);
  const [cheer, setCheer] = useState(0);
  const [copied, setCopied] = useState("");
  const [link, setLink] = useState("");
  const field = useRef(null);
  const appeared = useRef(performance.now());
  const complete = bingoLines(card.marks);
  const winning = new Set(complete.flat());
  const names = cardNames(card);

  // The link is ready before it is asked for: some browsers only share or copy in the very moment of the tap.
  useEffect(() => {
    let ended = false;
    void cardLink(card).then((code) => {
      if (!ended) setLink(`${window.location.origin}${pagePath(language, { format: bingoFormat })}?ref=card${code}`);
    });
    return () => { ended = true; };
  }, [card, language]);
  useEffect(() => {
    if (copied !== "yes") return undefined;
    const timer = setTimeout(() => setCopied(""), 2200);
    return () => clearTimeout(timer);
  }, [copied]);
  useEffect(() => { if (copied === "no") field.current?.select(); }, [copied]);

  function mark(cell) {
    const next = tick(card, cell);
    const now = bingoLines(next.marks).length;
    if (now > complete.length) {
      setCheer((count) => count + 1);
      if (!complete.length) track("finish", { format: bingoFormat });
    }
    onCard(next);
  }

  async function send() {
    const sent = () => track("share", { format: bingoFormat, detail: { way: "link" } });
    if (touch() && typeof navigator.share === "function") {
      try {
        await navigator.share({ text: t("bingo.message", { year: card.year }), url: link });
        return sent();
      } catch (issue) {
        if (issue?.name === "AbortError") return undefined;
      }
    }
    try {
      await navigator.clipboard.writeText(link);
      setCopied("yes");
      return sent();
    } catch {
      // Where the browser will not copy, the link is shown and selected so it can be copied by hand.
      return setCopied("no");
    }
  }

  return <div className="standard-page bingo-page" onClickCapture={(event) => {
    // The second tap of a double tap on the button that made the card is not for the card.
    if (performance.now() - appeared.current > 400) return;
    event.preventDefault();
    event.stopPropagation();
  }}>
    <section className="panel bingo-play">
      <div className="bingo-card">
        {cheer > 0 && <Celebration key={cheer} />}
        <h1 data-page-heading tabIndex={-1}><b>{card.year}</b> BINGO</h1>
        {names && <p className="bingo-names" lang={card.language}>{names}</p>}
        <div className="bingo-grid" lang={card.language}>
          {cells.map((cell) => cell === freeCell
            ? <div className="bingo-cell bingo-free" key={cell} data-line={winning.has(cell) ? "" : undefined}>
              <Star weight="fill" aria-hidden="true" /><span aria-label={t("bingo.free")} role="img">{card.year}</span></div>
            : <button type="button" className="bingo-cell" key={cell} aria-pressed={card.marks.includes(cell)} data-line={winning.has(cell) ? "" : undefined}
              data-long={card.squares[squareOf(cell)].length > (card.language === "ja" ? 17 : 36) ? "" : undefined} onClick={() => mark(cell)}>
              <span>{card.squares[squareOf(cell)]}</span></button>)}
        </div>
      </div>
      <div className="bingo-side">
        <p role="status" className="bingo-status">{complete.length ? <b>{t("bingo.lines", { count: complete.length })}</b> : t("bingo.hint")}</p>
        <p className="bingo-count">{t("bingo.done", { count: card.marks.length, total: squareCount })}</p>
        {/* What the card is for comes first: a friend who opened a sent card read the offer of another one before that. */}
        {arrived && <div className="bingo-invite">
          <p>{t("bingo.arrived")}</p>
          <button type="button" className="button button-outline" onClick={onNew}>{t("bingo.new")}</button>
        </div>}
        <p className="field-note">{t("bingo.keep")}</p>
        {copied === "no" && <label className="share-link"><span>{t("share.label")}</span>
          <input ref={field} readOnly value={link} onFocus={(event) => event.target.select()} /></label>}
        {changing ? <form className="bingo-change" onSubmit={(event) => {
          event.preventDefault();
          const texts = new FormData(event.currentTarget).getAll("square");
          onCard(texts.reduce((changed, text, square) => rewrite(changed, square, text), card));
          setChanging(false);
        }}>
          {card.squares.map((text, square) => <label key={square}><span>{t("bingo.square", { number: square + 1 })}</span>
            <input name="square" lang={card.language} defaultValue={text} maxLength={maxSquare} autoComplete="off" /></label>)}
          <button type="submit" className="button">{t("bingo.changeDone")}</button>
        </form> : <div className="bingo-more">
          <button type="button" className="text-button" onClick={() => setChanging(true)}>{t("bingo.change")}</button>
          {!arrived && <button type="button" className="text-button" onClick={onNew}>{t("bingo.new")}</button>}
        </div>}
        {others.length > 0 && <div className="bingo-others">
          <h2>{t("bingo.others")}</h2>
          {others.map((other) => <button type="button" className="button button-outline" key={other.squares.join()} lang={other.language} onClick={() => onOther(other)}>
            {other.year} · {cardNames(other) || other.squares[0]}</button>)}
        </div>}
      </div>
      <div className="go-dock">
        <BackButton label={t("common.allGames")} onClick={onBack} />
        <button type="button" className="button button-outline" onClick={() => setPicture(true)}><Image size={20} weight="bold" aria-hidden="true" />{t("bingo.picture")}</button>
        <button type="button" className="button" disabled={!link} onClick={() => void send()}>
          {copied === "yes" ? <Check size={20} weight="bold" aria-hidden="true" /> : touch() ? <PaperPlaneTilt size={20} weight="bold" aria-hidden="true" /> : <Copy size={20} weight="bold" aria-hidden="true" />}
          <span aria-live="polite">{t(copied === "yes" ? "share.copied" : touch() ? "bingo.send" : "share.copy")}</span></button>
      </div>
    </section>
    {picture && <PictureDialog card={card} onClose={() => setPicture(false)} />}
  </div>;
}

// The game's one page: the setup, or the card on top of the ones this device keeps. A card is no game on the
// table (src/table.mjs): it is played all year, so starting another game must never end it.
export function Bingo({ roster, onRosterChange, draft, onUpdate, onBack }) {
  const saved = bingoDraft(draft);
  const [first, ...others] = saved.cards;
  const [making, setMaking] = useState(!first);
  const [arrival, setArrival] = useState(() => hasCardLink(window.location.hash) ? "opening" : "");
  const change = (update) => onUpdate((previous) => {
    const now = bingoDraft(previous);
    return { ...now, ...update(now) };
  });
  const place = (card) => change(({ cards }) => ({ cards: keepCard(cards, card) }));
  const latest = useRef(null);
  latest.current = place;

  // A card a friend sent is in the address. It is put with this device's own cards, and taken out of the address
  // so a reload does not bring it back on top.
  useEffect(() => {
    let ended = false;
    async function open() {
      const { hash, pathname, search } = window.location;
      if (!hasCardLink(hash)) return;
      const card = await cardFromLink(hash);
      if (ended) return;
      try { window.history.replaceState(window.history.state, "", pathname + search); } catch { /* Kept as it is. */ }
      if (card) {
        latest.current(card);
        setMaking(false);
        track("shared_open", { format: bingoFormat });
      }
      setArrival(card ? "arrived" : "broken");
    }
    void open();
    window.addEventListener("hashchange", open);
    return () => {
      ended = true;
      window.removeEventListener("hashchange", open);
    };
  }, []);

  if (arrival === "opening") return <div className="standard-page"><h1 data-page-heading tabIndex={-1}>{bingoYear} BINGO</h1></div>;
  if (making || !first) {
    return <BingoSetup roster={roster} onRosterChange={onRosterChange} draft={saved} onChange={(patch) => change(() => patch)} onBack={onBack}
      broken={arrival === "broken"} onMine={first ? () => setMaking(false) : undefined}
      onMade={(card, source) => {
        place(card);
        setMaking(false);
        setArrival("");
        track("draft", { format: bingoFormat, detail: { source } });
        track("start", { format: bingoFormat, detail: { players: card.names.length } });
        window.scrollTo(0, 0);
      }} />;
  }
  return <BingoCard key={first.squares.join()} card={first} others={others} arrived={arrival === "arrived"} onBack={onBack}
    onCard={(next) => change(({ cards }) => ({ cards: [next, ...cards.slice(1)] }))}
    onOther={(card) => { place(card); window.scrollTo(0, 0); }}
    onNew={() => {
      // Whoever came with a friend's link has no friends' list yet, and the card in front of them names the same people.
      if (!roster.trim() && first.names.length) onRosterChange(first.names.join(", "));
      setMaking(true);
      window.scrollTo(0, 0);
    }} />;
}
