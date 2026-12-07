import { samples } from "../src/samples.mjs";

// A Jeopardy game as builds before the final round saved it: four categories of four questions.
export const legacyBoard = {
  title: samples.board.title,
  categories: samples.board.categories.slice(0, 4).map(({ name, items }) => ({ name, items: items.slice(0, 4) })),
};

// A repeatable stand-in for Math.random.
export function sequence(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}
