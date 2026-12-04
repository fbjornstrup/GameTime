import { playerCounts } from "./game.mjs";

export function PlayerPicker({ value, onChange }) {
  return (
    <label>
      <span>Players</span>
      <select value={value} onChange={(event) => onChange(Number(event.target.value))}>
        {playerCounts.map((count) => <option key={count} value={count}>{count}</option>)}
      </select>
    </label>
  );
}
