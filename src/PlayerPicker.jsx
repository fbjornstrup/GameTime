import { Stepper } from "./Controls.jsx";
import { useLanguage } from "./Language.jsx";
import { playerCounts } from "./game.mjs";

export function PlayerPicker({ value, onChange }) {
  const { t } = useLanguage();
  return <Stepper label={t("common.players")} value={value} min={playerCounts[0]} max={playerCounts.at(-1)} onChange={onChange} />;
}
