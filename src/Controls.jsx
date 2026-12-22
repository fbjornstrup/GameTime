import { useId } from "react";
import { ArrowLeft, Minus, Plus } from "@phosphor-icons/react";
import { useLanguage } from "./Language.jsx";

// A number picked with two buttons: easier to hit with a thumb than a list of twenty.
export function Stepper({ label, value, min, max, onChange }) {
  const { t } = useLanguage();
  const name = useId();
  const set = (next) => onChange(Math.max(min, Math.min(max, next)));
  return (
    <div className="field stepper-field" role="group" aria-labelledby={name}>
      <span id={name} className="field-label">{label}</span>
      <div className="stepper">
        <button type="button" aria-label={t("stepper.less")} disabled={value <= min} onClick={() => set(value - 1)}>
          <Minus size={18} weight="bold" aria-hidden="true" />
        </button>
        {/* The number is re-made when it changes, so it can tick into place. */}
        <output key={value} aria-live="polite">{value}</output>
        <button type="button" aria-label={t("stepper.more")} disabled={value >= max} onClick={() => set(value + 1)}>
          <Plus size={18} weight="bold" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

// One choice out of a few, all visible at once. `options` are { value, label } pairs.
export function Segmented({ label, value, options, onChange, hint }) {
  const name = useId();
  const picked = Math.max(0, options.findIndex((option) => option.value === value));

  // Four words stand two by two where there is little room; four single letters always fit.
  const pairs = options.length === 4 && options.some((option) => String(option.label).length > 2);

  // Arrow keys move the choice, as they do in a group of radio buttons.
  function move(event) {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (picked + step + options.length) % options.length;
    onChange(options[next].value);
    event.currentTarget.querySelectorAll("button")[next]?.focus();
  }

  return (
    <div className="field segmented-field">
      <span id={name} className="field-label">{label}</span>
      <div className="segmented" data-pairs={pairs || undefined} role="radiogroup" aria-labelledby={name} onKeyDown={move}
        style={{ "--segments": options.length, "--picked": picked, "--column": picked % 2, "--row": Math.floor(picked / 2) }}>
        {options.map((option, index) => (
          <button type="button" role="radio" key={option.value} aria-checked={index === picked}
            tabIndex={index === picked ? 0 : -1} onClick={() => onChange(option.value)}>{option.label}</button>
        ))}
      </div>
      {hint && <p className="field-note">{hint}</p>}
    </div>
  );
}

// The way back, at the foot of the screen beside the button that goes on: a round arrow on a phone, and its
// name where there is room. The name is read out either way.
export function BackButton({ label, ...props }) {
  return (
    <button type="button" className="button button-outline dock-back" {...props}>
      <ArrowLeft size={22} weight="bold" aria-hidden="true" /><span>{label}</span>
    </button>
  );
}
