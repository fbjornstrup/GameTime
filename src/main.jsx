import React from "react";
import { createRoot } from "react-dom/client";
import { AccountProvider } from "./Account.jsx";
import { App } from "./App.jsx";
import { LanguageProvider, languageKey } from "./Language.jsx";
import { loadLocale } from "./i18n/index.mjs";
import { chooseLanguage, defaultLanguage } from "./i18n/languages.mjs";
import { readSaved } from "./storage.mjs";
import "@fontsource-variable/dm-sans";
import "./styles.css";

const language = chooseLanguage(readSaved(languageKey, null), navigator.languages ?? [navigator.language]);

// Fetch the chosen language before the first paint; if that fails, start in English.
loadLocale(language).then(() => language, () => defaultLanguage).then((initial) => {
  createRoot(document.getElementById("root")).render(
    <React.StrictMode>
      <LanguageProvider initial={initial}>
        <AccountProvider>
          <App />
        </AccountProvider>
      </LanguageProvider>
    </React.StrictMode>,
  );
});
