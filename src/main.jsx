import React from "react";
import { createRoot } from "react-dom/client";
import { AccountProvider } from "./Account.jsx";
import { App } from "./App.jsx";
import { CrashGuard } from "./Crash.jsx";
import { LanguageProvider, languageKey } from "./Language.jsx";
import { loadLocale } from "./i18n/index.mjs";
import { chooseLanguage, defaultLanguage } from "./i18n/languages.mjs";
import { pageIn } from "./pages.mjs";
import { readSaved, save } from "./storage.mjs";
import "@fontsource-variable/dm-sans";
import "./styles.css";
import "./impostor.css";
import "./friends.css";
import "./bingo.css";

const picked = readSaved(languageKey, null);
const language = chooseLanguage(picked, pageIn(window.location.pathname).language);
// A visitor who arrived on a language's own pages keeps that language on the next visit, as if picked in the menu.
if (language !== chooseLanguage(picked)) save(languageKey, language);

// Fetch the chosen language before the first paint; if that fails, start in English.
loadLocale(language).then(() => language, () => defaultLanguage).then((initial) => {
  createRoot(document.getElementById("root")).render(
    <React.StrictMode>
      <LanguageProvider initial={initial}>
        <CrashGuard>
          <AccountProvider>
            <App />
          </AccountProvider>
        </CrashGuard>
      </LanguageProvider>
    </React.StrictMode>,
  );
});
