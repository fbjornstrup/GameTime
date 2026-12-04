import { useLanguage } from "./Language.jsx";
import { playerCounts } from "./game.mjs";

export function PlayerPicker({ value, onChange }) {
  const { t } = useLanguage();
  return (
    <label>
      <span>{t("common.players")}</span>
      <select value={value} onChange={(event) => onChange(Number(event.target.value))}>
        {playerCounts.map((count) => <option key={count} value={count}>{count}</option>)}
      </select>
    </label>
  );
}
