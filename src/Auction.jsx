import { useEffect, useId, useRef, useState } from "react";
import {
  ArrowCounterClockwise, ArrowDown, ArrowLineUp, ArrowUp, Backspace, ChatCircleText, Check, Diamond, GameController, Gavel, Ghost,
  Lightning, Package, Pepper, Sparkle, Star, Sword, Target, Trophy,
} from "@phosphor-icons/react";
import { BackButton, Stepper } from "./Controls.jsx";
import { DrinkLevel, DrinkLevelMenu, DrinkLine } from "./DrinkLevel.jsx";
import { Celebration, RoundProgress } from "./GameFeedback.jsx";
import { useLanguage } from "./Language.jsx";
import { PartyRoster } from "./PartyGame.jsx";
import { PlayerPicker } from "./PlayerPicker.jsx";
import { withName } from "./TruthDare.jsx";
import { SoundToggle, useShuffleSounds } from "./TurnShuffle.jsx";
import { lotIcon } from "./AuctionArt.jsx";
import {
  auctionFormat, auctionRounds, auctionSoundFor, auctionState, auctionSummary, auctionTwists, bidUnit, boldKind, canUndo, catalogue,
  defaultKinds, formatNumber, formatPrice, lotDrinks, lotKinds, lotResult, lotTwist, maxAuctionPlayers, padDigits, padZeros,
  playableTwists, pressKey, readBid, readLots, seatOf, spellNumber,
} from "./auction.mjs";
import { createAuctionSounds } from "./auction-sounds.mjs";
import { gameLanguage, listed } from "./i18n/languages.mjs";
import { motionOff } from "./motion.mjs";
import { drinkLevel, readRoster, sips } from "./party.mjs";

const kindIcons = { treasure: Diamond, fame: Star, odd: Ghost, pop: GameController, line: Pepper, own: Package };
const twistIcons = { double: Sparkle, under: ArrowLineUp, war: Sword };
const haptics = { bid: 8, pass: 6, hammer: [30, 60, 90], spot: [30, 60, 90, 60, 30], next: 8, end: [20, 60, 20, 60, 60] };
// A tap that lands this soon after the screen changed under it is the second half of a double tap.
const settleTime = 400;

// Where an element lies on the page once it has settled, not where its arriving animation has it for the moment.
function pageTop(element) {
  let top = 0;
  for (let node = element; node; node = node.offsetParent) top += node.offsetTop;
  return top;
}

