import { Stepper } from "./Controls.jsx";
import { useLanguage } from "./Language.jsx";
import { playerCounts } from "./game.mjs";

// How many are playing. A card game takes a big table; a trivia game passes its own, lower `max`.
export function PlayerPicker({ value, onChange, max = playerCounts.at(-1) }) {
  const { t } = useLanguage();
  return <Stepper label={t("common.players")} value={value} min={playerCounts[0]} max={max} onChange={onChange} />;
}
