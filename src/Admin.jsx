import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ArrowCounterClockwise, Bug, ChatCircleDots, Check, CircleNotch, EnvelopeSimple, Lightbulb, Minus, Table, ChartLine,
  Trash, Tray, TrendDown, TrendUp, WarningCircle, X } from "@phosphor-icons/react";
import { useAccount } from "./Account.jsx";
import { Segmented } from "./Controls.jsx";
import { GameArt } from "./GameArt.jsx";
import { useLanguage } from "./Language.jsx";
import { accountProblem, validEmail } from "./account.mjs";
import { listFeedback, markFeedback, removeFeedback, siteOverview } from "./cloud.mjs";
import { languages } from "./i18n/languages.mjs";
import { actionNames, change, draftSources, eventFormats, feedbackEntry, funnelSteps, overviewOf, retiredFormats, scaleTop } from "./insights.mjs";
import { seasonalFormats } from "./seasons.mjs";
import { leaveUncounted } from "./track.mjs";

// The admin panel: what happens on the site, in numbers, and what visitors wrote. Only an account on the
// database's list of admins gets an answer; for anyone else the panel says so and shows nothing.

const periods = [7, 30, 90];
const kindIcons = { bug: Bug, idea: Lightbulb, other: ChatCircleDots };

// Numbers and dates in the language of the screen.
function useFormats() {
  const { language } = useLanguage();
  return useMemo(() => {
    const whole = new Intl.NumberFormat(language);
    const compact = new Intl.NumberFormat(language, { notation: "compact", maximumFractionDigits: 1 });
    const share = new Intl.NumberFormat(language, { style: "percent", maximumFractionDigits: 0 });
    const moved = new Intl.NumberFormat(language, { style: "percent", maximumFractionDigits: 0, signDisplay: "exceptZero" });
    const day = new Intl.DateTimeFormat(language, { day: "numeric", month: "short", timeZone: "UTC" });
    const weekday = new Intl.DateTimeFormat(language, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
    const moment = new Intl.DateTimeFormat(language, { dateStyle: "medium", timeStyle: "short" });
    let regions = null;
    try { regions = new Intl.DisplayNames([language], { type: "region" }); } catch { /* The country's letters are shown. */ }
    const date = (text) => new Date(`${text}T00:00:00Z`);
    return {
      count: (value) => whole.format(value),
      // A headline number is written in full until it would no longer fit its tile.
      headline: (value) => value < 10000 ? whole.format(value) : compact.format(value),
      share: (value) => share.format(value),
      moved: (value) => moved.format(value),
      day: (text) => day.format(date(text)),
      weekday: (text) => weekday.format(date(text)),
      moment: (time) => moment.format(time),
      country: (code) => {
        try { return regions?.of(code) ?? code; } catch { return code; }
      },
    };
  }, [language]);
}

// One headline number, and how it moved against the same number of days before.
function Tile({ label, value, before, span, note, formats }) {
  const { t } = useLanguage();
  const moved = change(value, before);
  const way = moved === null ? "none" : moved > 0 ? "up" : moved < 0 ? "down" : "same";
  const Icon = way === "up" ? TrendUp : way === "down" ? TrendDown : Minus;
  return (
    <div className="stat-tile">
      <p className="stat-label">{label}</p>
      <p className="stat-value">{formats.headline(value)}</p>
      {moved === null ? <p className="stat-delta" data-way="none">{t("admin.new")}</p>
        : <p className="stat-delta" data-way={way}>
          <b><Icon size={14} weight="bold" aria-hidden="true" />{formats.moved(moved)}</b>
          <span>{t("admin.before", { count: span })}</span>
        </p>}
      {note && <p className="stat-note">{note}</p>}
    </div>
  );
}

// Visits day by day: one line over a faint wash, read with a hairline that follows the mouse or the arrow keys.
// Every number it shows is in the table behind "Show as table" as well.
function DayChart({ days, formats }) {
  const { t } = useLanguage();
  const [at, setAt] = useState(null);
  const [asTable, setAsTable] = useState(false);
  const last = days.length - 1;
  const top = scaleTop(Math.max(0, ...days.map(({ visits }) => visits)));
  const x = (index) => last > 0 ? index / last * 100 : 50;
  const y = (value) => value / top * 100;
  const line = days.map(({ visits }, index) => `${index ? "L" : "M"}${x(index).toFixed(2)} ${(100 - y(visits)).toFixed(2)}`).join(" ");
  const shown = at ?? last;
  const rows = [["admin.visits", "visits"], ["admin.visitors", "visitors"], ["admin.started", "started"], ["admin.finished", "finished"]];

  function follow(event) {
    const box = event.currentTarget.getBoundingClientRect();
    setAt(Math.max(0, Math.min(last, Math.round((event.clientX - box.left) / box.width * last))));
  }
  function step(event) {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (event.key === "Home") setAt(0);
    else if (event.key === "End") setAt(last);
    else if (event.key === "Escape") setAt(null);
    else if (move) setAt(Math.max(0, Math.min(last, (at ?? last) + move)));
    else return;
    event.preventDefault();
  }

  return (
    <section className="admin-card admin-card--wide">
      <div className="admin-card-top">
        <h3>{t("admin.chart")}</h3>
        <button type="button" className="text-button" aria-pressed={asTable} onClick={() => setAsTable((previous) => !previous)}>
          {asTable ? <ChartLine size={17} aria-hidden="true" /> : <Table size={17} aria-hidden="true" />}
          {t(asTable ? "admin.asChart" : "admin.asTable")}
        </button>
      </div>
      {asTable ? <div className="admin-table-box" tabIndex={0}>
        <table className="admin-table">
          <thead><tr><th scope="col">{t("admin.day")}</th>{rows.map(([label]) => <th scope="col" key={label}>{t(label)}</th>)}</tr></thead>
          <tbody>{[...days].reverse().map((row) => (
            <tr key={row.day}><th scope="row">{formats.weekday(row.day)}</th>
              {rows.map(([label, field]) => <td key={label}>{formats.count(row[field])}</td>)}</tr>
          ))}</tbody>
        </table>
      </div> : <div className="day-chart">
        <div className="day-chart-scale" aria-hidden="true">
          {[0, .5, 1].map((part) => <span key={part} style={{ bottom: `${part * 100}%` }}>{formats.count(top * part)}</span>)}
        </div>
        <div className="day-chart-plot" tabIndex={0} role="group" aria-label={t("admin.chartLabel")}
          onPointerMove={follow} onPointerDown={follow} onPointerLeave={() => setAt(null)} onKeyDown={step} onBlur={() => setAt(null)}>
          {[0, .5, 1].map((part) => <i className="day-chart-rule" key={part} style={{ bottom: `${part * 100}%` }} />)}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <path className="day-chart-wash" d={`${line} L${x(last).toFixed(2)} 100 L${x(0).toFixed(2)} 100 Z`} />
            <path className="day-chart-line" d={line} vectorEffect="non-scaling-stroke" />
          </svg>
          {at !== null && <i className="day-chart-cross" style={{ left: `${x(at)}%` }} />}
          <i className="day-chart-dot" style={{ left: `${x(shown)}%`, bottom: `${y(days[shown].visits)}%` }} />
          {at !== null && <div className="day-chart-tip" role="status" data-side={x(at) > 55 ? "left" : "right"}
            style={{ left: `${x(at)}%` }}>
            <p>{formats.weekday(days[at].day)}{at === last && <small> · {t("admin.today")}</small>}</p>
            <dl>{rows.map(([label, field], index) => (
              <div key={label} data-plotted={index === 0 ? "" : undefined}><dt>{t(label)}</dt><dd>{formats.count(days[at][field])}</dd></div>
            ))}</dl>
          </div>}
        </div>
        <div className="day-chart-days" aria-hidden="true">
          <span>{formats.day(days[0].day)}</span>
          {last >= 6 && <span>{formats.day(days[Math.round(last / 2)].day)}</span>}
          <span>{formats.day(days[last].day)}</span>
        </div>
      </div>}
    </section>
  );
}

// Named rows, each with a bar and its number: the longest bar is the largest row, so rows compare at a glance,
// and the number is written out so nothing has to be read off a bar. `whole` gives each row its share as well.
function BarList({ rows, whole, formats, track = false, empty }) {
  const largest = Math.max(1, ...rows.map(({ count }) => count));
  if (!rows.some(({ count }) => count > 0)) return <p className="admin-empty">{empty}</p>;
  return (
    <ol className="bar-list" data-track={track ? "" : undefined}>
      {rows.map(({ name, label, count }) => (
        <li key={name}>
          <span className="bar-name">{label}</span>
          <span className="bar-figure"><b>{formats.count(count)}</b>{whole > 0 && <small>{formats.share(count / whole)}</small>}</span>
          {/* A row with something in it always shows a sliver; a row with nothing shows none. */}
          <span className="bar-track"><i style={{ width: count ? `max(3px, ${count / (track ? Math.max(1, whole) : largest) * 100}%)` : 0 }} /></span>
        </li>
      ))}
    </ol>
  );
}

function Card({ title, wide, children }) {
  return <section className={`admin-card${wide ? " admin-card--wide" : ""}`}><h3>{title}</h3>{children}</section>;
}

function Overview({ data, span, formats }) {
  const { t } = useLanguage();
  const { totals, before, funnel, drafts, actions } = data;
  const nothing = !totals.visits && !before.visits;
  const visits = data.languages.reduce((sum, { count }) => sum + count, 0);
  const sum = (rows) => rows.reduce((total, { count }) => total + count, 0);
  // Every game has a row, the ones nobody opened too: a game nobody picks is worth knowing about. A season's
  // game, and one that was taken out of the site, is listed when it was played. The most opened game comes first.
  const games = eventFormats.map((format) => data.games.find((row) => row.format === format)
    ?? { format, opened: 0, drafts: 0, started: 0, finished: 0 })
    .filter(({ format, opened, started }) => !(Object.hasOwn(seasonalFormats, format) || retiredFormats.includes(format)) || opened || started)
    .sort((a, b) => b.opened - a.opened || b.started - a.started);
  const written = draftSources.map((name) => ({ name, label: t(`admin.written.${name}`), count: drafts[name] }));
  return (
    <div className="admin-overview">
      {nothing && <p className="notice admin-quiet">{t("admin.empty")}</p>}
      <div className="stat-row">
        <Tile label={t("admin.visitors")} value={totals.visitors} before={before.visitors} span={span} formats={formats}
          note={t("admin.visitorsNote")} />
        <Tile label={t("admin.visits")} value={totals.visits} before={before.visits} span={span} formats={formats} />
        <Tile label={t("admin.started")} value={totals.started} before={before.started} span={span} formats={formats} />
        <Tile label={t("admin.finished")} value={totals.finished} before={before.finished} span={span} formats={formats}
          note={totals.started > 0 ? t("admin.finishedShare", { share: formats.share(Math.min(1, totals.finished / totals.started)) }) : null} />
      </div>
      <div className="admin-grid">
        <DayChart days={data.days} formats={formats} />
        <Card title={t("admin.funnel")}>
          <BarList track whole={funnel.visited} formats={formats} empty={t("admin.none")}
            rows={funnelSteps.map((step) => ({ name: step, label: t(`admin.funnel.${step}`), count: funnel[step] }))} />
        </Card>
        <Card title={t("admin.devices")}>
          <BarList whole={sum(data.devices)} formats={formats} empty={t("admin.none")}
            rows={data.devices.map(({ name, count }) => ({ name, label: t(`admin.device.${name}`), count }))} />
        </Card>
        <Card title={t("admin.games")}>
          <table className="admin-table admin-games">
            <thead><tr>
              <th scope="col">{t("admin.game")}</th><th scope="col">{t("admin.col.opened")}</th>
              <th scope="col">{t("admin.col.started")}</th><th scope="col">{t("admin.col.finished")}</th>
            </tr></thead>
            <tbody>{games.map((row) => (
              <tr key={row.format}>
                <th scope="row"><GameArt format={row.format} size={17} /><span>{t(`format.${row.format}.name`)}</span></th>
                <td data-label={t("admin.col.opened")}>{formats.count(row.opened)}</td>
                <td data-label={t("admin.col.started")}>{formats.count(row.started)}</td>
                <td data-label={t("admin.col.finished")}>{formats.count(row.finished)}</td>
              </tr>
            ))}</tbody>
          </table>
        </Card>
        <Card title={t("admin.sources")}>
          <BarList whole={sum(data.sources)} formats={formats} empty={t("admin.none")}
            rows={data.sources.map(({ name, count }) => ({ name: name || "direct", label: name || t("admin.direct"), count }))} />
        </Card>
        <Card title={t("admin.languages")}>
          <BarList whole={visits} formats={formats} empty={t("admin.none")}
            rows={data.languages.map(({ name, count }) => ({ name, label: languages.find(({ code }) => code === name)?.name ?? name, count }))} />
        </Card>
        <Card title={t("admin.countries")}>
          <BarList whole={sum(data.countries)} formats={formats} empty={t("admin.none")}
            rows={data.countries.map(({ name, count }) => ({ name, label: formats.country(name), count }))} />
        </Card>
        <Card title={t("admin.written")}>
          <BarList formats={formats} rows={written} empty={t("admin.none")} />
          {data.refusals.length > 0 && <ul className="admin-notes">
            {data.refusals.map(({ name, count }) => (
              <li key={name}><b>{formats.count(count)} ×</b> {t.has(name) ? t(name) : name}</li>
            ))}
          </ul>}
        </Card>
        <Card title={t("admin.actions")}>
          <dl className="admin-facts">
            {actionNames.map((name) => (
              <div key={name}><dt>{t(`admin.action.${name}`)}</dt><dd>{formats.count(actions[name])}</dd></div>
            ))}
          </dl>
        </Card>
        <Card title={t("admin.errors")} wide>
          {data.errors.length ? <ul className="admin-errors">
            {data.errors.map(({ message, count, last }) => (
              <li key={message}>
                <WarningCircle size={18} aria-hidden="true" />
                <code>{message}</code>
                <span>{formats.count(count)} ×{last ? ` · ${formats.moment(last)}` : ""}</span>
              </li>
            ))}
          </ul> : <p className="admin-empty">{t("admin.noErrors")}</p>}
        </Card>
      </div>
      <p className="field-note admin-privacy">{t("admin.privacy")}</p>
    </div>
  );
}

// One message from a visitor: what it is, what they wrote, how to answer, and where it was sent from.
function Message({ entry, formats, onMark, onDelete }) {
  const { t } = useLanguage();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(null);
  const Icon = kindIcons[entry.kind];
  const from = [
    entry.format ? t(`format.${entry.format}.name`) : entry.page === "home" ? t("admin.place.home") : null,
    entry.language && languages.find(({ code }) => code === entry.language)?.name,
    entry.browser, entry.screen, entry.installed && t("admin.place.installed"), entry.build,
  ].filter(Boolean).join(" · ");

  async function run(action) {
    setBusy(true);
    setProblem(null);
    try {
      await action();
    } catch (issue) {
      setProblem(accountProblem(issue));
      setBusy(false);
    }
  }

  return (
    <li className="feedback-item" data-kind={entry.kind} data-done={entry.done ? "" : undefined}>
      <p className="feedback-item-top">
        <span className="feedback-kind"><Icon size={15} weight="bold" aria-hidden="true" />{t(`feedback.kind.${entry.kind}`)}</span>
        {entry.sent && <time dateTime={new Date(entry.sent).toISOString()}>{formats.moment(entry.sent)}</time>}
      </p>
      {/* A message is most likely written in the language the site was in, so its long words break as that language's. */}
      <p className="feedback-message" lang={entry.language ?? undefined}>{entry.message}</p>
      {entry.errors.length > 0 && <ul className="feedback-errors" aria-label={t("admin.feedback.errors")}>
        {entry.errors.map((message, index) => <li key={index}><code>{message}</code></li>)}
      </ul>}
      {from && <p className="feedback-from">{from}</p>}
      {!asking ? <div className="feedback-item-actions">
        {validEmail(entry.contact) ? <a className="button card-cta" href={`mailto:${entry.contact}`}>
          <EnvelopeSimple size={17} aria-hidden="true" /><span>{entry.contact}</span></a>
          : <span className="feedback-contact">{entry.contact || t("admin.feedback.noContact")}</span>}
        <button type="button" className="text-button" disabled={busy} onClick={() => void run(async () => {
          await onMark(entry, !entry.done);
          setBusy(false);
        })}>
          {entry.done ? <ArrowCounterClockwise size={17} aria-hidden="true" /> : <Check size={17} weight="bold" aria-hidden="true" />}
          {t(entry.done ? "admin.feedback.reopen" : "admin.feedback.markDone")}
        </button>
        <button type="button" className="icon-button" disabled={busy} aria-label={t("admin.feedback.delete")}
          onClick={() => setAsking(true)}><Trash size={19} aria-hidden="true" /></button>
      </div> : <div className="saved-game-confirm" role="group" aria-label={t("admin.feedback.delete")}>
        <p>{t("admin.feedback.deleteQuestion")}</p>
        <div className="action-row">
          <button type="button" className="button button-danger" autoFocus disabled={busy} onClick={() => void run(() => onDelete(entry))}>
            {t("admin.feedback.delete")}</button>
          <button type="button" className="text-button" disabled={busy} onClick={() => setAsking(false)}>{t("account.keep")}</button>
        </div>
      </div>}
      {problem && <p role="alert" className="error">{t(problem)}</p>}
    </li>
  );
}

function Inbox({ messages, formats, onReload, onMark, onDelete }) {
  const { t } = useLanguage();
  const [show, setShow] = useState("open");
  if (messages.state === "failed") {
    return <p role="alert" className="error">{t(messages.problem)}{" "}
      <button type="button" className="text-button" onClick={onReload}>{t("account.retry")}</button></p>;
  }
  if (!messages.list) {
    return <p className="loading-state" role="status"><CircleNotch size={22} className="loading-icon" aria-hidden="true" />
      <span>{t("admin.feedback.loading")}</span></p>;
  }
  const open = messages.list.filter(({ done }) => !done);
  const done = messages.list.filter((entry) => entry.done);
  const list = show === "open" ? open : done;
  return (
    <div className="admin-inbox">
      <Segmented label={t("admin.feedback.filter")} value={show} onChange={setShow} options={[
        { value: "open", label: `${t("admin.feedback.open")} · ${formats.count(open.length)}` },
        { value: "done", label: `${t("admin.feedback.done")} · ${formats.count(done.length)}` },
      ]} />
      {list.length ? <ul className="feedback-list">
        {list.map((entry) => <Message key={entry.id} entry={entry} formats={formats} onMark={onMark} onDelete={onDelete} />)}
      </ul> : <p className="saved-empty"><Tray size={22} aria-hidden="true" /><span>{t(`admin.feedback.empty.${show}`)}</span></p>}
    </div>
  );
}

// `notice` names a text to show once at the top: that an invite link has just made this account an admin.
export default function AdminPanel({ open, onClose, notice }) {
  const { t } = useLanguage();
  const { user } = useAccount();
  const formats = useFormats();
  const dialog = useRef(null);
  const heading = useId();
  const [tab, setTab] = useState("overview");
  const [days, setDays] = useState(30);
  // The numbers: "loading", "ready", "denied" for an account that is no admin, or "failed". While a new period
  // is fetched the numbers on screen stay, so the panel never jumps.
  const [numbers, setNumbers] = useState({ state: "loading", data: null, span: 30 });
  const [messages, setMessages] = useState({ state: "loading", list: null });
  const [asked, setAsked] = useState(0);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      element.showModal();
      // The panel is read first: the focus is on its name, not on the button that closes it.
      element.querySelector("h2")?.focus();
    }
    if (!open && element.open) element.close();
  }, [open]);

  // Signing out closes the panel: there is nobody to show it to.
  useEffect(() => { if (open && !user) onClose(); }, [open, user]);

  useEffect(() => {
    if (!open || !user) return undefined;
    let ended = false;
    setNumbers((previous) => ({ ...previous, state: previous.data ? "refreshing" : "loading" }));
    let zone = "UTC";
    try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || zone; } catch { /* Days are then counted in UTC. */ }
    siteOverview(days, zone).then((value) => {
      if (ended) return;
      const data = overviewOf(value);
      if (!data?.days.length) return void setNumbers({ state: "failed", data: null, span: days, problem: "account.error.generic" });
      // The host's own clicks are not what the numbers are for: this device stops being counted.
      leaveUncounted();
      setNumbers({ state: "ready", data, span: days });
    }, (issue) => {
      if (ended) return;
      const denied = issue?.code === "42501" || /not_admin/.test(issue?.message ?? "");
      setNumbers({ state: denied ? "denied" : "failed", data: null, span: days, problem: accountProblem(issue) });
    });
    return () => { ended = true; };
  }, [open, user?.id, days, asked]);

  useEffect(() => {
    if (!open || !user) return undefined;
    let ended = false;
    listFeedback().then((rows) => {
      if (!ended) setMessages({ state: "ready", list: rows.map(feedbackEntry).filter(Boolean) });
    }, (issue) => {
      if (!ended) setMessages({ state: "failed", list: null, problem: accountProblem(issue) });
    });
    return () => { ended = true; };
  }, [open, user?.id, asked]);

  const patch = (id, update) => setMessages((previous) => previous.list
    ? { ...previous, list: previous.list.flatMap((entry) => entry.id === id ? update(entry) : [entry]) } : previous);
  async function mark(entry, done) {
    await markFeedback(entry.id, done);
    patch(entry.id, (previous) => [{ ...previous, done }]);
  }
  async function remove(entry) {
    await removeFeedback(entry.id);
    patch(entry.id, () => []);
  }

  const waiting = messages.list?.filter(({ done }) => !done).length ?? 0;
  const denied = numbers.state === "denied";

  return (
    <dialog ref={dialog} className="account-dialog admin-dialog" aria-labelledby={heading} onClose={onClose}
      data-plain={denied ? "" : undefined}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      {open && <div className="account-sheet admin-sheet">
        <div className="account-top admin-top">
          <h2 id={heading} tabIndex={-1}>{t("admin.title")}</h2>
          <button type="button" className="icon-button" aria-label={t("account.close")} onClick={onClose}>
            <X size={20} weight="bold" aria-hidden="true" />
          </button>
        </div>
        {notice && !denied && <p className="notice" role="status">{t(notice)}</p>}
        {denied ? <p className="error" role="alert">{t("admin.denied")}</p> : <>
          <div className="admin-bar">
            <Segmented label={t("admin.tabs")} value={tab} onChange={setTab} options={[
              { value: "overview", label: t("admin.tab.overview") },
              { value: "feedback", label: waiting ? <>{t("admin.tab.feedback")}<span className="admin-badge">{formats.count(waiting)}</span></>
                : t("admin.tab.feedback") },
            ]} />
            {tab === "overview" && <Segmented label={t("admin.period")} value={days} onChange={setDays}
              options={periods.map((value) => ({ value, label: t("admin.days", { count: value }) }))} />}
          </div>
          {tab === "overview" ? numbers.data ? <div className="admin-body" data-refreshing={numbers.state === "refreshing" ? "" : undefined}>
            <Overview data={numbers.data} span={numbers.span} formats={formats} />
          </div> : numbers.state === "failed" ? <p role="alert" className="error">{t("admin.failed")}{" "}
            <button type="button" className="text-button" onClick={() => setAsked((count) => count + 1)}>{t("account.retry")}</button></p>
            : <p className="loading-state" role="status"><CircleNotch size={22} className="loading-icon" aria-hidden="true" />
              <span>{t("admin.loading")}</span></p>
            : <Inbox messages={messages} formats={formats} onMark={mark} onDelete={remove}
              onReload={() => setAsked((count) => count + 1)} />}
        </>}
      </div>}
    </dialog>
  );
}
