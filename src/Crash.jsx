import { Component } from "react";
import { useLanguage } from "./Language.jsx";
import { pagePath } from "./pages.mjs";
import { reportProblem } from "./track.mjs";

// A screen that could not be drawn used to take the whole site with it and leave an empty cream page. Whatever
// goes wrong in a screen now ends here: the page says so and offers the way back to the games.
class Boundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    reportProblem(error?.message ?? error);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function CrashGuard({ children }) {
  const { language, t } = useLanguage();
  function back() {
    // The library is opened afresh, and not the game the tab was on: if that game is what failed, it must not
    // be the first thing drawn again.
    try { sessionStorage.removeItem("roundcraft.playing.1"); } catch { /* The library still opens. */ }
    window.location.assign(pagePath(language));
  }
  return (
    <Boundary fallback={<main className="standard-page crash-page">
      <h1>{t("crash.heading")}</h1>
      <section className="panel" role="alert">
        <p>{t("crash.text")}</p>
        <div className="action-row">
          <button className="button" onClick={back}>{t("lost.back")}</button>
        </div>
      </section>
    </main>}>
      {children}
    </Boundary>
  );
}
