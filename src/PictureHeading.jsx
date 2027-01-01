import { useLanguage } from "./Language.jsx";

// A game's first page with a picture of its own over it: friends under a sky full of fireworks.
export function PictureHeading({ format, intro }) {
  const { t } = useLanguage();
  return (
    <header className="picture-heading">
      <img src="/art/fireworks-night.webp" width="1280" height="533" alt="" />
      <div>
        <h1 tabIndex={-1} data-page-heading>{t(`format.${format}.name`)}</h1>
      </div>
      <p className="picture-intro">{intro}</p>
    </header>
  );
}
