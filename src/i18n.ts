import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import de from "./locales/de.json";
import en from "./locales/en.json";
import es from "./locales/es.json";
import fr from "./locales/fr.json";
import id from "./locales/id.json";
import it from "./locales/it.json";
import ja from "./locales/ja.json";
import ko from "./locales/ko.json";
import pl from "./locales/pl.json";
import pt from "./locales/pt.json";
import ru from "./locales/ru.json";
import th from "./locales/th.json";
import tr from "./locales/tr.json";
import vi from "./locales/vi.json";
import zh from "./locales/zh.json";
import zhHant from "./locales/zh-Hant.json";

function browserFallbacks() {
    const languages = new Set<string>();
    // i18next expands regional tags only for the primary language.
    for (const locale of navigator.languages?.length ? navigator.languages : [navigator.language || "en"]) {
        const parts = locale.split("-");
        while (parts.length) {
            languages.add(parts.join("-"));
            parts.pop();
        }
    }
    languages.add("en");
    return Array.from(languages);
}

export function widgetLocale(appLocale?: string) {
    return appLocale?.trim().replace(/_/g, "-") || browserFallbacks()[0];
}

void i18n.use(initReactI18next).init({
    lng: widgetLocale(),
    fallbackLng: browserFallbacks,
    interpolation: { escapeValue: false },
    // Keep in sync with the release languages in CommonProcesses::initAfterQCoreApplication.
    resources: {
        de: { translation: de },
        en: { translation: en },
        es: { translation: es },
        fr: { translation: fr },
        id: { translation: id },
        it: { translation: it },
        ja: { translation: ja },
        ko: { translation: ko },
        pl: { translation: pl },
        pt: { translation: pt },
        ru: { translation: ru },
        th: { translation: th },
        tr: { translation: tr },
        vi: { translation: vi },
        zh: { translation: zh },
        "zh-Hant": { translation: zhHant },
        "zh-TW": { translation: zhHant },
        "zh-HK": { translation: zhHant },
    },
});

export default i18n;
