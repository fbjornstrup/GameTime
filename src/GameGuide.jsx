import { useLanguage } from "./Language.jsx";

// Under a game's first page: example questions to read out at once, and answers to what people ask about the game.
// It is what someone who searched for the game's questions came for, and it is part of the page like the rest.
// A game that has none in the language on screen shows nothing. The page's plain HTML says the same
// (`pagePlain` in scripts/site-pages.mjs).
export function GameGuide({ format }) {
  const { t, content } = useLanguage();
  const guide = content.guides?.[format];
  if (!guide) return null;
  return (
    <section className="game-guide" aria-labelledby="game-guide-title">
      <h2 id="game-guide-title">{guide.title}</h2>
      <p className="guide-intro">{guide.intro}</p>
      <div className="guide-lists">
        {guide.lists.map(({ vibe, items }) => (
          <div key={vibe}>
            <h3>{t(`vibe.${vibe}`)}</h3>
            <ul>{items.map((item) => <li key={item}>{item}</li>)}</ul>
          </div>
        ))}
      </div>
      <dl className="guide-faq">
        {guide.faq.map(([question, answer]) => <div key={question}><dt>{question}</dt><dd>{answer}</dd></div>)}
      </dl>
    </section>
  );
}
