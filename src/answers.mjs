// When two answers in one game are the same answer. The server uses this to write a part of a game again, and
// the builder to keep a game with a repeated answer off the table: a host played a board with one answer twice.

// Two answers are the same when they differ only in case, accents, spacing, punctuation or a leading article,
// in any of the game's languages: a German board asked for "Die Donau" in one category and "Donau" in another.
const article = /^(?:the|an?|der|die|das|eine?|les?|la|l|une?|en|et|den|det|de) /u;
export function answerKey(answer) {
  return String(answer ?? "")
    // "Zürich" and "Zurich", "Pelé" and "Pele": an accent on a Latin letter is dropped. Kana keep their marks.
    .normalize("NFD").replace(/(\p{Script=Latin})\p{M}+/gu, "$1").normalize("NFC")
    .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim().replace(article, "");
}

// The answer a question, a round or a final clue is played for.
export function itemAnswer(item) {
  return (Array.isArray(item?.options) ? item.options[item.correct] : item?.answer) ?? "";
}

// "Matador" and "From the series Matador" are one connection asked twice under two wordings, as "Everest" and
// "Mount Everest" are one answer. So are "Pfand" and "Mehrwegpfand": one word that ends in the other, as a German
// or Danish compound ends in what it is a kind of. Only the end counts: "India" opens "Indiana" and "Niger"
// opens "Nigeria".
export function insideAnother(key, others) {
  return others.some((other) => {
    const [short, long] = key.length < other.length ? [key, other] : [other, key];
    if (other === key || short.length < 4) return false;
    return ` ${long} `.includes(` ${short} `) || (short.length >= 5 && !long.includes(" ") && long.endsWith(short));
  });
}

// Whether two answer keys are one answer: the same, or one inside the other.
export function sameAnswer(key, other) {
  return Boolean(key) && Boolean(other) && (key === other || insideAnother(key, [other]));
}

// Whether any two of these answer keys are one answer.
export function anyRepeat(keys) {
  return keys.some((key, index) => keys.slice(0, index).some((other) => sameAnswer(key, other)));
}
