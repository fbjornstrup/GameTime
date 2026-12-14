import { useEffect, useId, useRef, useState } from "react";
import { Bug, ChatCircleDots, Check, CircleNotch, Info, Lightbulb, PaperPlaneTilt, X } from "@phosphor-icons/react";
import { Segmented } from "./Controls.jsx";
import { useLanguage } from "./Language.jsx";
import { validEmail } from "./account.mjs";
import { feedbackKinds, feedbackLength, feedbackProblem, feedbackReady } from "./insights.mjs";
import { sendFeedback, track } from "./track.mjs";

const kindIcons = { bug: Bug, idea: Lightbulb, other: ChatCircleDots };

// The way in: a small round speech bubble in the corner of the library, where there is a mouse and the window is
// wide. Its name comes out under the mouse.
export function FeedbackButton({ open, onOpen }) {
  const { t } = useLanguage();
  return (
    <button type="button" className="feedback-fab" aria-haspopup="dialog" aria-expanded={open} aria-label={t("feedback.open")}
      onClick={onOpen}>
      <ChatCircleDots size={23} weight="duotone" aria-hidden="true" />
      <span aria-hidden="true">{t("feedback.open")}</span>
    </button>
  );
}

// On a phone or a tablet a bubble in the corner lies on a game's button, so there the way in is a line at the end
// of the list.
export function FeedbackFoot({ onOpen }) {
  const { t } = useLanguage();
  return (
    <p className="feedback-foot">
      <button type="button" className="text-button" aria-haspopup="dialog" onClick={onOpen}>
        <ChatCircleDots size={20} weight="duotone" aria-hidden="true" />{t("feedback.link")}
      </button>
    </p>
  );
}

// A message to the people who make the site: a bug, an idea or anything else, with an address to answer to for
// whoever wants an answer. The panel is the account panel's kind: a dialog over the page.
export function FeedbackPanel({ open, onClose }) {
  const { t } = useLanguage();
  const dialog = useRef(null);
  const field = useRef(null);
  const heading = useId();
  const ids = useId();
  const [kind, setKind] = useState("bug");
  const [message, setMessage] = useState("");
  const [contact, setContact] = useState("");
  const [left, setLeft] = useState(false);
  // "writing", "sending", or "sent" once the message is with us.
  const [state, setState] = useState("writing");
  const [problem, setProblem] = useState(null);
  const request = useRef(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      element.showModal();
      // With a keyboard at hand the message can be typed at once; on a phone the form is seen whole first.
      if (matchMedia("(hover: hover) and (pointer: fine)").matches) field.current?.focus();
    }
    if (!open && element.open) element.close();
  }, [open]);

  // A message that was sent is not offered again: the next opening starts a new one. One half written is kept.
  function close() {
    request.current?.abort();
    request.current = null;
    if (state !== "writing") {
      setState("writing");
      if (state === "sent") setMessage("");
    }
    setProblem(null);
    onClose();
  }

  const badContact = contact.trim().length > 0 && !validEmail(contact) && left;
  const ready = feedbackReady(message) && (!contact.trim() || validEmail(contact));
  const remaining = feedbackLength.max - message.length;

  async function submit(event) {
    event.preventDefault();
    if (!ready || state === "sending") return;
    const controller = new AbortController();
    request.current = controller;
    setState("sending");
    setProblem(null);
    try {
      await sendFeedback({ kind, message, contact }, controller.signal);
      if (controller.signal.aborted) return;
      track("feedback", { detail: { kind } });
      setState("sent");
    } catch (issue) {
      if (controller.signal.aborted) return;
      setProblem(feedbackProblem(issue));
      setState("writing");
    } finally {
      if (request.current === controller) request.current = null;
    }
  }

  return (
    <dialog ref={dialog} className="account-dialog feedback-dialog" aria-labelledby={heading} onClose={close}
      onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
      {open && <div className="account-sheet">
        <div className="account-top">
          <h2 id={heading}>{t(state === "sent" ? "feedback.thanks" : "feedback.title")}</h2>
          <button type="button" className="icon-button" aria-label={t("account.close")} onClick={close}>
            <X size={20} weight="bold" aria-hidden="true" />
          </button>
        </div>
        {state === "sent" ? <div className="feedback-sent">
          <span className="feedback-seal" aria-hidden="true"><Check size={34} weight="bold" /></span>
          <p role="status">{t("feedback.thanksNote")}</p>
          <div className="feedback-sent-actions">
            <button type="button" className="button" autoFocus onClick={close}>{t("share.done")}</button>
            <button type="button" className="text-button" onClick={() => {
              setMessage("");
              setState("writing");
            }}>{t("feedback.another")}</button>
          </div>
        </div> : <form className="account-form feedback-form" onSubmit={submit} noValidate>
          <p className="feedback-intro">{t("feedback.intro")}</p>
          <Segmented label={t("feedback.kind")} value={kind} onChange={setKind} options={feedbackKinds.map((value) => {
            const Icon = kindIcons[value];
            return { value, label: <><Icon size={17} weight="bold" aria-hidden="true" /><span>{t(`feedback.kind.${value}`)}</span></> };
          })} />
          <div className="account-field">
            <label htmlFor={`${ids}-message`}>{t(`feedback.message.${kind}`)}</label>
            <textarea ref={field} id={`${ids}-message`} rows={5} value={message} required maxLength={feedbackLength.max}
              placeholder={t(`feedback.hint.${kind}`)} aria-describedby={`${ids}-sent-along`}
              onChange={(event) => setMessage(event.target.value)} />
            {/* The count only shows once the end is near. */}
            {remaining <= 200 && <p className="field-note feedback-count" role="status">{t("feedback.left", { count: remaining })}</p>}
          </div>
          <div className="account-field">
            <label htmlFor={`${ids}-contact`}>{t("feedback.contact")} <small>{t("common.optional")}</small></label>
            <input id={`${ids}-contact`} type="email" value={contact} autoComplete="email" inputMode="email" autoCapitalize="none"
              spellCheck={false} maxLength={254} aria-invalid={badContact || undefined}
              aria-describedby={`${ids}-contact-note`} onChange={(event) => setContact(event.target.value)}
              onBlur={() => setLeft(true)} />
            <p id={`${ids}-contact-note`} className={`field-note${badContact ? " field-problem" : ""}`} role={badContact ? "status" : undefined}>
              {t(badContact ? "account.error.email" : "feedback.contactNote")}</p>
          </div>
          {problem && <p role="alert" className="error">{t(problem)}</p>}
          <button type="submit" className="button account-submit" disabled={!ready || state === "sending"}>
            {state === "sending" ? <CircleNotch size={18} className="loading-icon" aria-hidden="true" />
              : <PaperPlaneTilt size={18} weight="bold" aria-hidden="true" />}
            {t(state === "sending" ? "feedback.sending" : "feedback.send")}
          </button>
          <p className="field-note feedback-along" id={`${ids}-sent-along`}>
            <Info size={16} aria-hidden="true" /><span>{t("feedback.attached")}</span>
          </p>
        </form>}
      </div>}
    </dialog>
  );
}
