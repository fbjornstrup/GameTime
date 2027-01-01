import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import { BookmarkSimple, ChartLineUp, ChatCircleDots, Check, CircleNotch, Copy, Eye, EyeSlash, LinkSimple, ShareNetwork, Trash, UserCircle, X } from "@phosphor-icons/react";
import { Segmented } from "./Controls.jsx";
import { GameArt } from "./GameArt.jsx";
import { useLanguage } from "./Language.jsx";
import { briefStamp, matchesSaved, accountProblem, draftFromSaved, gameStamp, goneGame, mailLinkIn, passwordLength, passwordReset, passwordRules,
  savedGameEntry, savedGameRow, shareLink, validEmail } from "./account.mjs";
import { changePassword, claimAdmin, deleteAccount, isAdmin, listGames, loadGame, mayBeSignedIn, onAccountChange, removeGame, sendPasswordLink,
  shareGame, signIn, signOut, signUp, stopSharing, storeGame } from "./cloud.mjs";
import { track } from "./track.mjs";

const AccountContext = createContext(null);

// { user, known, games, ... }: who is signed in (null when nobody is), whether that is known yet, their saved
// games, and the actions on them. An account is optional: everything else in the game works without one.
export function useAccount() {
  return useContext(AccountContext);
}

const person = (user) => user ? { id: user.id, email: user.email ?? "" } : null;