export function AuctionSetup({
  draft, roster, onRosterChange, playerCount, onPlayerCountChange, drinks, onDrinksChange, onUpdate, onStart, onBack, restart,
}) {
  const { t, content } = useLanguage();
  // A sale nobody set up is the plain game: the usual collections and no lots with a catch.
  const { rounds = auctionRounds.start, kinds = defaultKinds, specials = [], ownText = "" } = draft ?? {};
  // A card game may have counted more friends than the saleroom seats; without names it starts from at most twelve.
  const read = readRoster(roster, Math.min(playerCount, maxAuctionPlayers), (number) => t("roster.player", { number }));
  const tooMany = !read.error && read.names.length > maxAuctionPlayers;
  const own = readLots(ownText);
  // What there is to sell: the host's own lots and ours from the kinds left in. A sale is never longer than that.
  const available = own.lots.length + catalogue(content.auction, kinds).length;
  const lots = Math.min(rounds, available);
  // Between two friends the two closest bids are simply both bids, so a bidding war is not offered.
  const offered = playableTwists(read.names.length);
  const error = read.error ? t(`roster.error.${read.error}`) : tooMany ? t("auction.many") : !available ? t("auction.empty") : "";
  const ownHelp = useId();
  const update = (patch) => onUpdate((previous) => ({ ...previous, ...patch }));
  const toggle = (list, all, entry) => all.filter((other) => other === entry ? !list.includes(entry) : list.includes(other));
  // A dry night has no lots with a catch (`lotTwist`): a tester ticked two and waited for them through six lots.
  const dry = drinks === "dry";

  return (
    <div className="standard-page setup-page auction-setup" data-party={auctionFormat}>
      <h1 tabIndex={-1} data-page-heading>{t("format.auction.name")}</h1>
      <p className="intro">{t("auction.intro")}</p>
      <div className="setup-grid">
        <form className="panel" aria-label={t("auction.setup")} onSubmit={(event) => {
          event.preventDefault();
          if (!error) onStart(read.names, { rounds: lots, kinds, specials, ownLots: own.lots });
        }}>
          <div className="section-top"><h2>{t("common.whoIsPlaying")}</h2></div>
          <PartyRoster value={roster} onChange={onRosterChange} error={read.error} />
          {!roster.trim() && <PlayerPicker value={Math.min(playerCount, maxAuctionPlayers)} max={maxAuctionPlayers}
            onChange={onPlayerCountChange} />}
          <Stepper label={t("auction.rounds")} value={Math.max(auctionRounds.min, lots)} min={auctionRounds.min}
            max={Math.max(auctionRounds.min, Math.min(auctionRounds.max, available))} onChange={(value) => update({ rounds: value })} />
          {available > 0 && available < rounds && <p className="field-note" role="status">{t("auction.rounds.short", { count: available })}</p>}
          <DrinkLevel value={drinks} onChange={onDrinksChange} game="auction" />
          <fieldset className="dragon-tricks auction-kinds">
            <legend className="field-label">{t("auction.kinds")}</legend>
            <div className="dragon-trick-grid">
              {lotKinds.map((kind) => {
                const on = kinds.includes(kind);
                const Icon = kindIcons[kind];
                return <button type="button" key={kind} data-kind={kind} aria-pressed={on}
                  onClick={() => update({ kinds: toggle(kinds, lotKinds, kind) })}>
                  <Icon size={24} weight={on ? "fill" : "regular"} aria-hidden="true" />
                  <span><strong>{t(`auction.kind.${kind}`)}</strong><small>{t(`auction.kind.${kind}.short`)}</small></span>
                  {on && <Check size={16} weight="bold" className="topic-check" aria-hidden="true" />}
                </button>;
              })}
            </div>
            {/* The collection that goes over the line is only in when the host asks, and says so when it is. */}
            <p className="field-note" data-bold={kinds.includes(boldKind) ? "" : undefined}>
              {t(kinds.includes(boldKind) ? "auction.kinds.bold" : lotKinds.some((kind) => kinds.includes(kind)) ? "auction.kinds.hint" : "auction.kinds.none")}
            </p>
          </fieldset>
          <fieldset className="dragon-tricks auction-specials">
            <legend className="field-label">{t("auction.twists")}</legend>
            <div className="dragon-trick-grid">
              {offered.map((twist) => {
                const on = specials.includes(twist);
                const Icon = twistIcons[twist];
                return <button type="button" key={twist} aria-pressed={on && !dry} disabled={dry}
                  onClick={() => update({ specials: toggle(specials, auctionTwists, twist) })}>
                  <Icon size={24} weight={on && !dry ? "fill" : "regular"} aria-hidden="true" />
                  <span><strong>{t(`auction.twist.${twist}`)}</strong><small>{t(`auction.twist.${twist}.short`)}</small></span>
                  {on && !dry && <Check size={16} weight="bold" className="topic-check" aria-hidden="true" />}
                </button>;
              })}
            </div>
            <p className="field-note">{t(dry ? "auction.twists.dry" : offered.some((twist) => specials.includes(twist)) ? "auction.twists.hint" : "auction.twists.none")}</p>
          </fieldset>
          <label className="dragon-forfeits auction-own">
            <span>{t("auction.own")} <small>{t("common.optional")}</small></span>
            <textarea rows={3} maxLength={4000} value={ownText} placeholder={t("auction.own.placeholder")}
              aria-describedby={ownHelp} onChange={(event) => update({ ownText: event.target.value })} />
            {/* What the game made of the lines, so nobody finds out at the table that a lot had no price. */}
            <small id={ownHelp} aria-live="polite">
              {own.lots.length || own.skipped ? <>
                {own.lots.length > 0 && <span>{t("auction.own.read", { count: own.lots.length })} </span>}
                {own.skipped > 0 && <span className="roster-error">{t("auction.own.skipped", { count: own.skipped })}</span>}
              </> : t("auction.own.hint")}
            </small>
          </label>
          <div className="go-dock">
            {error && <p className="dock-note" role="status">{error}</p>}
            <BackButton label={t("common.allGames")} onClick={onBack} />
            <button type="submit" className={restart ? "button button-outline" : "button"} disabled={Boolean(error)}>{t(restart ? "table.startNew" : "auction.start")}</button>
          </div>
        </form>
        <aside className="panel setup-game auction-preview" aria-label={t("common.rules")}>
          <SalePreview label={t("auction.preview")} />
          <div className="setup-game-copy">
            <h2>{t("auction.rulesHeading")}</h2>
            <p>{t("auction.rules")}</p>
            <p>{t("auction.rulesNote")}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}

// The saleroom on the setup page: the gavel over its block, and three paddles in the air.
function SalePreview({ label }) {
  return (
    <div className="sale-room" role="img" aria-label={label}>
      <span className="sale-light" aria-hidden="true" />
      <span className="sale-gavel" aria-hidden="true"><Gavel size={92} weight="duotone" /></span>
      <span className="sale-block" aria-hidden="true" />
      <div className="sale-paddles" aria-hidden="true">
        {[12, 7, 31].map((number, index) => <span className="sale-paddle" key={number} style={{ "--order": index }}>{number}</span>)}
      </div>
    </div>
  );
}

// The change that has just happened, so it can be heard, felt and played out. A reload or an undo is quiet.
function useFresh(session) {
  const [seen, setSeen] = useState(session);
  const [fresh, setFresh] = useState(null);
  if (seen !== session) {
    setSeen(session);
    const cue = auctionSoundFor(seen, session);
    setFresh(cue ? { cue, key: `${session.log.length}-${session.bids.length}-${Boolean(session.sold)}` } : null);
  }
  return fresh;
}

// The price running up to what the lot went for, when the hammer has just fallen.
function useRunUp(value, run) {
  const [shown, setShown] = useState(run && !motionOff() ? 0 : value);
  useEffect(() => {
    if (!run || motionOff()) {
      setShown(value);
      return undefined;
    }
    const began = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const part = Math.min(1, Math.max(0, (now - began) / 900));
      const eased = 1 - (1 - part) ** 4;
      setShown(part < 1 ? Math.round(value * eased) : value);
      if (part < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [value, run]);
  return shown;
}

export function AuctionGame({ session, onAction, onDrinksChange, onReplay, onBack, onExit }) {
  const { t } = useLanguage();
  const { sounds, muted, toggle } = useShuffleSounds(createAuctionSounds);
  const fresh = useFresh(session);
  const state = auctionState(session);
  const level = drinkLevel(session);
  const heading = useRef(null);
  // When the screen last changed under the finger, so the second tap of a double tap does nothing.
  const view = state ? `${session.log.length}-${state.phase}-${session.bids.length}` : "none";
  const changed = useRef({ view, at: 0 });
  if (changed.current.view !== view) changed.current = { view, at: Date.now() };
  const act = (action) => {
    if (Date.now() - changed.current.at < settleTime) return false;
    onAction(action);
    return true;
  };
  const feel = (cue) => {
    if (muted || !haptics[cue]) return;
    try { navigator.vibrate?.(haptics[cue]); } catch { /* Not every device can buzz. */ }
  };

  useEffect(() => {
    if (!fresh) return;
    sounds.play(fresh.cue);
    feel(fresh.cue);
  }, [fresh, sounds]);

  // A new lot or a fallen hammer changes the whole card: the keyboard's place goes to its heading. A new lot
  // takes a phone that had scrolled down to the bids back up; a fallen hammer brings the price on screen, above
  // the docked button, where a long lot had pushed it below the screen's edge.
  const place = state ? `${session.log.length}-${state.phase === "sold"}` : "";
  const placed = useRef(place);
  useEffect(() => {
    if (placed.current === place) return;
    placed.current = place;
    heading.current?.focus({ preventScroll: true });
    const price = place.endsWith("true") && document.querySelector(".auction-sold");
    if (price) price.scrollIntoView({ block: "nearest", behavior: "instant" });
    else if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: "instant" });
  }, [place]);

  // On a laptop the last bid leaves the keyboard on the hammer: the field it was typed in has gone.
  const ready = state?.phase === "ready";
  const wasReady = useRef(ready);
  useEffect(() => {
    if (ready && !wasReady.current && matchMedia("(hover: hover) and (pointer: fine)").matches) {
      document.querySelector(".auction-hammer")?.focus({ preventScroll: true });
    }
    wasReady.current = ready;
  }, [ready]);

  // On a phone the bid and its keys are docked at the foot of the screen, or stand beside the lot when it lies
  // sideways. Where that leaves the lot's text or the "Bid" key out of sight, as on the smallest phones, the
  // card moves up to the top of the screen, so the lot is read and bid on without scrolling.
  const lotNumber = state?.phase === "bids" ? state.lot : -1;
  useEffect(() => {
    const form = lotNumber >= 0 ? document.querySelector(".bid-form[data-pad]") : null;
    const card = form?.closest(".auction-card");
    const text = card?.querySelector("h1");
    if (!text) return;
    const docked = getComputedStyle(form).position === "sticky" && matchMedia("(orientation: portrait)").matches;
    const hidden = docked
      ? pageTop(text) + text.offsetHeight - window.scrollY > window.innerHeight - form.offsetHeight - 6
      : pageTop(form) + form.offsetHeight - window.scrollY > window.innerHeight;
    if (hidden) window.scrollTo({ top: Math.max(0, pageTop(card) - 6), behavior: "instant" });
  }, [lotNumber]);

  if (!state) return null;
  if (state.finished) return <AuctionResults session={session} state={state} onReplay={onReplay} onBack={onBack} onExit={onExit} />;

  return (
    <div className="standard-page party-play party-surface auction-play" data-party={auctionFormat}>
      <div className="play-toolbar">
        <button className="text-button back-link" onClick={onBack}>{t("common.back")}</button>
        <div>
          {/* On a phone Undo is a round button, so its coming with the first bid never moves the lot. */}
          {canUndo(session, state) && <button className="text-button toolbar-tool" title={t("auction.undo")}
            onClick={() => act({ type: "undo" })}>
            <ArrowCounterClockwise size={20} aria-hidden="true" /><span>{t("auction.undo")}</span>
          </button>}
          <SoundToggle muted={muted} onToggle={toggle} />
          <DrinkLevelMenu value={level} onChange={onDrinksChange} game="auction" />
        </div>
      </div>
      <LotCard session={session} state={state} level={level} heading={heading} hammered={fresh?.cue === "hammer" || fresh?.cue === "spot"}
        onAct={act} />
    </div>
  );
}

// Everyone's place in a lot's bidding: the bids that are in, whose bid it waits for, and who is still to come.
function Bids({ session, state, lot, index }) {
  const { t, language } = useLanguage();
  return (
    <ol className="auction-bids" aria-label={t("auction.bids")}>
      {session.players.map((_, place) => {
        const seat = seatOf(session, index, place);
        const bid = session.bids[place];
        const status = place < session.bids.length ? (bid === null ? "none" : "in") : place === session.bids.length ? "now" : "waiting";
        return (
          <li key={seat} data-state={status}>
            <span className="bid-name">
              {session.players[seat]}
              {state.won[seat] > 0 && <span className="bid-won" aria-hidden="true"><Gavel size={12} weight="fill" />{state.won[seat]}</span>}
            </span>
            <strong>{status === "in" ? formatPrice(lot, language, bid) : status === "none" ? t("auction.pass") : "…"}</strong>
          </li>
        );
      })}
    </ol>
  );
}

// Where a friend's bid is made. Who bids stands at the top of the card, so this is only the amount. A phone has
// the game's own number pad in place of its keyboard: the field, the keys and "Bid" are one block that stays at
// the foot of the screen, so nothing ever covers the button that makes the bid. A laptop types into the field.
// The digits are set apart as they come, a large number is said in words, and one key adds three zeros.
function BidForm({ session, state, lot, index, asked, onAct }) {
  const { t, language } = useLanguage();
  const [text, setText] = useState("");
  const [taken, setTaken] = useState(null);
  const input = useRef(null);
  const said = useId();
  // Whether the device is worked by a finger: it then has the pad, and its own keyboard stays down.
  const [touch] = useState(() => matchMedia("(pointer: coarse)").matches);
  const amount = readBid(text);
  const unit = bidUnit(lot, language);
  // Until a number is in, the line under the field says what money the bids are in.
  const money = lot.own ? (lot.unit ? t("auction.in.unit", { unit: lot.unit }) : "") : t(`auction.in.${lot.currency}`);

  // On a laptop the field is ready to type in as the lot comes up.
  useEffect(() => {
    if (!touch) input.current?.focus({ preventScroll: true });
  }, [touch]);

  function change(value) {
    setTaken(null);
    setText(value);
  }
  const press = (key) => change(String(pressKey(amount, key) ?? ""));

  function submit(event) {
    event.preventDefault();
    if (amount === null) return;
    const place = session.bids.indexOf(amount);
    if (place >= 0) {
      setTaken(session.players[seatOf(session, index, place)]);
      return;
    }
    if (onAct({ type: "bid", amount })) setText("");
    if (!touch) input.current?.focus({ preventScroll: true });
  }

  const zeros = (
    <button type="button" className={touch ? "pad-key pad-zeros" : "button button-outline bid-zeros"} disabled={amount === null}
      aria-label={t("auction.addZeros")} onClick={() => {
        press(padZeros);
        if (!touch) input.current?.focus({ preventScroll: true });
      }}>{padZeros}</button>
  );

  return (
    <form className="bid-form" data-pad={touch ? "" : undefined} onSubmit={submit}>
      <div className="bid-row">
        <div className="bid-field" data-lead={unit.lead ? "" : undefined}>
          {unit.text && <span className="bid-unit" aria-hidden="true">{unit.text}</span>}
          <input ref={input} type="text" inputMode={touch ? "none" : "numeric"} autoComplete="off" enterKeyHint="done" maxLength={24}
            placeholder="0" value={amount === null ? "" : formatNumber(amount, language)} aria-invalid={Boolean(taken)}
            aria-labelledby={asked} aria-describedby={said} onChange={(event) => change(event.target.value)} />
        </div>
        {!touch && <>
          {zeros}
          <button type="submit" className="button" disabled={amount === null}>{t("auction.bid")}</button>
        </>}
      </div>
      <div className="bid-under">
        <p className="bid-read" id={said} role="status" data-taken={taken ? "" : undefined}>
          {taken ? t("auction.taken", { name: taken }) : amount !== null ? spellNumber(amount, language) || money : money}
        </p>
        <button type="button" className="text-button bid-pass" onClick={() => {
          if (onAct({ type: "pass" })) change("");
        }}>{t("auction.pass")}</button>
      </div>
      {touch && <div className="bid-pad" role="group" aria-label={t("auction.pad")}>
        {padDigits.map((digit) => <button type="button" key={digit} className="pad-key" onClick={() => press(digit)}>{digit}</button>)}
        <button type="button" className="pad-key pad-back" disabled={amount === null} aria-label={t("auction.pad.back")}
          onClick={() => press("back")}><Backspace size={24} aria-hidden="true" /></button>
        {zeros}
        <button type="submit" className="button pad-bid" disabled={amount === null}>{t("auction.bid")}</button>
      </div>}
    </form>
  );
}

// How near a bid came, as a share of a bar: right on the price fills it, ten times off is half, a hundred
// times off or more is nothing.
function closeness(bid, price) {
  return Math.max(0, 1 - Math.abs(Math.log10(bid / price)) / 2);
}

// The lot as it was sold: the price, every bid from the closest to the furthest off, and who drinks.
function Sold({ session, lot, index, level, hammered }) {
  const { t, language } = useLanguage();
  const result = lotResult(session, index, session.bids, session.sold.twist);
  const drinks = lotDrinks(session, result, level);
  const shown = useRunUp(lot.price, hammered);
  const names = (seats) => listed(seats.map((seat) => session.players[seat]), language);
  const silent = session.players.map((_, seat) => seat).filter((seat) => !result.entries.some((entry) => entry.seat === seat));
  const tagOf = (seat) => result.spot.includes(seat) ? "spot" : result.winners.includes(seat) ? "closest"
    : result.out.includes(seat) ? "out" : result.furthest.includes(seat) ? "furthest" : null;
  const tagIcons = { spot: Target, closest: Gavel };

  return <>
    <div className="auction-sold" data-fresh={hammered ? "" : undefined}>
      <span className="sold-stamp"><Gavel size={22} weight="fill" aria-hidden="true" />{t("auction.sold")}</span>
      <p className="sold-price">
        <span>{t("auction.soldFor")}</span>
        <strong>{formatPrice(lot, language, shown)}</strong>
      </p>
      {/* Something to read out with the price: what became of the lot, or how it came to be sold. */}
      {lot.story && <p className="sold-story" lang={gameLanguage(session)}>
        <ChatCircleText size={20} weight="fill" role="img" aria-label={t("auction.story")} />{lot.story}
      </p>}
    </div>
    <ol className="auction-ranking" data-fresh={hammered ? "" : undefined} aria-label={t("auction.bids")}>
      {result.entries.map(({ seat, bid, gap }, rank) => {
        const tag = tagOf(seat);
        const TagIcon = tagIcons[tag];
        const Arrow = gap > 0 ? ArrowUp : ArrowDown;
        return (
          <li key={seat} data-tag={tag ?? undefined} style={{ "--order": rank, "--share": closeness(bid, lot.price) }}>
            {/* Two rows that each wrap, so a long name, its tag and a bid of thirteen digits never lie over each other. */}
            <span className="rank-top">
              <span className="rank-name">{session.players[seat]}</span>
              {tag && <span className="rank-tag">{TagIcon && <TagIcon size={14} weight="fill" aria-hidden="true" />}{t(`auction.tag.${tag}`)}</span>}
              <strong className="rank-bid">{formatPrice(lot, language, bid)}</strong>
            </span>
            <span className="rank-foot">
              <span className="rank-bar" aria-hidden="true"><i /></span>
              <span className="rank-gap">
                {gap === 0 ? t("auction.gap.exact") : <>
                  <Arrow size={13} weight="bold" aria-hidden="true" />
                  {t(gap > 0 ? "auction.gap.over" : "auction.gap.under", { amount: formatPrice(lot, language, Math.abs(gap), true) })}
                </>}
              </span>
            </span>
          </li>
        );
      })}
      {silent.map((seat) => (
        <li key={seat} data-tag="none" style={{ "--order": result.entries.length, "--share": 0 }}>
          <span className="rank-top">
            <span className="rank-name">{session.players[seat]}</span>
            <span className="rank-gap">{t("auction.pass")}</span>
          </span>
        </li>
      ))}
    </ol>
    <div className="party-instruction auction-drinks" role="status">
      {!result.entries.length && <DrinkLine sips={0}>{t("auction.unsold")}</DrinkLine>}
      {result.entries.length > 0 && !result.winners.length && <DrinkLine sips={0}>{t("auction.nobody")}</DrinkLine>}
      {result.spot.length > 0 && <DrinkLine sips={drinks.amount ? 1 : 0}>
        {t(drinks.amount ? "auction.spot" : "auction.spot.dry", { names: names(result.spot) })}
      </DrinkLine>}
      {result.winners.length > 0 && (drinks.give.length
        ? <DrinkLine sips={drinks.amount}>{t("auction.give", { names: names(drinks.give), count: drinks.amount })}</DrinkLine>
        : <DrinkLine sips={0}>{t("auction.won", { names: names(result.winners) })}</DrinkLine>)}
      {drinks.out.length > 0 && <DrinkLine sips={drinks.amount}>{t("auction.out", { names: names(drinks.out), count: drinks.amount })}</DrinkLine>}
      {drinks.drink.length > 0 && <DrinkLine sips={drinks.amount}>{t("auction.drink", { names: names(drinks.drink), count: drinks.amount })}</DrinkLine>}
      {drinks.war && <DrinkLine sips={1}>{t("auction.war", { names: names(drinks.war) })}</DrinkLine>}
    </div>
  </>;
}

function LotCard({ session, state, level, heading, hammered, onAct }) {
  const { t } = useLanguage();
  const asked = useId();
  const index = state.lot;
  const number = index + 1;
  const total = session.lots.length;
  const lot = session.lots[index];
  const sold = state.phase === "sold";
  const count = sips(level);
  const twist = sold ? session.sold.twist : lotTwist(session, index, !count);
  const kind = lot.own ? "own" : lot.kind;
  const KindIcon = kindIcons[kind];
  // Every lot of ours has a small picture of its own; a lot of the host's has the parcel it came in.
  const LotIcon = lotIcon(lot) ?? KindIcon;
  const TwistIcon = twist && twistIcons[twist];
  const amount = count * (twist === "double" ? 2 : 1);
  const stake = !count ? t("auction.stake.dry")
    : twist === "under" ? t(session.players.length > 2 ? "auction.stake.under" : "auction.stake.under.two", { count: amount })
    : t(session.players.length > 2 ? "auction.stake" : "auction.stake.two", { count: amount });
  // The first thing on the card is whose guess it is, as a game of turns should say; once every bid is in it
  // says so, and with the price out it is the plain question again.
  const turn = state.phase === "bids"
    ? withName(t("auction.yourBid"), session.players[state.bidder], (who) => <strong>{who}</strong>)
    : state.phase === "ready" ? t("auction.allIn") : t("auction.question");

  return (
    <div className="card-deck auction-deck" data-left={Math.min(2, total - number)}>
      <section key={index} className="panel question-panel party-card turn-enter auction-card" data-phase={state.phase}>
        <div className="party-card-meta">
          <RoundProgress value={number} total={total} label={t("auction.progress", { number, total })} />
          <span className="auction-kind" data-kind={kind}><KindIcon size={18} weight="bold" aria-hidden="true" />{t(`auction.kind.${kind}`)}</span>
        </div>
        {twist && <aside className="twist auction-twist" data-twist={twist} aria-label={t("auction.catch")}>
          <span className="twist-icon"><TwistIcon size={26} weight="light" aria-hidden="true" /></span>
          <div>
            <p className="twist-name"><small>{t("auction.catch")}</small>{t(`auction.twist.${twist}`)}</p>
            <p className="twist-text">{t(`auction.twist.${twist}.text`)}</p>
          </div>
        </aside>}
        <LotIcon className="card-watermark" weight="thin" aria-hidden="true" />
        <p className="auction-turn" id={asked} role="status" data-phase={state.phase}>
          <span className="lot-art" aria-hidden="true"><LotIcon size={26} weight="duotone" /></span>
          <span className="turn-words" key={`${state.phase}-${state.bidder}`}>{turn}</span>
        </p>
        <h1 ref={heading} tabIndex={-1} data-page-heading className="prompt-reveal" lang={gameLanguage(session)}>{lot.text}</h1>
        {sold ? <Sold session={session} lot={lot} index={index} level={level} hammered={hammered} /> : <>
          <Bids session={session} state={state} lot={lot} index={index} />
          {/* What is at stake stands over the bid, since on a phone the bid and its keys are docked at the foot. */}
          <div className="party-instruction"><DrinkLine sips={amount}>{stake}</DrinkLine></div>
          {state.phase === "bids"
            && <BidForm key={index} session={session} state={state} lot={lot} index={index} asked={asked} onAct={onAct} />}
        </>}
        <div className="party-card-footer">
          <p>{t(count ? "drinks.footer" : "drinks.footer.dry")}</p>
          {state.phase === "ready" && <div className="card-go">
            <button className="button auction-hammer" onClick={() => onAct({ type: "hammer" })}>
              <Gavel size={22} weight="fill" aria-hidden="true" />{t("auction.hammer")}
            </button>
          </div>}
          {sold && <div className="card-go">
            <button className="button" onClick={() => onAct({ type: "next" })}>{t(number === total ? "auction.results" : "auction.nextLot")}</button>
          </div>}
        </div>
      </section>
    </div>
  );
}

function AuctionResults({ session, state, onReplay, onBack, onExit }) {
  const { t, language } = useLanguage();
  // "See the results" and "Play again" stand on the same spot, so a double click on the first must not reach
  // the second: the button waits a moment before it listens.
  const [shown] = useState(() => Date.now());
  const summary = auctionSummary(session, state);
  const most = Math.max(1, ...summary.rows.map(({ won }) => won));
  return (
    <div className="standard-page party-play auction-play" data-party={auctionFormat}>
      <div className="play-toolbar">
        <button className="text-button back-link" onClick={onBack}>{t("common.back")}</button>
      </div>
      <section className="panel results party-card auction-results">
        <Celebration />
        <Gavel size={56} weight="duotone" className="result-illustration" aria-hidden="true" />
        <p className="page-context">{t("format.auction.name")}</p>
        <h1 tabIndex={-1} data-page-heading>{t("auction.done")}</h1>
        {(summary.tops.length > 0 || summary.wild) && <div className="dragon-awards auction-awards">
          {summary.tops.length > 0 && <p className="dragon-award"><Trophy size={22} weight="fill" aria-hidden="true" />
            <span>{withName(t(summary.tops.length > 1 ? "auction.tops" : "auction.top"), listed(summary.tops, language),
              (name) => <strong>{name}</strong>)}</span></p>}
          {summary.wild && <p className="dragon-award auction-wild"><Lightning size={22} weight="fill" aria-hidden="true" />
            <span>{withName(t("auction.wild"), summary.wild, (name) => <strong>{name}</strong>)}</span></p>}
        </div>}
        <ol className="standings auction-standings" aria-label={t("auction.tally")}>
          {summary.rows.map(({ name, won }, place) => (
            <li key={name} style={{ "--order": place, "--share": won / most }}>
              <span className="standing-name">{name}</span>
              <span className="standing-bar" aria-hidden="true"><i /></span>
              <strong>{t("auction.wonCount", { count: won })}</strong>
            </li>
          ))}
        </ol>
        <p>{t("auction.sale", { count: session.lots.length })} · {t("common.playerCount", { count: session.players.length })}</p>
        <div className="action-row">
          <button className="button" onClick={() => { if (Date.now() - shown > 600) onReplay(); }}>{t("common.playAgain")}</button>
          <button className="text-button" onClick={onExit}>{t("common.pickAnother")}</button>
        </div>
      </section>
    </div>
  );
}
