import { Heart, Detective, Cards, Champagne, CheckCircle, CheckSquare, Gavel, Gift, GridNine, Hourglass, NewspaperClipping, PuzzlePiece, Question, Ranking, RocketLaunch, Tooth } from "@phosphor-icons/react";

const icons = {
  bingo: CheckSquare,
  friends: Heart,
  impostor: Detective,
  board: GridNine,
  quiz: Hourglass,
  connection: PuzzlePiece,
  top10: Ranking,
  "truth-dare": Question,
  likely: CheckCircle,
  never: Cards,
  dragon: Tooth,
  // The Advent Calendar was taken out of the site; its numbers in the admin panel keep its picture.
  advent: Gift,
  midnight: Champagne,
  auction: Gavel,
  fireworks: RocketLaunch,
  year: NewspaperClipping,
};

// A game's picture: its icon on a tinted tile. Each icon has a small move of its own in the style sheet
// (the hourglass turns over, the tooth chomps, the bottle pops, the gavel comes down, the podium jumps). `morph` marks the tile a page change carries across.
export function GameArt({ format, size = 40, morph = false }) {
  const Icon = icons[format];
  return <span className="game-art" data-format={format} data-morph={morph ? "" : undefined} aria-hidden="true">
    <Icon size={size} weight="duotone" />
  </span>;
}
