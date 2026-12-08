import { Cards, CheckCircle, GridNine, Hourglass, PuzzlePiece, Question, Tooth } from "@phosphor-icons/react";

const icons = {
  board: GridNine,
  quiz: Hourglass,
  connection: PuzzlePiece,
  "truth-dare": Question,
  likely: CheckCircle,
  never: Cards,
  dragon: Tooth,
};

export function GameArt({ format, size = 40 }) {
  const Icon = icons[format];
  return <span className="game-art" data-format={format} aria-hidden="true">
    <Icon size={size} weight="duotone" />
  </span>;
}
