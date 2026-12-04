import { useEffect, useRef, useState } from "react";
import { CaretDown, Check, CircleNotch, SpeakerHigh, SpeakerSlash } from "@phosphor-icons/react";
import { useLanguage } from "./Language.jsx";
import { friendWheelRotation } from "./truth-dare.mjs";
import { createWheelSounds } from "./wheel-sounds.mjs";

const muteKey = "roundcraft.wheel-muted.1";

const wheelColors = [
  { fill: "#183b68", text: "#fffefa" },
  { fill: "#dce8f6", text: "#152f58" },
  { fill: "#466f9f", text: "#fffefa" },
  { fill: "#a7c3e3", text: "#152f58" },
  { fill: "#315f9c", text: "#fffefa" },
  { fill: "#edf2f8", text: "#152f58" },
];

export function FriendWheel({ players, winner, picked, reduceMotion, onPick, children }) {
  const { t } = useLanguage();
  const canvas = useRef(null);
  const timer = useRef(null);
  const spinningNow = useRef(false);
  const [spinning, setSpinning] = useState(false);
  const [muted, setMuted] = useState(() => {
    try { return localStorage.getItem(muteKey) === "true"; } catch { return false; }
  });
  const [sound] = useState(() => createWheelSounds());
  const [systemReduced, setSystemReduced] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const reduced = reduceMotion || systemReduced;
  const landing = friendWheelRotation(players.length, players.indexOf(winner));
  const [rotation, setRotation] = useState(() => picked ? landing : 0);
  const duration = players.length === 1 ? 1800 : 3400;
  const wheelNames = players.join("\n");

  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setSystemReduced(preference.matches);
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  useEffect(() => { sound.setMuted(muted); }, [muted, sound]);
  useEffect(() => () => {
    clearTimeout(timer.current);
    sound.dispose();
  }, [sound]);

  function toggleSound() {
    const next = !muted;
    sound.setMuted(next);
    setMuted(next);
    try { localStorage.setItem(muteKey, String(next)); } catch { /* Keep the control working without storage. */ }
  }

  function finish() {
    if (!spinningNow.current) return;
    spinningNow.current = false;
    clearTimeout(timer.current);
    setSpinning(false);
    sound.reveal();
    onPick();
  }

  useEffect(() => {
    if (reduced) finish();
  }, [reduced]);

  useEffect(() => {
    const drawing = canvas.current;
    const context = drawing.getContext("2d");
    if (!context) return;
    const size = 440;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    drawing.width = size * ratio;
    drawing.height = size * ratio;
    context.scale(ratio, ratio);
    const middle = size / 2;
    const radius = middle - 7;
    const names = wheelNames.split("\n");
    const slice = Math.PI * 2 / names.length;

    names.forEach((name, index) => {
      const start = index * slice - Math.PI / 2;
      const color = wheelColors[index % wheelColors.length];
      context.beginPath();
      context.moveTo(middle, middle);
      context.arc(middle, middle, radius, start, start + slice);
      context.closePath();
      context.fillStyle = color.fill;
      context.fill();
      context.strokeStyle = "#f7f5ef";
      context.lineWidth = 2;
      context.stroke();

      context.save();
      context.translate(middle, middle);
      context.rotate(start + slice / 2);
      context.font = `600 ${Math.max(11, 18 - names.length / 4)}px sans-serif`;
      context.fillStyle = color.text;
      context.textAlign = "right";
      context.textBaseline = "middle";
      let label = name;
      while (context.measureText(label).width > 133 && label.length > 1) {
        label = label.slice(0, -1);
      }
      if (label !== name) label = `${label.slice(0, -1)}…`;
      context.fillText(label, radius - 19, 0);
      context.restore();
    });
  }, [wheelNames]);

  function spin() {
    if (spinningNow.current || picked) return;
    setRotation(landing);
    if (reduced) {
      sound.reveal();
      onPick();
      return;
    }
    spinningNow.current = true;
    setSpinning(true);
    sound.spin(duration);
    // Complete even if the browser suppresses a background-tab transition event.
    timer.current = setTimeout(finish, duration + 150);
  }

  return (
    <div className={`friend-wheel-stage${picked ? " wheel-picked" : ""}${spinning ? " wheel-spinning" : ""}`}>
      <div className="wheel-column">
        <div className="wheel-frame">
          <CaretDown className="wheel-pointer" size={38} weight="fill" aria-hidden="true" />
          <div className="wheel-disc" style={{ transform: `rotate(${rotation}deg)`, "--wheel-duration": `${duration}ms` }}
            onTransitionEnd={(event) => {
              if (event.target === event.currentTarget && event.propertyName === "transform") finish();
            }}>
            <canvas ref={canvas} width={440} height={440} role="img"
              aria-label={t("wheel.label", { names: players.join(", ") })} />
          </div>
          <button className="wheel-hub" disabled={spinning || picked} onClick={spin}
            aria-label={t(picked ? "wheel.selected" : spinning ? "wheel.spinning" : "wheel.spin")}>
            {picked ? <Check size={30} aria-hidden="true" /> : spinning
              ? <CircleNotch className="loading-icon" size={30} aria-hidden="true" /> : t("wheel.spinShort")}
          </button>
        </div>
        <div className="wheel-controls">
          <button className="wheel-sound-toggle" onClick={toggleSound}
            aria-label={t("wheel.mute")} aria-pressed={muted}
            title={t(muted ? "wheel.unmute" : "wheel.mute")}>
            {muted ? <SpeakerSlash size={19} aria-hidden="true" /> : <SpeakerHigh size={19} aria-hidden="true" />}
            {t(muted ? "wheel.soundOff" : "wheel.soundOn")}
          </button>
        </div>
        <details className="wheel-roster">
          <summary>{t("wheel.inDraw", { count: players.length })}</summary>
          <ul>{players.map((name) => <li key={name}>{name}</li>)}</ul>
        </details>
      </div>
      <div className="wheel-content">
        {picked ? children : <>
          <p className="page-context">{t("wheel.context")}</p>
          <h1 tabIndex={-1} data-page-heading>{t("wheel.heading")}</h1>
          <p className="wheel-instruction">{t("wheel.instruction")}</p>
          <p className="field-note">{t("wheel.note")}</p>
        </>}
        <p className="wheel-status" role="status">{spinning ? t("wheel.status") : ""}</p>
      </div>
    </div>
  );
}