export function AccountProvider({ children }) {
  // A browser that has never signed in knows at once that nobody is; one that may have a session asks Supabase.
  const [known, setKnown] = useState(() => !mayBeSignedIn());
  const [user, setUser] = useState(null);
  const [games, setGames] = useState(null);
  const [gamesProblem, setGamesProblem] = useState(null);
  const [listing, setListing] = useState(0);
  // Whether the account signed in may open the admin panel: asked once for each account, and false until answered.
  const [admin, setAdmin] = useState(false);
  // What a password email's link brought: "recovery" until a new password is chosen, "expired" for a link that no
  // longer works. Read before Supabase takes it out of the address.
  const [mailLink, setMailLink] = useState(() => mailLinkIn(window.location.hash));
  // The account panel when it is open: { reason } names the text that says why it was opened, if anything did. A link
  // from a password email opens it by itself.
  const [panel, setPanel] = useState(() => mailLink ? { reason: null } : null);
  const afterSignIn = useRef(null);
  const connected = useRef(null);
  const listed = useRef(games);
  listed.current = games;
  // Who is signed in, as soon as Supabase says so: an action waiting for a sign-in runs before the next render.
  const me = useRef(null);
  // The saves on their way, by the draft they save: Save and Share pressed one after the other save one game, not two.
  const saving = useRef(new Map());

  const connect = useCallback(() => {
    connected.current ??= onAccountChange((next) => {
      const now = person(next);
      me.current = now;
      setUser((previous) => previous?.id === now?.id && previous?.email === now?.email ? previous : now);
      setKnown(true);
    }).catch((issue) => {
      connected.current = null;
      setKnown(true);
      throw issue;
    });
    return connected.current;
  }, []);

  useEffect(() => {
    const link = mailLinkIn(window.location.hash);
    if (link || mayBeSignedIn()) void connect().catch(() => {});
    // What a spent link says is told once: it leaves the address, so a reload does not tell it again.
    if (link === "expired") history.replaceState(history.state, "", window.location.pathname + window.location.search);
    return () => {
      const listening = connected.current;
      connected.current = null;
      void listening?.then((stop) => stop(), () => {});
    };
  }, [connect]);

  // The saved games are listed when someone signs in, and again when asked to after a failed try.
  useEffect(() => {
    setGames(null);
    setGamesProblem(null);
    if (!user) return undefined;
    let ended = false;
    listGames().then((rows) => {
      if (!ended) setGames(rows.map(savedGameEntry).filter(Boolean));
    }, (issue) => {
      if (!ended) setGamesProblem(accountProblem(issue));
    });
    return () => { ended = true; };
  }, [user?.id, listing]);

  useEffect(() => {
    setAdmin(false);
    if (!user) return undefined;
    let ended = false;
    isAdmin().then((yes) => { if (!ended) setAdmin(yes); }, () => {});
    return () => { ended = true; };
  }, [user?.id]);

  const value = useMemo(() => {
    // Saves a draft to the signed-in account: over its earlier copy when that is in this account, otherwise as a
    // new game. Returns the draft's new link to its saved copy.
    async function saveDraft(format, draft) {
      const row = savedGameRow(format, draft);
      if (!row) throw Object.assign(new Error("unsaved"), { code: "unsavable" });
      const mine = draft.saved && draft.saved.owner === me.current?.id ? draft.saved.id : undefined;
      const stamp = gameStamp(format, row.game);
      const brief = briefStamp(format, draft);
      const key = [me.current?.id, format, mine, stamp, brief].join(" ");
      if (saving.current.has(key)) return saving.current.get(key);
      const save = (async () => {
        const stored = await storeGame(row, mine);
        const entry = savedGameEntry(stored);
        track("save", { format });
        // A list still on its way may have been read before this game was saved, so it is read again.
        if (!listed.current) setListing((count) => count + 1);
        else if (entry) setGames((list) => list && [entry, ...list.filter(({ id }) => id !== entry.id)]);
        return { id: stored.id, owner: stored.user_id, stamp, briefStamp: brief };
      })();
      saving.current.set(key, save);
      try {
        return await save;
      } finally {
        saving.current.delete(key);
      }
    }
    function openPanel(reason = null) {
      setPanel({ reason });
      // The client is fetched while the panel is read, so signing in does not wait for it.
      void connect().catch(() => {});
    }
    function closePanel() {
      afterSignIn.current = null;
      setPanel(null);
      setMailLink(null);
    }
    return {
      // A link that signed nobody in was no good either.
      mailLink: mailLink === "recovery" && known && !user ? "expired" : mailLink, endMailLink: () => setMailLink(null),
      known, user, games, gamesProblem, panel, openPanel, closePanel, admin,
      // Makes the account signed in an admin with the code from an invite link. False for a code that is spent.
      async claimAdmin(code) {
        const made = await claimAdmin(code);
        if (made) setAdmin(true);
        return made;
      },
      reloadGames: () => setListing((count) => count + 1),
      // Runs `action` once someone is signed in: at once, or after the panel has signed them in.
      requireAccount(reason, action) {
        if (user) return void action();
        afterSignIn.current = action;
        openPanel(reason);
      },
      // Called by the panel once signing in has worked: a waiting action runs and the panel closes for it.
      signedIn() {
        const action = afterSignIn.current;
        if (!action) return;
        afterSignIn.current = null;
        setPanel(null);
        void action();
      },
      saveDraft,
      // Saves the draft first if the account does not hold it as it stands, then turns its link on. Returns the
      // link code, and the new link to the saved copy when the draft had to be saved.
      async shareDraft(format, draft) {
        const kept = draft.saved?.owner === me.current?.id && matchesSaved(format, draft);
        let link = kept ? null : await saveDraft(format, draft);
        let code;
        try {
          code = await shareGame(link?.id ?? draft.saved.id);
        } catch (issue) {
          // The saved copy was deleted, here or on another device: the draft is saved again and that copy is shared.
          if (link || !goneGame(issue)) throw issue;
          link = await saveDraft(format, draft);
          code = await shareGame(link.id);
        }
        const id = link?.id ?? draft.saved.id;
        setGames((list) => list && list.map((entry) => entry.id === id ? { ...entry, shared: code } : entry));
        track("share", { format });
        return { link, code };
      },
      async openGame(id) {
        const opened = draftFromSaved(await loadGame(id));
        if (!opened) throw Object.assign(new Error("unreadable"), { code: "unreadable" });
        return opened;
      },
      async forgetGame(id) {
        await removeGame(id);
        setGames((list) => list && list.filter((entry) => entry.id !== id));
      },
      // Turns a saved game's link on (returning its code) or off.
      async shareSaved(id) {
        const code = await shareGame(id);
        track("share", { format: listed.current?.find((entry) => entry.id === id)?.format });
        setGames((list) => list && list.map((entry) => entry.id === id ? { ...entry, shared: code } : entry));
        return code;
      },
      async unshare(id) {
        await stopSharing(id);
        setGames((list) => list && list.map((entry) => entry.id === id ? { ...entry, shared: null } : entry));
      },
      signOut,
      deleteAccount,
    };
  }, [connect, known, user, games, gamesProblem, panel, admin, mailLink]);

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

// The header's way in: "Sign in" for a visitor, and the account's initial and "My games" once signed in.
export function AccountButton() {
  const { t } = useLanguage();
  const { user, panel, openPanel } = useAccount();
  return (
    <button className="account-toggle" data-signed-in={user ? "" : undefined} aria-haspopup="dialog" aria-expanded={Boolean(panel)}
      aria-label={user ? t("account.openFor", { email: user.email }) : t("account.signIn")} onClick={() => openPanel()}>
      {user ? <span className="account-initial" aria-hidden="true">{(user.email[0] ?? "?").toUpperCase()}</span>
        : <UserCircle size={22} aria-hidden="true" />}
      <span className="account-toggle-text" aria-hidden="true">{t(user ? "account.myGames" : "account.signIn")}</span>
    </button>
  );
}

function PasswordInput({ id, value, onChange, shown, onShow, autoComplete, describedBy, label }) {
  const { t } = useLanguage();
  return (
    <div className="account-field">
      <label htmlFor={id}>{label}</label>
      <div className="password-input">
        <input id={id} type={shown ? "text" : "password"} value={value} required autoComplete={autoComplete}
          maxLength={passwordLength.max} aria-describedby={describedBy} spellCheck={false} autoCapitalize="none"
          onChange={(event) => onChange(event.target.value)} />
        {onShow && <button type="button" className="password-show" aria-pressed={shown}
          aria-label={t(shown ? "account.hidePassword" : "account.showPassword")} onClick={onShow}>
          {shown ? <EyeSlash size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
        </button>}
      </div>
    </div>
  );
}

// The rules a new password follows, each ticked as it is met.
function PasswordRules({ id, rules }) {
  const { t } = useLanguage();
  return (
    <ul className="password-rules" id={id}>
      {rules.map(({ id: rule, met }) => (
        <li key={rule} data-met={met ? "" : undefined}>
          <span className="rule-mark" aria-hidden="true">{met && <Check size={12} weight="bold" />}</span>
          <span>{t(`account.rule.${rule}`)}</span>
          <span className="visually-hidden">{t(met ? "account.rule.met" : "account.rule.unmet")}</span>
        </li>
      ))}
    </ul>
  );
}

// A form's button, off until the form is filled in and saying what it does while it works.
function SubmitButton({ ready, busy, children }) {
  return (
    <button type="submit" className="button account-submit" disabled={!ready || busy}>
      {busy && <CircleNotch size={18} className="loading-icon" aria-hidden="true" />}
      {children}
    </button>
  );
}

// After the link in a password email: the new password, typed twice. Whoever opened the link is signed in already.
function NewPasswordForm({ onDone }) {
  const { t } = useLanguage();
  const ids = useId();
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(null);
  const [changed, setChanged] = useState(false);
  const rules = passwordRules(password, repeat);
  const ready = rules.every(({ met }) => met);

  async function submit(event) {
    event.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    setProblem(null);
    try {
      await changePassword(password);
      setChanged(true);
    } catch (issue) {
      setProblem(accountProblem(issue));
    } finally {
      setBusy(false);
    }
  }

  if (changed) {
    return (
      <div className="account-sent">
        <p role="status" className="notice">{t("account.passwordChanged")}</p>
        <button type="button" className="button" onClick={onDone}>{t("account.myGames")}</button>
      </div>
    );
  }
  return (
    <form className="account-form" onSubmit={submit} noValidate>
      <PasswordInput id={`${ids}-password`} label={t("account.newPassword")} value={password} onChange={setPassword}
        shown={shown} onShow={() => setShown((previous) => !previous)} autoComplete="new-password" describedBy={`${ids}-rules`} />
      <PasswordInput id={`${ids}-repeat`} label={t("account.repeat")} value={repeat} onChange={setRepeat} shown={shown}
        autoComplete="new-password" describedBy={`${ids}-rules`} />
      <PasswordRules id={`${ids}-rules`} rules={rules} />
      {problem && <p role="alert" className="error">{t(problem)}</p>}
      <SubmitButton ready={ready} busy={busy}>{t(busy ? "account.saving" : "account.savePassword")}</SubmitButton>
    </form>
  );
}

// Signing in, and making an account: an email, a password, and the password once more with a few simple rules.
// Whoever has forgotten the password asks for a link by email instead (`forgot`), where that is switched on.
function SignInForm({ reason, expired, onForgot, onSignedIn }) {
  const { t } = useLanguage();
  const ids = useId();
  // Whoever pressed "Save game" or "Share link" without being signed in has most often no account yet: the form
  // they need is the one that makes it. From the header's "Sign in" the panel opens on signing in, as its name says.
  const [mode, setMode] = useState(expired && passwordReset ? "forgot" : reason === "save" || reason === "share" ? "signup" : "signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(null);
  const [sentTo, setSentTo] = useState(null);
  const [left, setLeft] = useState(false);
  const creating = mode === "signup";
  const forgot = mode === "forgot";
  const rules = passwordRules(password, repeat);
  const ready = validEmail(email) && (forgot || (creating ? rules.every(({ met }) => met) : password.length > 0));
  // The button stays off for an address that is not one, so the field says so once it has been left or the
  // password is being typed.
  const badEmail = email.trim().length > 0 && !validEmail(email) && (left || password.length > 0);

  useEffect(() => {
    onForgot(forgot);
    return () => onForgot(false);
  }, [forgot, onForgot]);

  function switchTo(next) {
    setMode(next);
    setProblem(null);
    setRepeat("");
  }

  async function submit(event) {
    event.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    setProblem(null);
    try {
      if (forgot) {
        await sendPasswordLink(email);
        setSentTo(email.trim());
        return;
      }
      if (creating) {
        const { signedIn } = await signUp(email, password);
        track("signup");
        if (!signedIn) {
          setSentTo(email.trim());
          return;
        }
      } else {
        await signIn(email, password);
      }
      onSignedIn();
    } catch (issue) {
      setProblem(accountProblem(issue));
    } finally {
      setBusy(false);
    }
  }

  if (sentTo) {
    return (
      <div className="account-sent">
        <p role="status" className="notice">{t(forgot ? "account.linkSent" : "account.confirmSent", { email: sentTo })}</p>
        <button type="button" className="button" onClick={() => {
          setSentTo(null);
          switchTo("signin");
        }}>{t("account.signIn")}</button>
      </div>
    );
  }

  return (
    <form className="account-form" onSubmit={submit} noValidate>
      {(reason || expired) && <p className="account-reason">{t(expired ? "account.linkExpired" : `account.reason.${reason}`)}</p>}
      {forgot ? <p className="account-forgot">{t("account.forgotHint")}</p>
        : <Segmented label={t("account.mode")} value={mode} onChange={switchTo}
          options={[{ value: "signin", label: t("account.signIn") }, { value: "signup", label: t("account.create") }]} />}
      <div className="account-field">
        <label htmlFor={`${ids}-email`}>{t("account.email")}</label>
        <input id={`${ids}-email`} type="email" value={email} required autoComplete="email" inputMode="email"
          autoCapitalize="none" spellCheck={false} maxLength={254} aria-invalid={badEmail || undefined}
          aria-describedby={badEmail ? `${ids}-email-note` : undefined}
          onChange={(event) => setEmail(event.target.value)} onBlur={() => setLeft(true)} />
        {badEmail && <p id={`${ids}-email-note`} className="field-note field-problem" role="status">{t("account.error.email")}</p>}
      </div>
      {!forgot && <PasswordInput id={`${ids}-password`} label={t("account.password")} value={password} onChange={setPassword}
        shown={shown} onShow={() => setShown((previous) => !previous)}
        autoComplete={creating ? "new-password" : "current-password"} describedBy={creating ? `${ids}-rules` : undefined} />}
      {mode === "signin" && passwordReset && <button type="button" className="text-button account-forgot-link" onClick={() => switchTo("forgot")}>
        {t("account.forgot")}</button>}
      {creating && <>
        <PasswordInput id={`${ids}-repeat`} label={t("account.repeat")} value={repeat} onChange={setRepeat} shown={shown}
          autoComplete="new-password" describedBy={`${ids}-rules`} />
        <PasswordRules id={`${ids}-rules`} rules={rules} />
      </>}
      {problem && <p role="alert" className="error">
        {t(problem)}
        {problem === "account.error.exists" && <> <button type="button" className="text-button" onClick={() => switchTo("signin")}>
          {t("account.toSignIn")}</button></>}
      </p>}
      <SubmitButton ready={ready} busy={busy}>
        {t(forgot ? busy ? "account.sendingLink" : "account.sendLink"
          : busy ? creating ? "account.creating" : "account.signingIn" : creating ? "account.create" : "account.signIn")}
      </SubmitButton>
      {forgot ? <button type="button" className="text-button account-forgot-link" onClick={() => switchTo("signin")}>{t("account.toSignIn")}</button>
        : <p className="field-note account-privacy">{t(creating ? "account.privacy" : "account.optional")}</p>}
    </form>
  );
}

// A game's link, ready to send: copy it, hand it to the phone's own share sheet, or turn it off.
export function ShareBox({ code, title, outdated, onStop, onDone }) {
  const { t } = useLanguage();
  const field = useRef(null);
  const [copied, setCopied] = useState(false);
  const [stopping, setStopping] = useState(false);
  const [problem, setProblem] = useState(null);
  const link = shareLink(code, window.location.origin);
  const native = typeof navigator.share === "function";

  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 2200);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      // Where the browser will not copy, the link is selected so it can be copied by hand.
      field.current?.select();
    }
  }

  return (
    <div className="share-box" role="group" aria-label={t("share.label")}>
      <label className="share-link"><span>{t("share.label")}</span>
        <input ref={field} readOnly value={link} onFocus={(event) => event.target.select()} />
      </label>
      <div className="share-actions">
        <button type="button" className="button" data-copied={copied ? "" : undefined} onClick={() => void copy()}>
          {copied ? <Check size={18} weight="bold" aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
          <span aria-live="polite">{t(copied ? "share.copied" : "share.copy")}</span>
        </button>
        {native && <button type="button" className="button button-outline" onClick={() => {
          void navigator.share({ title: t("share.message", { title }), url: link }).catch(() => {});
        }}><ShareNetwork size={18} aria-hidden="true" />{t("share.native")}</button>}
        <button type="button" className="text-button" disabled={stopping} onClick={async () => {
          setStopping(true);
          setProblem(null);
          try {
            await onStop();
          } catch (issue) {
            setProblem(accountProblem(issue));
            setStopping(false);
          }
        }}>{t("share.stop")}</button>
        {onDone && <button type="button" className="text-button" onClick={onDone}>{t("share.done")}</button>}
      </div>
      <p className="field-note">{t(outdated ? "share.outdated" : "share.note")}</p>
      {problem && <p role="alert" className="error">{t(problem)}</p>}
    </div>
  );
}

function SavedGame({ entry, unsaved, onOpen }) {
  const { language, t } = useLanguage();
  const { forgetGame, openGame, shareSaved, unshare } = useAccount();
  // "replace" asks before an unsaved draft is replaced, "delete" before the game is deleted, "share" shows its link.
  const [asking, setAsking] = useState(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(null);
  const name = t(`format.${entry.format}.name`);
  const title = entry.title.trim() || name;
  const date = entry.updated ? new Intl.DateTimeFormat(language, { dateStyle: "medium" }).format(entry.updated) : "";

  async function run(action) {
    setBusy(true);
    setProblem(null);
    try {
      await action();
    } catch (issue) {
      setProblem(issue?.code === "unreadable" ? "account.error.unreadable" : accountProblem(issue));
      setBusy(false);
    }
  }
  const open = () => run(async () => onOpen(await openGame(entry.id)));
  const share = () => run(async () => {
    await shareSaved(entry.id);
    setBusy(false);
    setAsking("share");
  });

  return (
    <li className="saved-game" data-busy={busy ? "" : undefined}>
      <GameArt format={entry.format} size={26} />
      <div className="saved-game-body">
        <h4 lang={entry.language}>{title}</h4>
        <p>{date ? t("account.gameMeta", { game: name, date }) : name}
          {entry.shared && <span className="shared-tag"><LinkSimple size={13} weight="bold" aria-hidden="true" />{t("account.shared")}</span>}</p>
      </div>
      {!asking && <div className="saved-game-actions">
        <button type="button" className="button card-cta" disabled={busy}
          onClick={() => unsaved ? setAsking("replace") : void open()}>
          {busy ? <CircleNotch size={16} className="loading-icon" aria-hidden="true" /> : null}{t("account.open")}
        </button>
        <button type="button" className="icon-button" disabled={busy} aria-label={t("account.shareGame", { title })}
          onClick={() => entry.shared ? setAsking("share") : void share()}><LinkSimple size={19} aria-hidden="true" /></button>
        <button type="button" className="icon-button" disabled={busy} aria-label={t("account.deleteGame", { title })}
          onClick={() => setAsking("delete")}><Trash size={19} aria-hidden="true" /></button>
      </div>}
      {asking === "share" && entry.shared && <div className="saved-game-share">
        <ShareBox code={entry.shared} title={title} onDone={() => setAsking(null)} onStop={async () => {
          await unshare(entry.id);
          setAsking(null);
        }} />
      </div>}
      {(asking === "delete" || asking === "replace") && <div className="saved-game-confirm" role="group" aria-label={title}>
        <p>{t(asking === "delete" ? "account.deleteGameQuestion" : "account.replaceQuestion", { game: name })}</p>
        <div className="action-row">
          <button type="button" className={`button${asking === "delete" ? " button-danger" : ""}`} autoFocus disabled={busy}
            onClick={() => void (asking === "delete" ? run(() => forgetGame(entry.id)) : open())}>
            {t(asking === "delete" ? "account.deleteGameYes" : "account.replaceYes")}
          </button>
          <button type="button" className="text-button" disabled={busy} onClick={() => setAsking(null)}>{t("account.keep")}</button>
        </div>
      </div>}
      {problem && <p role="alert" className="error">{t(problem)}</p>}
    </li>
  );
}

// The signed-in panel: who is signed in, the games they saved, signing out and deleting the account.
function Profile({ onOpen, onAdmin, unsavedDraft }) {
  const { t } = useLanguage();
  const { user, admin, games, gamesProblem, reloadGames, signOut: leave, deleteAccount: remove } = useAccount();
  const [ending, setEnding] = useState(false);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(null);

  async function run(action) {
    setBusy(true);
    setProblem(null);
    try {
      await action();
    } catch (issue) {
      setProblem(accountProblem(issue));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="account-profile">
      <p className="account-who">{t("account.signedInAs", { email: user.email })}</p>
      {/* Only the people who run the site have this: the numbers and what visitors wrote. */}
      {admin && <button type="button" className="button button-outline admin-open" onClick={onAdmin}>
        <ChartLineUp size={19} weight="bold" aria-hidden="true" />{t("admin.open")}
      </button>}
      <section className="saved-games" aria-labelledby="saved-games-heading">
        <h3 id="saved-games-heading">
          {t("account.savedGames")}{games?.length ? <span className="saved-count">{games.length}</span> : null}
        </h3>
        {gamesProblem ? <p role="alert" className="error">{t(gamesProblem)}{" "}
          <button type="button" className="text-button" onClick={reloadGames}>{t("account.retry")}</button></p>
          : !games ? <p className="loading-state" role="status"><CircleNotch size={22} className="loading-icon" aria-hidden="true" />
            <span>{t("account.loadingGames")}</span></p>
          : !games.length ? <p className="saved-empty">
            <BookmarkSimple size={22} aria-hidden="true" /><span>{t("account.noGames")}</span></p>
          : <ul className="saved-list">
            {games.map((entry) => <SavedGame key={entry.id} entry={entry} unsaved={unsavedDraft(entry.format, entry.id)}
              onOpen={onOpen} />)}
          </ul>}
      </section>
      {problem && <p role="alert" className="error">{t(problem)}</p>}
      {!asking ? <div className="account-actions">
        <button type="button" className="button button-outline" disabled={busy || ending} onClick={() => {
          setEnding(true);
          void run(leave).finally(() => setEnding(false));
        }}>{t(ending ? "account.signingOut" : "account.signOut")}</button>
        <button type="button" className="text-button account-delete" disabled={busy} onClick={() => setAsking(true)}>
          {t("account.deleteAccount")}</button>
      </div> : <div className="draft-confirmation account-delete-confirm">
        <p role="status">{t("account.deleteQuestion")}</p>
        <div className="action-row">
          <button type="button" className="button button-danger" disabled={busy} onClick={() => void run(remove)}>
            {t(busy ? "account.deleting" : "account.deleteYes")}</button>
          <button type="button" className="text-button" disabled={busy} onClick={() => setAsking(false)}>{t("account.keepAccount")}</button>
        </div>
      </div>}
    </div>
  );
}

// The account panel: a dialog over the page, opened from the header or by the builder's Save button.
// `unsavedDraft(format, id)` says whether opening a saved game would replace a draft that is not saved.
// `onAdmin` and `onFeedback` open the admin panel and the feedback form in this panel's place.
export function AccountPanel({ onOpen, onAdmin, onFeedback, unsavedDraft }) {
  const { t } = useLanguage();
  const { known, user, panel, closePanel, signedIn, mailLink, endMailLink } = useAccount();
  const choosing = Boolean(user) && mailLink === "recovery";
  // Whether the form under the heading asks for the email address of a forgotten password.
  const [forgot, setForgot] = useState(false);
  const dialog = useRef(null);
  const heading = useId();

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (panel && !element.open) element.showModal();
    if (!panel && element.open) element.close();
  }, [panel]);

  // A game opened from the panel closes it first, so the page change underneath is seen whole.
  function open(result) {
    dialog.current?.close();
    onOpen(result);
  }
  const instead = (show) => () => {
    dialog.current?.close();
    show();
  };

  return (
    <dialog ref={dialog} className="account-dialog" aria-labelledby={heading} onClose={closePanel}
      onClick={(event) => { if (event.target === event.currentTarget) closePanel(); }}>
      {panel && <div className="account-sheet">
        <div className="account-top">
          <h2 id={heading}>{t(choosing ? "account.title.password" : user ? "account.title.profile" : forgot ? "account.forgot" : "account.title.signIn")}</h2>
          <button type="button" className="icon-button" aria-label={t("account.close")} onClick={closePanel}>
            <X size={20} weight="bold" aria-hidden="true" />
          </button>
        </div>
        {choosing ? <NewPasswordForm onDone={endMailLink} />
          : user ? <Profile onOpen={open} onAdmin={instead(onAdmin)} unsavedDraft={unsavedDraft} />
          : known ? <SignInForm reason={panel.reason} expired={mailLink === "expired"} onForgot={setForgot} onSignedIn={signedIn} />
          : <p className="loading-state" role="status"><CircleNotch size={22} className="loading-icon" aria-hidden="true" />
            <span>{t("account.checking")}</span></p>}
        {/* The feedback form's second door, for a page without the library's speech bubble. */}
        <button type="button" className="text-button feedback-link" onClick={instead(onFeedback)}>
          <ChatCircleDots size={18} aria-hidden="true" />{t("feedback.link")}
        </button>
      </div>}
    </dialog>
  );
}

// A button is switched off while it works, which takes the keyboard's place from it. When it is done and nothing
// else has the focus, the button has it again, so a keyboard carries on from where it was.
function useFocusKept(working) {
  const button = useRef(null);
  const worked = useRef(false);
  useEffect(() => {
    if (worked.current && !working && document.activeElement === document.body) button.current?.focus({ preventScroll: true });
    worked.current = working;
  }, [working]);
  return button;
}

// The builder's Save button: saves the draft to the host's games, signing in first if needed, and says when the
// draft on screen is the one saved. What went wrong is handed to `onProblem`, to be shown under the draft's heading.
export function SaveGameButton({ format, draft, onSaved, onProblem, disabled }) {
  const { t } = useLanguage();
  const { user, requireAccount, saveDraft } = useAccount();
  const [saving, setSaving] = useState(false);
  const button = useFocusKept(saving);
  const latest = useRef(draft);
  latest.current = draft;
  const stamp = gameStamp(format, draft?.game);
  // The draft's saved copy counts only when it is in the account signed in now.
  const mine = Boolean(user) && draft?.saved?.owner === user.id;
  const saved = mine && Boolean(stamp) && matchesSaved(format, draft);
  const changed = mine && !saved;

  async function store() {
    setSaving(true);
    onProblem(null);
    try {
      onSaved(await saveDraft(format, latest.current));
    } catch (issue) {
      onProblem(issue?.code === "unsavable" ? "account.error.unsavable" : accountProblem(issue));
    } finally {
      setSaving(false);
    }
  }

  return (
    <button ref={button} type="button" className="button button-outline save-game" data-saved={saved ? "" : undefined}
      disabled={disabled || saving || !stamp} onClick={() => { if (!saved) requireAccount("save", store); }}>
      {saving ? <CircleNotch size={18} className="loading-icon" aria-hidden="true" />
        : <BookmarkSimple size={18} weight={saved ? "fill" : "regular"} aria-hidden="true" />}
      <span>{t(saving ? "account.saving" : saved ? "account.saved" : changed ? "account.saveChanges" : "account.save")}</span>
    </button>
  );
}

// The builder's Share button: signs in if needed, saves the draft if the account does not hold it as it stands,
// and turns on a link to it. The link's code goes to `onShared`, to be shown in a ShareBox under the draft's heading.
export function ShareGameButton({ format, draft, onSaved, onShared, onProblem, disabled }) {
  const { t } = useLanguage();
  const { requireAccount, shareDraft } = useAccount();
  const [busy, setBusy] = useState(false);
  const button = useFocusKept(busy);
  const latest = useRef(draft);
  latest.current = draft;

  async function share() {
    setBusy(true);
    onProblem(null);
    try {
      const { link, code } = await shareDraft(format, latest.current);
      if (link) onSaved(link);
      onShared(code);
    } catch (issue) {
      onProblem(issue?.code === "unsavable" ? "account.error.unsavable" : accountProblem(issue));
    } finally {
      setBusy(false);
    }
  }

  return (
    <button ref={button} type="button" className="button button-outline share-game" disabled={disabled || busy || !gameStamp(format, draft?.game)}
      onClick={() => requireAccount("share", share)}>
      {busy ? <CircleNotch size={18} className="loading-icon" aria-hidden="true" /> : <LinkSimple size={18} aria-hidden="true" />}
      <span>{t(busy ? "account.sharing" : "account.share")}</span>
    </button>
  );
}
