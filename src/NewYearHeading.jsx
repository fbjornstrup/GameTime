import { useLanguage } from "./Language.jsx";

export function NewYearHeading({ format, intro }) {
  const { t } = useLanguage();
  return (
    <header className="new-year-heading">
      <img src="/art/new-year.webp" width="1280" height="533" alt="" />
      <div>
        <h1 tabIndex={-1} data-page-heading>{t(`format.${format}.name`)}</h1>
      </div>
      <p className="new-year-intro">{intro}</p>
    </header>
  );
}
